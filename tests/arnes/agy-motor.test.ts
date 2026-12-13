import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ANEXO_DE_AGY,
  argumentosDeAgy,
  cuentaDeAgy,
  esCuentaDeAgy,
  esperaSinMotor,
  grupoDeAgy,
  grupoDeLaCuenta,
  GRUPOS_DE_AGY,
  leerUsoDeAgy,
  MARCA_DE_VUELTA,
  MODELOS_DE_AGY,
  modeloDeAgy,
  NOMBRE_DEL_GRUPO,
  RESTANTE_MINIMO,
  vuelveLaCuotaDeAgy,
} from '../../scripts/arnes/orquestador/agy.ts';
import type { CubetaDeAgy, UsoDeAgy } from '../../scripts/arnes/orquestador/agy.ts';
import { modeloDeLaMarcha, RELEVOS_SIN_AVANZAR_A_OPUS } from '../../scripts/arnes/orquestador/seleccion.ts';

// La salida real de «agy usage --json» (agy 1.5.30, 13-12-2026): Gemini con el 49 % semanal y el 97 % de 5 h;
// Claude y GPT con el 47 % semanal y el 100 % de 5 h (esta, sin hora de reinicio: aún no se ha empezado a gastar).
const USO_TEXTO = readFileSync(path.join(import.meta.dirname, 'agy-grabado', 'uso.json'), 'utf8');

interface UsoCrudo {
  command: { data: { groups: { name: string; buckets: Record<string, unknown>[] }[] } };
}

interface Cambio {
  readonly restante?: number;
  readonly reinicio?: string | null;
}

/**
 * El uso grabado con otras cubetas: `cambios` da, por id de cubeta, su fracción restante y su reinicio
 * (null lo quita). Así se construyen la cuota agotada y los reinicios que no se han podido grabar.
 */
function usoCon(cambios: Readonly<Record<string, Cambio>>, grupos?: readonly string[]): UsoDeAgy {
  const crudo = JSON.parse(USO_TEXTO) as UsoCrudo;
  const delUsuario = crudo.command.data.groups.filter((grupo) => grupos === undefined || grupos.includes(grupo.name));
  crudo.command.data.groups = delUsuario;
  for (const cubeta of delUsuario.flatMap((grupo) => grupo.buckets)) {
    const cambio = cambios[String(cubeta['id'])];
    if (cambio?.restante !== undefined) cubeta['remaining_fraction'] = cambio.restante;
    if (cambio?.reinicio === null) delete cubeta['reset_time'];
    else if (cambio?.reinicio !== undefined) cubeta['reset_time'] = cambio.reinicio;
  }
  const uso = leerUsoDeAgy(JSON.stringify(crudo));
  if (uso === undefined) throw new Error('El uso construido no se lee');
  return uso;
}

// Gemini: el 5 h se reinicia a las 22:06:32 y el semanal el 19-12; Claude y GPT, el semanal el 20-12.
const ANTES_DEL_REINICIO = new Date('2026-12-13T22:00:00Z');
const DESPUES_DEL_REINICIO = new Date('2026-12-13T22:10:00Z');
const AGOTADA = 0.01;

