import { describe, expect, it } from 'vitest';
import type { CalificacionFsrs } from '../../../../src/aplicacion/comun/puertos.ts';
import {
  crearPlanificadorFsrs,
  programarConFsrs,
  recalcularConFsrs,
  type TarjetaFsrsJson,
} from '../../../../src/infraestructura/plan/planificador-fsrs.ts';

// El adaptador de `ts-fsrs` (PLAN): se prueba contra la librería de verdad, sin dobles.

const MS_POR_DIA = 24 * 60 * 60 * 1000;
const AHORA = new Date('2026-03-01T10:00:00Z');
const RETENCION = 0.9;

function primera(calificacion: CalificacionFsrs, retencionObjetivo = RETENCION) {
  return programarConFsrs({ tarjeta: undefined, calificacion, retencionObjetivo, ahora: AHORA });
}

function comoJson(tarjeta: unknown): TarjetaFsrsJson {
  return tarjeta as TarjetaFsrsJson;
}

/** Una tarjeta ya repasada dos veces, con la estabilidad suficiente para que la retención mueva la fecha. */
function tarjetaRepasada(): { tarjeta: TarjetaFsrsJson; ahora: Date } {
  const segundaSesion = new Date(AHORA.getTime() + 3 * MS_POR_DIA);
  const salida = programarConFsrs({
    tarjeta: primera('Good').tarjeta,
    calificacion: 'Good',
    retencionObjetivo: RETENCION,
    ahora: segundaSesion,
  });
  return { tarjeta: comoJson(salida.tarjeta), ahora: segundaSesion };
}

describe('programar con ts-fsrs, primera vez', () => {
  it('programa el repaso después de ahora y deja la tarjeta con un repaso hecho', () => {
    const salida = primera('Good');
    const tarjeta = comoJson(salida.tarjeta);

    expect(salida.proximoRepaso.getTime()).toBeGreaterThan(AHORA.getTime());
    expect(tarjeta.reps).toBe(1);
    expect(tarjeta.last_review).toBe(AHORA.toISOString());
    expect(tarjeta.due).toBe(salida.proximoRepaso.toISOString());
  });

  it('un fallo (Again) se repasa antes que un acierto (Good)', () => {
    const fallo = primera('Again');
    const acierto = primera('Good');

    expect(fallo.proximoRepaso.getTime()).toBeGreaterThan(AHORA.getTime());
    expect(fallo.proximoRepaso.getTime()).toBeLessThan(acierto.proximoRepaso.getTime());
    expect(comoJson(fallo.tarjeta).reps).toBe(1);
  });

  it('cada calificación usa su Rating: Hard <= Good <= Easy y Easy > Hard', () => {
    const dificil = primera('Hard').proximoRepaso.getTime();
    const bien = primera('Good').proximoRepaso.getTime();
    const facil = primera('Easy').proximoRepaso.getTime();

    expect(dificil).toBeLessThanOrEqual(bien);
    expect(bien).toBeLessThanOrEqual(facil);
    expect(facil).toBeGreaterThan(dificil);
  });

  it('es determinista (sin fuzz) y sin pasos de minutos: ni Again cae antes de un día', () => {
    expect(primera('Good')).toEqual(primera('Good'));
    expect(primera('Again')).toEqual(primera('Again'));
    expect(primera('Again').proximoRepaso.getTime() - AHORA.getTime()).toBeGreaterThanOrEqual(MS_POR_DIA);
  });
});

describe('programar con ts-fsrs, tarjeta guardada', () => {
  it('la tarjeta serializada lleva las fechas en texto y sobrevive al viaje por JSON', () => {
    const salida = primera('Good');
    const tarjeta = comoJson(salida.tarjeta);
    const guardada: unknown = JSON.parse(JSON.stringify(salida.tarjeta));
    const segundaSesion = new Date(AHORA.getTime() + 5 * MS_POR_DIA);
    const entrada = { calificacion: 'Good', retencionObjetivo: RETENCION, ahora: segundaSesion } as const;

    expect(typeof tarjeta.due).toBe('string');
    expect(typeof tarjeta.last_review).toBe('string');
    expect(programarConFsrs({ ...entrada, tarjeta: guardada })).toEqual(
      programarConFsrs({ ...entrada, tarjeta: salida.tarjeta }),
    );
  });

  it('la segunda sesión suma un repaso y programa más lejos que la primera', () => {
    const { tarjeta, ahora } = tarjetaRepasada();

    expect(tarjeta.reps).toBe(2);
    expect(tarjeta.last_review).toBe(ahora.toISOString());
    expect(new Date(tarjeta.due).getTime() - ahora.getTime()).toBeGreaterThan(
      primera('Good').proximoRepaso.getTime() - AHORA.getTime(),
    );
  });

  it('una tarjeta guardada que no es válida hace lanzar a la librería', () => {
    const entrada = { calificacion: 'Good', retencionObjetivo: RETENCION, ahora: AHORA } as const;

    expect(() => programarConFsrs({ ...entrada, tarjeta: { due: 'no es fecha' } })).toThrow();
  });
});

