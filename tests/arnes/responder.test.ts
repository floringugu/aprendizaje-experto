// La orden «responder» y la reanudación del hijo (scripts/arnes/orquestador/ordenes.ts, cola.ts y marcha.ts).
// Decisión del dueño: «responder» solo anota la respuesta en cola.jsonl, sin tocar estado.json; el servicio
// reanuda al hijo con «--resume» cuando el ticket tiene todas sus entradas respondidas.
// servicioActivo (que llama a systemctl) se sustituye por un doble.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { anotarEnLaCola, colaDe, leerCola, ticketsPorReanudar } from '../../scripts/arnes/orquestador/cola.ts';
import type { Clase, Respondida } from '../../scripts/arnes/orquestador/cola.ts';
import { argumentosDeLaSesion, PETICION, reanudar } from '../../scripts/arnes/orquestador/marcha.ts';
import { ordenResponder } from '../../scripts/arnes/orquestador/ordenes.ts';
import { PASO_DE_LAS_RESPUESTAS_MS } from '../../scripts/arnes/orquestador/reanudacion.ts';
import { fechaDelDia, fraseDeLaRespuesta } from '../../scripts/arnes/orquestador/textos-de-la-cola.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

const servicioActivo = vi.hoisted(() => vi.fn<() => boolean>());
vi.mock('../../scripts/arnes/orquestador/procesos.ts', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  servicioActivo,
}));

/** Una carpeta del orquestador con estas entradas ya en su cola, cada una (id, ticket, clase, texto). */
function colaCon(...entradas: readonly [string, string, Clase, string][]): string {
  const carpeta = directorioTemporal();
  for (const [id, ticket, clase, texto] of entradas) {
    anotarEnLaCola(carpeta, { tipo: 'entra', id, ticket, clase, texto });
  }
  return carpeta;
}

function responder(carpeta: string, ticket: string, texto: string): number {
  return ordenResponder({ carpeta, ticket, texto });
}

const DUDA_A: [string, string, Clase, string] = ['c1', 'uno', 'duda', '¿Cuál de las dos?'];
const DUDA_B: [string, string, Clase, string] = ['c2', 'uno', 'duda', '¿Y la otra?'];
const DE_OTRO: [string, string, Clase, string] = ['c3', 'dos', 'duda', '¿Otra cosa?'];

let dicho: MockInstance<typeof console.log>;
let error: MockInstance<typeof console.error>;

beforeEach(() => {
  servicioActivo.mockReset();
  servicioActivo.mockReturnValue(true);
  dicho = vi.spyOn(console, 'log').mockImplementation(() => undefined);
  error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ordenResponder: anota la respuesta en la cola', () => {
  it('anota «respuesta» a la entrada más antigua del ticket sin responder, y devuelve 0', () => {
    const carpeta = colaCon(DE_OTRO, DUDA_A, DUDA_B);
    expect(responder(carpeta, 'uno', 'la primera')).toBe(0);
    const lineas = leerCola(carpeta);
    expect(lineas).toHaveLength(4);
    expect(lineas[3]).toMatchObject({ tipo: 'respuesta', id: 'c1', ticket: 'uno', texto: 'la primera' });
    expect(Number.isNaN(Date.parse(lineas[3]?.fecha ?? ''))).toBe(false);
  });

  it('con dos pendientes, la segunda llamada responde la segunda', () => {
    const carpeta = colaCon(DUDA_A, DUDA_B);
    responder(carpeta, 'uno', 'la primera');
    responder(carpeta, 'uno', 'la segunda');
    const respuestas = leerCola(carpeta).flatMap((linea) => (linea.tipo === 'respuesta' ? [linea] : []));
    expect(respuestas.map(({ id, texto }) => [id, texto])).toEqual([
      ['c1', 'la primera'],
      ['c2', 'la segunda'],
    ]);
    expect(colaDe(leerCola(carpeta)).pendientes).toEqual([]);
  });

  it('no toca las entradas de los demás tickets', () => {
    const carpeta = colaCon(DE_OTRO, DUDA_A);
    responder(carpeta, 'uno', 'la primera');
    expect(colaDe(leerCola(carpeta)).pendientes.map(({ id }) => id)).toEqual(['c3']);
  });

  it('sin nada pendiente en el ticket devuelve 1, lo dice por el error y no anota nada', () => {
    const carpeta = colaCon(DUDA_A, DE_OTRO);
    responder(carpeta, 'uno', 'la primera');
    const antes = readFileSync(path.join(carpeta, 'cola.jsonl'), 'utf8');
    expect(responder(carpeta, 'uno', 'otra más')).toBe(1);
    expect(responder(carpeta, 'tres', 'a un ticket que no está')).toBe(1);
    expect(error).toHaveBeenCalledWith('uno no tiene nada sin responder en la cola.');
    expect(error).toHaveBeenCalledWith('tres no tiene nada sin responder en la cola.');
    expect(readFileSync(path.join(carpeta, 'cola.jsonl'), 'utf8')).toBe(antes);
  });

  it('sin cola.jsonl devuelve 1 y no lo crea', () => {
    const carpeta = directorioTemporal();
    expect(responder(carpeta, 'uno', 'la primera')).toBe(1);
    expect(readdirSync(carpeta)).toEqual([]);
  });

  it('no crea ni toca estado.json: solo escribe en cola.jsonl', () => {
    const sin = colaCon(DUDA_A);
    responder(sin, 'uno', 'la primera');
    expect(readdirSync(sin)).toEqual(['cola.jsonl']);

    const con = colaCon(DUDA_A);
    const estado = '{"tickets":[],"cuentas":{},"vetados":{}}\n';
    escribirFicheros(con, { 'estado.json': estado });
    responder(con, 'uno', 'la primera');
    expect(readFileSync(path.join(con, 'estado.json'), 'utf8')).toBe(estado);
    expect(existsSync(path.join(con, 'streams'))).toBe(false);
  });
});