describe('leerUsoDeAgy', () => {
  it('lee los dos grupos de la salida grabada, con sus cubetas, su fracción restante y su reinicio', () => {
    const uso = leerUsoDeAgy(USO_TEXTO);
    expect(uso?.gemini.map((cubeta) => cubeta.id)).toEqual(['gemini-weekly', 'gemini-5h']);
    expect(uso?.gemini[0]?.restante).toBeCloseTo(0.4937, 3);
    expect(uso?.gemini[1]?.reinicio).toEqual(new Date('2026-12-13T22:06:32Z'));
    expect(uso?.terceros.map((cubeta) => cubeta.id)).toEqual(['3p-weekly', '3p-5h']);
    expect(uso?.terceros[0]?.reinicio).toEqual(new Date('2026-12-20T02:57:38Z'));
  });

  it('una cubeta que no ha empezado a gastarse no trae reinicio', () => {
    const sinGastar: CubetaDeAgy = { id: '3p-5h', restante: 1, reinicio: undefined };
    expect(leerUsoDeAgy(USO_TEXTO)?.terceros[1]).toEqual(sinGastar);
  });

  it('un grupo que «agy usage» no trae queda sin cubetas', () => {
    expect(usoCon({}, ['Gemini Models']).terceros).toEqual([]);
  });

  it('una cubeta sin «remaining_fraction» o con un reinicio ilegible: la primera se ignora y el segundo queda sin fecha', () => {
    const crudo = JSON.parse(USO_TEXTO) as UsoCrudo;
    const cubetas = crudo.command.data.groups.flatMap((grupo) => grupo.buckets);
    delete cubetas[0]?.['remaining_fraction'];
    if (cubetas[1] !== undefined) cubetas[1]['reset_time'] = 'mañana';
    const uso = leerUsoDeAgy(JSON.stringify(crudo));
    expect(uso?.gemini.map((cubeta) => cubeta.id)).toEqual(['gemini-5h']);
    expect(uso?.gemini[0]?.reinicio).toBeUndefined();
  });

  it('lo que no es un JSON con command.data.groups no se lee', () => {
    expect(leerUsoDeAgy('')).toBeUndefined();
    expect(leerUsoDeAgy('no es JSON')).toBeUndefined();
    expect(leerUsoDeAgy('{"command":{"data":{}}}')).toBeUndefined();
    expect(leerUsoDeAgy('{"status":"SUCCESS"}')).toBeUndefined();
  });
});

it('NOMBRE_DEL_GRUPO: los nombres con que «agy usage --json» llama a los dos grupos', () => {
  const crudo = JSON.parse(USO_TEXTO) as UsoCrudo;
  expect(crudo.command.data.groups.map((grupo) => grupo.name)).toEqual(
    GRUPOS_DE_AGY.map((grupo) => NOMBRE_DEL_GRUPO[grupo]),
  );
});

describe('grupoDeAgy: con qué grupo se lanza agy', () => {
  it('con las cubetas llenas, el de Gemini', () => {
    expect(grupoDeAgy(leerUsoDeAgy(USO_TEXTO), ANTES_DEL_REINICIO)).toBe('gemini');
  });

  it.each(['gemini-5h', 'gemini-weekly'])('si Gemini tiene agotada %s, el de Claude y GPT', (cubeta) => {
    const uso = usoCon({ [cubeta]: { restante: AGOTADA } });
    expect(grupoDeAgy(uso, ANTES_DEL_REINICIO)).toBe('terceros');
  });

  it('si Gemini está justo por debajo de RESTANTE_MINIMO, ya no vale; justo por encima, sí', () => {
    expect(grupoDeAgy(usoCon({ 'gemini-5h': { restante: RESTANTE_MINIMO - 0.01 } }), ANTES_DEL_REINICIO)).toBe(
      'terceros',
    );
    expect(grupoDeAgy(usoCon({ 'gemini-5h': { restante: RESTANTE_MINIMO + 0.01 } }), ANTES_DEL_REINICIO)).toBe(
      'gemini',
    );
  });

  it('con los dos grupos agotados, ninguno', () => {
    const uso = usoCon({ 'gemini-5h': { restante: AGOTADA }, '3p-weekly': { restante: 0 } });
    expect(grupoDeAgy(uso, ANTES_DEL_REINICIO)).toBeUndefined();
  });

  it('sin lectura del uso, ninguno', () => {
    expect(grupoDeAgy(undefined, ANTES_DEL_REINICIO)).toBeUndefined();
  });

  it('una cubeta agotada cuyo reinicio ya ha pasado cuenta como llena', () => {
    const uso = usoCon({ 'gemini-5h': { restante: AGOTADA } });
    expect(grupoDeAgy(uso, DESPUES_DEL_REINICIO)).toBe('gemini');
  });

  it('una agotada que no dice su reinicio sigue agotada', () => {
    const uso = usoCon({ 'gemini-5h': { restante: AGOTADA, reinicio: null } });
    expect(grupoDeAgy(uso, DESPUES_DEL_REINICIO)).toBe('terceros');
  });

  it('un grupo sin cubetas no tiene cuota: Gemini agotado y Claude y GPT sin lectura, ninguno', () => {
    const uso = usoCon({ 'gemini-5h': { restante: AGOTADA } }, ['Gemini Models']);
    expect(grupoDeAgy(uso, ANTES_DEL_REINICIO)).toBeUndefined();
  });
});

