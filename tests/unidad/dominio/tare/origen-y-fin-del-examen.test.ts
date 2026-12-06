import { describe, expect, it } from 'vitest';
import { finDelExamen, origenDeLaDuracion, type ExamenComprobado } from '../../../../src/dominio/tare/examen-final.ts';
import { abiertaComprobada, cerradaComprobada, examenComprobado, modelo } from './examen-auxiliar.ts';

describe('origenDeLaDuracion', () => {
  it('@TARE-2.9 la duración que propone la IA lleva el número de preguntas del examen', () => {
    const preguntas = [cerradaComprobada('C1', 'O1'), cerradaComprobada('C2', 'O2'), abiertaComprobada('A1', 'O3')];
    const examen = examenComprobado(
      [modelo({ documento: 'parcial.pdf', minutos: 90 })],
      { minutos: 60, propuesta_por_la_ia: true },
      preguntas,
    );

    expect(origenDeLaDuracion(examen)).toStrictEqual({ origen: 'ia', preguntas: 3 });
  });

  it('@TARE-2.8 la de los modelos cita el documento del modelo cuyos minutos son los del examen', () => {
    const examen = examenComprobado([modelo({ documento: 'parcial-2024.pdf', minutos: 90 })], {
      minutos: 90,
      propuesta_por_la_ia: false,
    });

    expect(origenDeLaDuracion(examen)).toStrictEqual({ origen: 'modelo', documento: 'parcial-2024.pdf' });
  });

  it('@TARE-2.8 cita la universidad si el modelo no tiene documento, sin claves vacías', () => {
    const examen = examenComprobado(
      [modelo({ universidad: 'Universidad de Ejemplo', direccion: 'https://ejemplo.edu', minutos: 120 })],
      { minutos: 120, propuesta_por_la_ia: false },
    );

    expect(origenDeLaDuracion(examen)).toStrictEqual({ origen: 'modelo', universidad: 'Universidad de Ejemplo' });
  });

  it('@TARE-2.8 con varios modelos, el primero con los mismos minutos que el examen, aunque haya otros antes', () => {
    const examen = examenComprobado(
      [
        modelo({ documento: 'sin-minutos.pdf' }),
        modelo({ documento: 'de-60.pdf', minutos: 60 }),
        modelo({ documento: 'de-90-a.pdf', minutos: 90 }),
        modelo({ documento: 'de-90-b.pdf', minutos: 90 }),
      ],
      { minutos: 90, propuesta_por_la_ia: false },
    );

    expect(origenDeLaDuracion(examen)).toStrictEqual({ origen: 'modelo', documento: 'de-90-a.pdf' });
  });

  it('@TARE-2.8 si ningún modelo tiene los minutos del examen, el primero que tenga minutos', () => {
    const examen = examenComprobado(
      [
        modelo({ documento: 'sin-minutos.pdf' }),
        modelo({ documento: 'de-60.pdf', minutos: 60 }),
        modelo({ documento: 'de-75.pdf', minutos: 75 }),
      ],
      { minutos: 90, propuesta_por_la_ia: false },
    );

    expect(origenDeLaDuracion(examen)).toStrictEqual({ origen: 'modelo', documento: 'de-60.pdf' });
  });

  it('@TARE-2.8 un examen que no sale de leerExamen y no tiene ningún modelo con minutos no cita ninguno', () => {
    const examen = examenComprobado([modelo({ documento: 'sin-minutos.pdf' })], {
      minutos: 90,
      propuesta_por_la_ia: false,
    });

    expect(origenDeLaDuracion(examen)).toStrictEqual({ origen: 'modelo' });
  });
});

describe('finDelExamen', () => {
  const duracion = (minutos: number): ExamenComprobado['duracion'] => ({ minutos, propuesta_por_la_ia: false });

  it('@TARE-2.10 el fin es el comienzo más los minutos, al milisegundo', () => {
    const examen = examenComprobado([modelo({ minutos: 90 })], duracion(90));

    expect(finDelExamen(examen, new Date('2026-12-06T10:00:00.000Z')).toISOString()).toBe('2026-12-06T11:30:00.000Z');
    expect(finDelExamen(examen, new Date('2026-12-06T10:00:00.123Z')).toISOString()).toBe('2026-12-06T11:30:00.123Z');
  });

  it('@TARE-2.10 un minuto son 60 000 milisegundos', () => {
    const examen = examenComprobado([modelo({ minutos: 1 })], duracion(1));
    const empezadoEn = new Date(1_000_000);

    expect(finDelExamen(examen, empezadoEn).getTime()).toBe(1_060_000);
  });

  it('@TARE-2.10 pasa de un día a otro y admite minutos con decimales', () => {
    expect(finDelExamen(examenComprobado([], duracion(90)), new Date('2026-12-31T23:00:00.000Z')).toISOString()).toBe(
      '2027-01-01T00:30:00.000Z',
    );
    expect(finDelExamen(examenComprobado([], duracion(1.5)), new Date('2026-12-06T10:00:00.000Z')).toISOString()).toBe(
      '2026-12-06T10:01:30.000Z',
    );
  });

  it('@TARE-2.10 no cambia la fecha de comienzo', () => {
    const empezadoEn = new Date('2026-12-06T10:00:00.000Z');

    finDelExamen(examenComprobado([], duracion(90)), empezadoEn);

    expect(empezadoEn.toISOString()).toBe('2026-12-06T10:00:00.000Z');
  });
});