describe('ordenResponder: lo que dice al dueño', () => {
  it('si al ticket le quedan entradas sin responder, dice cuántas y que el hijo sigue cuando las responda todas', () => {
    const carpeta = colaCon(DUDA_A, DUDA_B);
    responder(carpeta, 'uno', 'la primera');
    expect(dicho).toHaveBeenCalledWith(
      'Respuesta anotada a c1. A uno le quedan 1 por responder; el hijo sigue cuando las respondas todas.',
    );
  });

  it('si era la última, dice que el orquestador reanuda al ticket en el paso de las respuestas como mucho', () => {
    const carpeta = colaCon(DUDA_A);
    responder(carpeta, 'uno', 'la primera');
    expect(PASO_DE_LAS_RESPUESTAS_MS).toBe(30_000);
    expect(dicho).toHaveBeenCalledWith(
      'Respuesta anotada a c1. El orquestador reanuda a uno en 30 segundos como mucho.',
    );
  });

  it('las entradas de otros tickets no cuentan en lo que le queda al ticket', () => {
    const carpeta = colaCon(DUDA_A, DE_OTRO);
    responder(carpeta, 'uno', 'la primera');
    expect(dicho).toHaveBeenCalledWith(expect.stringContaining('reanuda a uno'));
  });

  it('con el servicio en marcha no avisa de nada más', () => {
    responder(colaCon(DUDA_A), 'uno', 'la primera');
    expect(servicioActivo).toHaveBeenCalledTimes(1);
    expect(dicho).toHaveBeenCalledTimes(1);
  });

  it('con el servicio parado avisa, pero anota la respuesta igual', () => {
    servicioActivo.mockReturnValue(false);
    const carpeta = colaCon(DUDA_A);
    expect(responder(carpeta, 'uno', 'la primera')).toBe(0);
    expect(dicho).toHaveBeenLastCalledWith(
      'Aviso: el servicio del orquestador no está en marcha; el hijo seguirá cuando arranque.',
    );
    expect(colaDe(leerCola(carpeta)).respondidas.get('uno')).toHaveLength(1);
  });

  it('sin nada que responder no mira el servicio', () => {
    servicioActivo.mockReturnValue(false);
    responder(colaCon(DUDA_A), 'tres', 'nada');
    expect(servicioActivo).not.toHaveBeenCalled();
  });
});