describe('vuelveLaCuotaDeAgy: cuándo vuelve a haber cuota', () => {
  it('sin ninguna cubeta agotada, ninguna fecha', () => {
    expect(vuelveLaCuotaDeAgy(leerUsoDeAgy(USO_TEXTO))).toBeUndefined();
    expect(vuelveLaCuotaDeAgy(undefined)).toBeUndefined();
  });

  it('con una cubeta agotada, su reinicio', () => {
    const uso = usoCon({ 'gemini-5h': { restante: AGOTADA } });
    expect(vuelveLaCuotaDeAgy(uso)).toEqual(new Date('2026-12-13T22:06:32Z'));
  });

  it('dentro del grupo, el reinicio más tardío: si se agota la semanal, la de 5 h no basta', () => {
    const uso = usoCon({ 'gemini-5h': { restante: AGOTADA }, 'gemini-weekly': { restante: 0 } });
    expect(vuelveLaCuotaDeAgy(uso)).toEqual(new Date('2026-12-19T23:53:18Z'));
  });

  it('entre grupos, el más temprano', () => {
    const uso = usoCon({
      'gemini-weekly': { restante: 0 },
      '3p-5h': { restante: AGOTADA, reinicio: '2026-12-13T23:30:00Z' },
    });
    expect(vuelveLaCuotaDeAgy(uso)).toEqual(new Date('2026-12-13T23:30:00Z'));
  });

  it('las agotadas que no dicen su reinicio no dan fecha', () => {
    const uso = usoCon({ 'gemini-5h': { restante: AGOTADA, reinicio: null } });
    expect(vuelveLaCuotaDeAgy(uso)).toBeUndefined();
  });
});

describe('esperaSinMotor: espera solo cuando se agotan Claude y los dos grupos de agy', () => {
  const ANTES = new Date('2026-12-13T21:00:00Z');
  const DESPUES = new Date('2026-12-13T23:00:00Z');
  const USO_AGOTADO = usoCon({
    'gemini-5h': { restante: AGOTADA, reinicio: '2026-12-13T22:00:00Z' },
    '3p-5h': { restante: AGOTADA, reinicio: '2026-12-13T22:30:00Z' },
  });

  it('entre Claude y agy, espera al reinicio más temprano', () => {
    expect(esperaSinMotor({ tipo: 'esperar', hasta: ANTES }, USO_AGOTADO)).toEqual({ tipo: 'esperar', hasta: ANTES });
    expect(esperaSinMotor({ tipo: 'esperar', hasta: DESPUES }, USO_AGOTADO)).toEqual({
      tipo: 'esperar',
      hasta: new Date('2026-12-13T22:00:00Z'),
    });
  });

  it('sin cuentas de Claude (caídas o ausentes) pero con reinicio en agy, espera a agy', () => {
    expect(esperaSinMotor({ tipo: 'sin-cuentas' }, USO_AGOTADO)).toEqual({
      tipo: 'esperar',
      hasta: new Date('2026-12-13T22:00:00Z'),
    });
  });

  it('sin fecha en agy, conserva la decisión de Claude', () => {
    expect(esperaSinMotor({ tipo: 'esperar', hasta: ANTES }, undefined)).toEqual({ tipo: 'esperar', hasta: ANTES });
    expect(esperaSinMotor({ tipo: 'sin-cuentas' }, undefined)).toEqual({ tipo: 'sin-cuentas' });
  });
});

