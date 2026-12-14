import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { capturasDeAgy, conversacionDe, leerStreamDeAgy, TEXTO_DE_CUOTA } from '../../scripts/arnes/orquestador/agy.ts';

// Los streams grabados con agy 1.5.30 (13-12-2026): una sesión que lee, escribe, edita y ejecuta ls, y otra con
// un run_command negado por un hook.
function streamGrabado(nombre: string): string {
  return readFileSync(path.join(import.meta.dirname, 'agy-grabado', nombre), 'utf8');
}

const SESION = streamGrabado('stream-sesion.jsonl');
const NEGADA = streamGrabado('stream-negada.jsonl');
const ID_DE_LA_SESION = '0f7e16a6-5080-4949-bf9f-5b271093f7b9';
const ID_DE_LA_NEGADA = '19adb460-1f56-47fe-809e-f748d89c3c7f';

/** El stream como lo guarda procesos.ts: la hora, un tabulador y el evento, en cada línea. */
function conHora(stream: string): string {
  return stream
    .split('\n')
    .filter((linea) => linea !== '')
    .map((linea) => `2026-12-13T21:39:32.000Z\t${linea}`)
    .join('\n');
}

/** El stream grabado con otro «result» al final, el que dicen `campos`. */
function conResultado(stream: string, campos: Record<string, unknown>): string {
  const sinResultado = stream.split('\n').filter((linea) => linea !== '' && !linea.startsWith('{"event":"result"'));
  const resultado = { event: 'result', result: { conversation_id: ID_DE_LA_SESION, ...campos } };
  return [...sinResultado, JSON.stringify(resultado)].join('\n');
}

describe('TEXTO_DE_CUOTA', () => {
  it('reconoce los errores de cuota y no los de red', () => {
    expect(TEXTO_DE_CUOTA.test('RESOURCE_EXHAUSTED: capacity')).toBe(true);
    expect(TEXTO_DE_CUOTA.test('Quota exceeded')).toBe(true);
    expect(TEXTO_DE_CUOTA.test('connection reset by peer')).toBe(false);
  });
});

describe('leerStreamDeAgy', () => {
  it('una sesión que acaba bien: su conversación y ningún fallo', () => {
    expect(leerStreamDeAgy(SESION)).toEqual({ sesion: ID_DE_LA_SESION, fallo: undefined });
  });

  it('con la hora delante de cada línea, igual', () => {
    expect(leerStreamDeAgy(conHora(SESION))).toEqual({ sesion: ID_DE_LA_SESION, fallo: undefined });
  });

  it('una herramienta negada por un hook no es un fallo de la sesión: su «result» es SUCCESS', () => {
    expect(NEGADA).toContain('tool call denied by pre-tool hook');
    expect(leerStreamDeAgy(NEGADA)).toEqual({ sesion: ID_DE_LA_NEGADA, fallo: undefined });
  });

  it.each([
    'RESOURCE_EXHAUSTED: you have exhausted your capacity on this model',
    'Quota exceeded for the five hour window',
    'rate limit reached, try again later',
    'Limit reached',
  ])('un ERROR con el texto «%s» es un límite, sin reinicio', (error) => {
    const lectura = leerStreamDeAgy(conResultado(SESION, { status: 'ERROR', error }));
    expect(lectura).toEqual({ sesion: ID_DE_LA_SESION, fallo: { tipo: 'limite', reinicio: undefined } });
  });

  it('un ERROR de otra cosa es un error, con el texto de «error»', () => {
    const lectura = leerStreamDeAgy(conResultado(SESION, { status: 'ERROR', error: 'connection reset by peer' }));
    expect(lectura.fallo).toEqual({ tipo: 'error', texto: 'connection reset by peer' });
  });

  it('un estado que no es SUCCESS y sin «error»: el error es el estado', () => {
    expect(leerStreamDeAgy(conResultado(SESION, { status: 'CANCELLED' })).fallo).toEqual({
      tipo: 'error',
      texto: 'CANCELLED',
    });
  });

  it('también con la hora delante, el fallo se lee', () => {
    const texto = conHora(conResultado(SESION, { status: 'ERROR', error: 'quota exhausted' }));
    expect(leerStreamDeAgy(texto).fallo).toEqual({ tipo: 'limite', reinicio: undefined });
  });

  it('sin «result» (la sesión murió a medias) no hay fallo, pero la conversación sí se conserva', () => {
    const sinResultado = SESION.split('\n')
      .filter((linea) => !linea.startsWith('{"event":"result"'))
      .join('\n');
    expect(leerStreamDeAgy(sinResultado)).toEqual({ sesion: ID_DE_LA_SESION, fallo: undefined });
  });

  it('una última línea cortada no impide leer las demás', () => {
    const cortada = `${SESION}{"event":"step_update","step_update":{"conv`;
    expect(leerStreamDeAgy(cortada)).toEqual({ sesion: ID_DE_LA_SESION, fallo: undefined });
  });

  it('un stream vacío: ni conversación ni fallo', () => {
    expect(leerStreamDeAgy('')).toEqual({ sesion: undefined, fallo: undefined });
  });
});