describe('la reanudación del hijo tras responder', () => {
  // La fecha local, no la UTC: fechaDelDia escribe el día del dueño.
  const AHORA = new Date(2026, 11, 12, 10, 30);

  function respondidasDe(carpeta: string, ticket: string): readonly Respondida[] {
    return colaDe(leerCola(carpeta)).respondidas.get(ticket) ?? [];
  }

  it('el ticket solo está por reanudar cuando ya no le queda ninguna entrada sin responder', () => {
    const carpeta = colaCon(DUDA_A, DUDA_B, DE_OTRO);
    expect(ticketsPorReanudar(colaDe(leerCola(carpeta)))).toEqual([]);
    responder(carpeta, 'uno', 'la primera');
    expect(ticketsPorReanudar(colaDe(leerCola(carpeta)))).toEqual([]);
    responder(carpeta, 'uno', 'la segunda');
    expect(ticketsPorReanudar(colaDe(leerCola(carpeta)))).toEqual(['uno']);
  });

  it('una vez pasadas las respuestas al hijo, el ticket deja de estar por reanudar', () => {
    const carpeta = colaCon(DUDA_A);
    responder(carpeta, 'uno', 'la primera');
    anotarEnLaCola(carpeta, { tipo: 'pasada', ticket: 'uno' });
    expect(ticketsPorReanudar(colaDe(leerCola(carpeta)))).toEqual([]);
  });

  it('la frase lleva cada pregunta con su respuesta, en el orden en que se respondieron', () => {
    const carpeta = colaCon(DUDA_A, DUDA_B);
    responder(carpeta, 'uno', 'la primera');
    responder(carpeta, 'uno', 'la segunda');
    const lineas = fraseDeLaRespuesta(respondidasDe(carpeta, 'uno'), AHORA).split('\n');
    expect(lineas[0]).toBe('El dueño ha respondido a lo que esperaba en su cola:');
    expect(lineas[1]).toBe('- A tu duda «¿Cuál de las dos?»: la primera');
    expect(lineas[2]).toBe('- A tu duda «¿Y la otra?»: la segunda');
  });

  it('la frase pide escribir cada respuesta a una duda en el ticket como «Respuesta (dueño, <fecha>): …»', () => {
    const carpeta = colaCon(DUDA_A);
    responder(carpeta, 'uno', 'la primera');
    const frase = fraseDeLaRespuesta(respondidasDe(carpeta, 'uno'), AHORA);
    expect(frase).toContain('«## Dudas» de tu ticket');
    expect(frase).toContain('«Respuesta (dueño, 12-12-2026): …»');
    expect(frase).toContain('commitea');
  });

  it('la fecha de la frase es el día de hoy como dd-mm-aaaa, con ceros en el día y el mes', () => {
    expect(fechaDelDia(new Date(2027, 0, 5, 9, 30))).toBe('05-01-2027');
    expect(fechaDelDia(new Date(2026, 11, 12, 23, 59))).toBe('12-12-2026');
    expect(fechaDelDia(new Date(2026, 8, 30))).toBe('30-09-2026');
    const carpeta = colaCon(DUDA_A);
    responder(carpeta, 'uno', 'la primera');
    const frase = fraseDeLaRespuesta(respondidasDe(carpeta, 'uno'), new Date(2027, 0, 5, 9, 30));
    expect(frase).toContain('«Respuesta (dueño, 05-01-2027): …»');
  });

  it('la frase termina pidiendo seguir hasta abrir el PR sin activar su fusión automática', () => {
    const carpeta = colaCon(DUDA_A);
    responder(carpeta, 'uno', 'la primera');
    const lineas = fraseDeLaRespuesta(respondidasDe(carpeta, 'uno'), AHORA).split('\n');
    expect(lineas.at(-1)).toBe(
      'Sigue con el ticket hasta abrir su PR, sin activar la fusión automática del PR del carril: la activa el orquestador.',
    );
  });

  it('si ninguna entrada es una duda, no pide escribir nada en el ticket', () => {
    const carpeta = colaCon(['c1', 'uno', 'fallo', 'la CI está en rojo'], ['c2', 'uno', 'visto-bueno', 'el PR #5']);
    responder(carpeta, 'uno', 'arréglalo');
    responder(carpeta, 'uno', 'aprobado');
    const frase = fraseDeLaRespuesta(respondidasDe(carpeta, 'uno'), AHORA);
    expect(frase).toContain('- Al fallo «la CI está en rojo»: arréglalo');
    expect(frase).toContain('- A la espera del visto bueno «el PR #5»: aprobado');
    expect(frase).not.toContain('Respuesta (dueño');
  });

  it('la sesión se reanuda con «--resume <sesión>» y la frase, en lugar de la petición', () => {
    const carpeta = colaCon(DUDA_A);
    responder(carpeta, 'uno', 'la primera');
    const frase = fraseDeLaRespuesta(respondidasDe(carpeta, 'uno'), AHORA);
    const argumentos = argumentosDeLaSesion(reanudar(frase), 'sesion-1', 'sonnet');
    expect(argumentos.slice(0, 4)).toEqual(['-p', frase, '--resume', 'sesion-1']);
    expect(argumentos).not.toContain(PETICION);
  });

  it('sin sesión que reanudar, la frase va tras la petición y no se pierde la respuesta del dueño', () => {
    const carpeta = colaCon(DUDA_A);
    responder(carpeta, 'uno', 'la primera');
    const frase = fraseDeLaRespuesta(respondidasDe(carpeta, 'uno'), AHORA);
    const argumentos = argumentosDeLaSesion(reanudar(frase), undefined, 'opus');
    expect(argumentos).not.toContain('--resume');
    expect(argumentos[1]).toBe(`${PETICION}\n\n${frase}`);
    expect(argumentos[1]).toContain('- A tu duda «¿Cuál de las dos?»: la primera');
  });
});