describe('modeloDeAgy: el modelo de cada grupo', () => {
  it('Gemini: el ligero para Sonnet y el alto para Opus', () => {
    expect(modeloDeAgy('gemini', 'sonnet')).toBe('gemini-4-carbon-medium');
    expect(modeloDeAgy('gemini', 'opus')).toBe('gemini-4-neon-high');
  });

  it('Claude y GPT: el ligero para Sonnet y el alto para Opus', () => {
    expect(modeloDeAgy('terceros', 'sonnet')).toBe('claude-sonnet-5-5-medium');
    expect(modeloDeAgy('terceros', 'opus')).toBe('claude-opus-5-5-high');
  });

  it.each(GRUPOS_DE_AGY)(
    'con modeloDeLaMarcha en %s: sin «modelo» el ligero; con «modelo: opus» o tras los relevos sin avanzar, el alto',
    (grupo) => {
      const { ligero, alto } = MODELOS_DE_AGY[grupo];
      const sinNota = { actual: undefined, sinAvanzar: 0 };
      expect(modeloDeAgy(grupo, modeloDeLaMarcha(undefined, sinNota))).toBe(ligero);
      expect(modeloDeAgy(grupo, modeloDeLaMarcha('sonnet', sinNota))).toBe(ligero);
      expect(modeloDeAgy(grupo, modeloDeLaMarcha('opus', sinNota))).toBe(alto);
      const sinAvanzar = RELEVOS_SIN_AVANZAR_A_OPUS;
      expect(modeloDeAgy(grupo, modeloDeLaMarcha(undefined, { actual: undefined, sinAvanzar }))).toBe(alto);
      expect(modeloDeAgy(grupo, modeloDeLaMarcha(undefined, { actual: 'opus', sinAvanzar: 0 }))).toBe(alto);
    },
  );
});

describe('la cuenta con que se apunta una sesión de agy', () => {
  it('cuentaDeAgy: «agy:» y el grupo', () => {
    expect(cuentaDeAgy('gemini')).toBe('agy:gemini');
    expect(cuentaDeAgy('terceros')).toBe('agy:terceros');
  });

  it('esCuentaDeAgy: las de agy sí; las de Claude, un grupo que no existe y nada, no', () => {
    expect(GRUPOS_DE_AGY.map((grupo) => esCuentaDeAgy(cuentaDeAgy(grupo)))).toEqual([true, true]);
    expect(esCuentaDeAgy('cuenta-1')).toBe(false);
    expect(esCuentaDeAgy('agy:otro')).toBe(false);
    expect(esCuentaDeAgy(undefined)).toBe(false);
  });

  it('grupoDeLaCuenta: de «agy:<grupo>» devuelve el grupo; de cualquier otra cuenta, nada', () => {
    expect(GRUPOS_DE_AGY.map((grupo) => grupoDeLaCuenta(cuentaDeAgy(grupo)))).toEqual(['gemini', 'terceros']);
    expect(grupoDeLaCuenta('cuenta-1')).toBeUndefined();
    expect(grupoDeLaCuenta('agy:otro')).toBeUndefined();
    expect(grupoDeLaCuenta(undefined)).toBeUndefined();
  });
});

describe('argumentosDeAgy', () => {
  const MODELO = 'gemini-4-carbon-medium';

  it('sin conversación: -p con el texto, el modelo, el stream-json y --mode auto', () => {
    expect(argumentosDeAgy('Sigue el ticket.', { modelo: MODELO, conversacion: undefined })).toEqual([
      '-p',
      'Sigue el ticket.',
      '--model',
      MODELO,
      '--output-format',
      'stream-json',
      '--mode',
      'auto',
    ]);
  });

  it('con conversación que reanudar, también --conversation con su id', () => {
    const argumentos = argumentosDeAgy('Sigue.', { modelo: MODELO, conversacion: '0f7e16a6' });
    expect(argumentos.slice(-2)).toEqual(['--conversation', '0f7e16a6']);
    expect(argumentos.slice(0, 2)).toEqual(['-p', 'Sigue.']);
    expect(argumentos).toContain('auto');
  });

  it('el texto va tal cual, aunque parezca un argumento', () => {
    expect(argumentosDeAgy('--mode plan', { modelo: MODELO, conversacion: undefined })[1]).toBe('--mode plan');
  });
});

describe('lo que el orquestador le dice a agy y deja para él', () => {
  it('ANEXO_DE_AGY manda leer AGENTS.md y no llamar a los revisores', () => {
    expect(ANEXO_DE_AGY).toContain('AGENTS.md');
    expect(ANEXO_DE_AGY).toContain('No llames a los revisores');
  });

  it('MARCA_DE_VUELTA es un fichero de reports/ del carril, que está fuera de git', () => {
    expect(MARCA_DE_VUELTA.startsWith('reports/')).toBe(true);
  });
});