describe('la retención objetivo', () => {
  it('con más retención, programar acerca la fecha', () => {
    const { tarjeta, ahora } = tarjetaRepasada();
    const entrada = { tarjeta, calificacion: 'Good', ahora } as const;

    const exigente = programarConFsrs({ ...entrada, retencionObjetivo: 0.95 });
    const laxa = programarConFsrs({ ...entrada, retencionObjetivo: 0.8 });

    expect(exigente.proximoRepaso.getTime()).toBeLessThan(laxa.proximoRepaso.getTime());
  });

  it('con más retención, recalcular acerca la fecha', () => {
    const { tarjeta, ahora } = tarjetaRepasada();

    const exigente = recalcularConFsrs({ tarjeta, retencionObjetivo: 0.95, ahora });
    const laxa = recalcularConFsrs({ tarjeta, retencionObjetivo: 0.8, ahora });

    expect(exigente.proximoRepaso.getTime()).toBeLessThan(laxa.proximoRepaso.getTime());
  });
});

describe('recalcular con ts-fsrs', () => {
  it('la fecha es last_review más un número entero de días (al menos uno) y el resto de la tarjeta queda igual', () => {
    const { tarjeta, ahora } = tarjetaRepasada();
    const otroDia = new Date(ahora.getTime() + 20 * MS_POR_DIA);

    const salida = recalcularConFsrs({ tarjeta, retencionObjetivo: 0.95, ahora: otroDia });
    const nueva = comoJson(salida.tarjeta);
    const dias = (salida.proximoRepaso.getTime() - new Date(tarjeta.last_review ?? '').getTime()) / MS_POR_DIA;

    expect(Number.isInteger(dias)).toBe(true);
    expect(dias).toBeGreaterThanOrEqual(1);
    expect(nueva.scheduled_days).toBe(dias);
    expect(nueva.due).toBe(salida.proximoRepaso.toISOString());
    expect({ ...nueva, due: tarjeta.due, scheduled_days: tarjeta.scheduled_days }).toEqual(tarjeta);
  });

  it('cambia la fecha con la retención y conserva estabilidad, dificultad, repasos, estado y last_review', () => {
    const { tarjeta, ahora } = tarjetaRepasada();

    const salida = recalcularConFsrs({ tarjeta, retencionObjetivo: 0.95, ahora });
    const nueva = comoJson(salida.tarjeta);

    expect(nueva.due).not.toBe(tarjeta.due);
    expect(nueva.stability).toBe(tarjeta.stability);
    expect(nueva.difficulty).toBe(tarjeta.difficulty);
    expect(nueva.reps).toBe(tarjeta.reps);
    expect(nueva.state).toBe(tarjeta.state);
    expect(nueva.last_review).toBe(tarjeta.last_review);
  });

  it('sin last_review cuenta los días desde ahora y no inventa la clave', () => {
    const { tarjeta, ahora } = tarjetaRepasada();
    const sinUltimoRepaso = Object.fromEntries(Object.entries(tarjeta).filter(([clave]) => clave !== 'last_review'));

    const salida = recalcularConFsrs({ tarjeta: sinUltimoRepaso, retencionObjetivo: RETENCION, ahora });
    const dias = (salida.proximoRepaso.getTime() - ahora.getTime()) / MS_POR_DIA;

    expect(Number.isInteger(dias)).toBe(true);
    expect(dias).toBeGreaterThanOrEqual(1);
    expect('last_review' in comoJson(salida.tarjeta)).toBe(false);
  });
});

describe('crearPlanificadorFsrs', () => {
  it('expone programar y recalcular con los mismos resultados que las funciones', () => {
    const planificador = crearPlanificadorFsrs();
    const { tarjeta, ahora } = tarjetaRepasada();

    expect(
      planificador.programar({ tarjeta: undefined, calificacion: 'Easy', retencionObjetivo: RETENCION, ahora: AHORA }),
    ).toEqual(primera('Easy'));
    expect(planificador.recalcular({ tarjeta, retencionObjetivo: 0.95, ahora })).toEqual(
      recalcularConFsrs({ tarjeta, retencionObjetivo: 0.95, ahora }),
    );
  });
});
