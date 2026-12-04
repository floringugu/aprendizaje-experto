import { describe, expect, it } from 'vitest';
import { siguientePorHorizonte, siguienteSm2, type MemoriaSm2 } from '../../../../src/dominio/plan/planificador.ts';

// Lo puro del planificador (PLAN): SM-2 y «fracción × horizonte», con datos y sin dobles. El planificador
// de la aplicación, que decide cuál usar, se prueba en planificador-aplicacion.test.ts.

const A_LAS_NUEVE = new Date('2026-03-02T09:00:00Z');

/** Los intervalos, en días, que dejan las respuestas de una racha (`true` acierta) desde `memoria`. */
function intervalos(racha: readonly boolean[], memoria?: MemoriaSm2): number[] {
  let actual = memoria;
  return racha.map((correcta) => {
    const repaso = siguienteSm2(actual, correcta, A_LAS_NUEVE);
    actual = repaso.memoria;
    return repaso.memoria.intervaloDias;
  });
}

describe('siguienteSm2', () => {
  it('@PLAN-2.1 sin fallos, los intervalos son 1, 6, 15 y 38 días: el anterior por 2,5, hacia arriba', () => {
    expect(intervalos([true, true, true, true])).toStrictEqual([1, 6, 15, 38]);
  });

  it('@PLAN-2.2 tras un fallo desde 2,5, los aciertos dan 1, 6, 11 y 19 días: el factor es 1,7', () => {
    expect(intervalos([false, true, true, true, true])).toStrictEqual([1, 1, 6, 11, 19]);
  });

  it('@PLAN-2.1 el primer acierto de un ítem sin memoria deja una repetición, 1 día y el factor sin cambiar', () => {
    expect(siguienteSm2(undefined, true, A_LAS_NUEVE)).toStrictEqual({
      memoria: { repeticiones: 1, intervaloDias: 1, factor: 2.5 },
      fecha: new Date('2026-03-03T09:00:00Z'),
    });
  });

  it('@PLAN-2.1 el segundo acierto deja dos repeticiones y 6 días, contados desde la hora de la respuesta', () => {
    const repaso = siguienteSm2({ repeticiones: 1, intervaloDias: 1, factor: 2.5 }, true, A_LAS_NUEVE);
    expect(repaso).toStrictEqual({
      memoria: { repeticiones: 2, intervaloDias: 6, factor: 2.5 },
      fecha: new Date('2026-03-08T09:00:00Z'),
    });
  });

  it('@PLAN-2.2 un fallo deja cero repeticiones, 1 día y el factor 0,8 más bajo', () => {
    const repaso = siguienteSm2({ repeticiones: 2, intervaloDias: 6, factor: 2.5 }, false, A_LAS_NUEVE);
    expect(repaso).toStrictEqual({
      memoria: { repeticiones: 0, intervaloDias: 1, factor: 1.7 },
      fecha: new Date('2026-03-03T09:00:00Z'),
    });
  });

  it('@PLAN-2.2 un fallo en un ítem sin memoria parte del factor 2,5', () => {
    expect(siguienteSm2(undefined, false, A_LAS_NUEVE).memoria).toStrictEqual({
      repeticiones: 0,
      intervaloDias: 1,
      factor: 1.7,
    });
  });

  // 2,1 − 0,8 es 1,3 justo; 2,2 − 0,8 es 1,4, con el resto de coma flotante que quita el redondeo.
  it.each([
    [2.2, 1.4],
    [2.1, 1.3],
    [1.7, 1.3],
    [1.5, 1.3],
    [1.3, 1.3],
  ])('@PLAN-2.2 un fallo con el factor %s lo deja en %s, sin pasar de 1,3', (antes, despues) => {
    const memoria = { repeticiones: 3, intervaloDias: 20, factor: antes };
    expect(siguienteSm2(memoria, false, A_LAS_NUEVE).memoria.factor).toBe(despues);
  });

  it.each([2.5, 2.2, 1.7, 1.3])('@PLAN-2.1 un acierto no cambia el factor %s', (factor) => {
    const memoria = { repeticiones: 3, intervaloDias: 20, factor };
    expect(siguienteSm2(memoria, true, A_LAS_NUEVE).memoria.factor).toBe(factor);
  });

  it('@PLAN-2.1 el intervalo se redondea hacia arriba sin que el resto de coma flotante lo suba un día más', () => {
    // 25 × 2,2 son 55 justos, pero en coma flotante dan 55,00000000000001 y `ceil` daría 56.
    const memoria = { repeticiones: 3, intervaloDias: 25, factor: 2.2 };
    expect(siguienteSm2(memoria, true, A_LAS_NUEVE).memoria.intervaloDias).toBe(55);
  });
});

describe('siguientePorHorizonte', () => {
  const RESPUESTA = new Date('2026-02-02T10:00:00Z');

  it.each([
    {
      caso: '@PLAN-3.1 0,3 × 7 días son 2 días, 2 horas y 24 minutos',
      fraccion: 0.3,
      dias: 7,
      sale: '2026-02-04T12:24',
    },
    { caso: '@PLAN-3.1 0,075 × 365 días son 27 días y 9 horas', fraccion: 0.075, dias: 365, sale: '2026-03-01T19:00' },
    { caso: '@PLAN-3.1 se redondea al milisegundo: 0,35 × 1 día', fraccion: 0.35, dias: 1, sale: '2026-02-02T18:24' },
  ])('$caso', ({ fraccion, dias, sale }) => {
    expect(siguientePorHorizonte(RESPUESTA, fraccion, dias)).toStrictEqual(new Date(`${sale}:00.000Z`));
  });
});