describe('conversacionDe: el conversation_id, en cuanto llega', () => {
  const lineas = SESION.split('\n');
  const delTipo = (evento: string): string => lineas.find((linea) => linea.startsWith(`{"event":"${evento}"`)) ?? '';

  it('el del «init», que lo lleva arriba', () => {
    expect(conversacionDe(delTipo('init'))).toBe(ID_DE_LA_SESION);
  });

  it('el de un «step_update», que lo lleva dentro', () => {
    expect(conversacionDe(delTipo('step_update'))).toBe(ID_DE_LA_SESION);
  });

  it('el de un «result», con la hora delante', () => {
    expect(conversacionDe(`2026-12-13T21:39:32.000Z\t${delTipo('result')}`)).toBe(ID_DE_LA_SESION);
  });

  it('de varias líneas, el primer evento que lo trae', () => {
    expect(conversacionDe(`no es un evento\n{"event":"init"}\n${delTipo('step_update')}`)).toBe(ID_DE_LA_SESION);
  });

  it('una línea que no lo trae, o lo trae vacío (como «agy usage»), no da conversación', () => {
    expect(conversacionDe('')).toBeUndefined();
    expect(conversacionDe('texto suelto')).toBeUndefined();
    expect(conversacionDe('{"event":"step_update","step_update":{"step_index":1}}')).toBeUndefined();
    expect(conversacionDe('{"conversation_id":"","status":"SUCCESS"}')).toBeUndefined();
  });
});

describe('capturasDeAgy: las capturas de agent-browser de una sesión', () => {
  interface Paso {
    readonly hora: string;
    readonly estado: 'ACTIVE' | 'DONE';
    readonly paso: number;
    readonly orden: string;
    readonly conversacion?: string;
  }

  /** La línea del stream de un paso «run_command» con su hora delante. */
  function pasoDeComando({ hora, estado, paso, orden, conversacion = 'conv-1' }: Paso): string {
    const parametros = { CommandLine: orden };
    const stepUpdate = {
      conversation_id: conversacion,
      step_index: paso,
      state: estado,
      step_type: 'tool',
      tool_name: 'run_command',
      tool_info: { name: 'run_command', parameters: parametros },
    };
    return `${hora}\t${JSON.stringify({ event: 'step_update', step_update: stepUpdate })}`;
  }

  const CAPTURA = 'agent-browser --session x screenshot a.png';

  it('una llamada que sale dos veces (ACTIVE y DONE) cuenta una, con la hora de su paso', () => {
    const stream = [
      pasoDeComando({ hora: '2026-12-13T10:00:00.000Z', estado: 'ACTIVE', paso: 4, orden: CAPTURA }),
      pasoDeComando({ hora: '2026-12-13T10:00:05.000Z', estado: 'DONE', paso: 4, orden: CAPTURA }),
    ].join('\n');
    expect(capturasDeAgy(stream)).toEqual([new Date('2026-12-13T10:00:00.000Z')]);
  });

  it('cada paso con una captura cuenta, en orden, y los demás comandos no', () => {
    const stream = [
      pasoDeComando({
        hora: '2026-12-13T10:00:00.000Z',
        estado: 'DONE',
        paso: 2,
        orden: 'agent-browser --session x open http://localhost',
      }),
      pasoDeComando({ hora: '2026-12-13T10:01:00.000Z', estado: 'DONE', paso: 3, orden: CAPTURA }),
      pasoDeComando({ hora: '2026-12-13T10:02:00.000Z', estado: 'DONE', paso: 4, orden: 'ls' }),
      pasoDeComando({
        hora: '2026-12-13T10:03:00.000Z',
        estado: 'DONE',
        paso: 5,
        orden: 'agent-browser screenshot b.png',
      }),
    ].join('\n');
    expect(capturasDeAgy(stream)).toEqual([new Date('2026-12-13T10:01:00.000Z'), new Date('2026-12-13T10:03:00.000Z')]);
  });

  it('el mismo número de paso en otra conversación (un subagente) es otra captura', () => {
    const hora = '2026-12-13T10:00:00.000Z';
    const stream = [
      pasoDeComando({ hora, estado: 'DONE', paso: 4, orden: CAPTURA, conversacion: 'conv-1' }),
      pasoDeComando({ hora, estado: 'DONE', paso: 4, orden: CAPTURA, conversacion: 'conv-2' }),
    ].join('\n');
    expect(capturasDeAgy(stream)).toHaveLength(2);
  });

  it('una orden que solo nombra screenshot, sin agent-browser, no es una captura', () => {
    const hora = '2026-12-13T10:00:00.000Z';
    const stream = pasoDeComando({ hora, estado: 'DONE', paso: 1, orden: 'echo screenshot; agent-browser open x' });
    expect(capturasDeAgy(stream)).toEqual([]);
  });

  it('una herramienta que no es run_command no cuenta aunque su ruta lo parezca', () => {
    const lectura = {
      event: 'step_update',
      step_update: {
        conversation_id: 'c',
        step_index: 1,
        state: 'DONE',
        step_type: 'tool',
        tool_name: 'read_file',
        tool_info: { name: 'read_file', parameters: { Path: `/tmp/${CAPTURA}` } },
      },
    };
    expect(capturasDeAgy(`2026-12-13T10:00:00.000Z\t${JSON.stringify(lectura)}`)).toEqual([]);
  });

  it('en el stream grabado de una sesión sin capturas, ninguna', () => {
    expect(capturasDeAgy(conHora(SESION))).toEqual([]);
  });

  it('una línea sin hora no tiene fecha que dar: cuenta, con la época', () => {
    const conLaHora = pasoDeComando({ hora: '2026-12-13T10:00:00.000Z', estado: 'DONE', paso: 1, orden: CAPTURA });
    const sinHora = conLaHora.slice(conLaHora.indexOf('\t') + 1);
    expect(capturasDeAgy(sinHora)).toEqual([new Date(0)]);
  });
});
