import { describe, expect, it } from 'vitest';
import type { ExamenComprobado } from '../../../../src/dominio/tare/examen-final.ts';
import { presentar } from '../../../../src/aplicacion/tare/examen-final.ts';
import { abiertaComprobada, cerradaComprobada, examenComprobado, modelo } from '../../dominio/tare/examen-auxiliar.ts';

const EMPEZADO = new Date('2026-03-02T10:00:00.000Z');
const SIN_RESPUESTAS: ReadonlyMap<string, string> = new Map();

/** Un examen con una cerrada y una abierta, que cita un examen del material de 90 minutos. */
function examenDelMaterial(): ExamenComprobado {
  return examenComprobado(
    [modelo({ documento: 'parcial-2024.pdf', minutos: 90 })],
    { minutos: 90, propuesta_por_la_ia: false },
    [cerradaComprobada('C1', 'O1'), abiertaComprobada('A1', 'O2')],
  );
}

describe('presentar: lo que ve la persona al empezar el examen', () => {
  it('@TARE-2.6 cada pregunta sale con su id, su objetivo, su tipo y su enunciado, y las cerradas con sus opciones', () => {
    const { preguntas } = presentar(examenDelMaterial(), EMPEZADO, SIN_RESPUESTAS);
    expect(preguntas[0]).toStrictEqual({
      id: 'C1',
      objetivo: 'O1',
      tipo: 'cerrada',
      enunciado: 'Enunciado de C1',
      opciones: ['a', 'b', 'c'],
    });
  });

  it('@TARE-2.6 una pregunta abierta sale con las opciones vacías, sin rúbrica ni respuesta de referencia', () => {
    const { preguntas } = presentar(examenDelMaterial(), EMPEZADO, SIN_RESPUESTAS);
    expect(preguntas[1]).toStrictEqual({
      id: 'A1',
      objetivo: 'O2',
      tipo: 'abierta',
      enunciado: 'Enunciado de A1',
      opciones: [],
    });
  });

  it('@TARE-2.6 las preguntas salen en el orden del examen', () => {
    const examen = examenComprobado(
      [modelo({ documento: 'p.pdf', minutos: 10 })],
      { minutos: 10, propuesta_por_la_ia: false },
      [cerradaComprobada('C3', 'O1'), abiertaComprobada('A2', 'O1'), cerradaComprobada('C1', 'O1')],
    );
    expect(presentar(examen, EMPEZADO, SIN_RESPUESTAS).preguntas.map(({ id }) => id)).toStrictEqual(['C3', 'A2', 'C1']);
  });

  it('@TARE-2.3 los modelos salen solo con documento, universidad y dirección, y sin lo que no tengan', () => {
    const examen = examenComprobado(
      [
        modelo({ documento: 'parcial-2024.pdf', minutos: 90 }),
        modelo({ universidad: 'MIT', direccion: 'https://mit.edu/examen', minutos: 60 }),
        modelo(),
      ],
      { minutos: 90, propuesta_por_la_ia: false },
    );
    expect(presentar(examen, EMPEZADO, SIN_RESPUESTAS).modelos).toStrictEqual([
      { documento: 'parcial-2024.pdf' },
      { universidad: 'MIT', direccion: 'https://mit.edu/examen' },
      {},
    ]);
  });

  it('@TARE-2.8 si la duración sale de un modelo del material, dice cuántos minutos y de qué documento', () => {
    expect(presentar(examenDelMaterial(), EMPEZADO, SIN_RESPUESTAS).duracion).toStrictEqual({
      minutos: 90,
      origen: 'modelo',
      documento: 'parcial-2024.pdf',
    });
  });

  it('@TARE-2.8 si la duración sale de un modelo de internet no dice documento, que no tiene', () => {
    const examen = examenComprobado([modelo({ universidad: 'MIT', direccion: 'https://mit.edu/e', minutos: 120 })], {
      minutos: 120,
      propuesta_por_la_ia: false,
    });
    expect(presentar(examen, EMPEZADO, SIN_RESPUESTAS).duracion).toStrictEqual({ minutos: 120, origen: 'modelo' });
  });

  it('@TARE-2.9 si la duración la propone la IA, dice cuántos minutos y para cuántas preguntas', () => {
    const examen = examenComprobado(
      [modelo({ documento: 'parcial-2024.pdf' })],
      { minutos: 60, propuesta_por_la_ia: true },
      [cerradaComprobada('C1', 'O1'), cerradaComprobada('C2', 'O1'), abiertaComprobada('A1', 'O1')],
    );
    expect(presentar(examen, EMPEZADO, SIN_RESPUESTAS).duracion).toStrictEqual({
      minutos: 60,
      origen: 'ia',
      preguntas: 3,
    });
  });

  it('@TARE-2.10 el instante de empezar sale en ISO 8601', () => {
    expect(presentar(examenDelMaterial(), EMPEZADO, SIN_RESPUESTAS).empezadoEn).toBe('2026-03-02T10:00:00.000Z');
  });

  it('@TARE-2.6 no sale nada más: ni la respuesta correcta ni la rúbrica en ninguna parte del examen presentado', () => {
    const texto = JSON.stringify(presentar(examenDelMaterial(), EMPEZADO, SIN_RESPUESTAS));
    expect(texto).not.toContain('correcta');
    expect(texto).not.toContain('rubrica');
    expect(texto).not.toContain('respuesta_de_referencia');
    expect(texto).not.toContain('ejemplos_por_nivel');
  });

  it('@TARE-2.6 una pregunta con respuesta guardada sale con su `respuesta`; las demás, sin la propiedad', () => {
    const respuestas = new Map([['C1', 'b']]);
    const { preguntas } = presentar(examenDelMaterial(), EMPEZADO, respuestas);
    expect(preguntas[0]).toStrictEqual({
      id: 'C1',
      objetivo: 'O1',
      tipo: 'cerrada',
      enunciado: 'Enunciado de C1',
      opciones: ['a', 'b', 'c'],
      respuesta: 'b',
    });
    expect('respuesta' in (preguntas[1] ?? {})).toBe(false);
  });

  it('@TARE-2.6 la respuesta de una abierta sale tal cual, y una respuesta vacía sigue siendo una respuesta', () => {
    const respuestas = new Map([['A1', '']]);
    expect(presentar(examenDelMaterial(), EMPEZADO, respuestas).preguntas[1]?.respuesta).toBe('');
  });

  it('@TARE-2.6 una respuesta de una pregunta que no es del examen no sale en ninguna parte', () => {
    const respuestas = new Map([['Z9', 'x']]);
    expect(JSON.stringify(presentar(examenDelMaterial(), EMPEZADO, respuestas))).not.toContain('"x"');
  });
});
