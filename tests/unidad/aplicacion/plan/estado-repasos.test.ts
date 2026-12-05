import { describe, expect, it } from 'vitest';
import { RepasosDelDominio, type RepasoDeItem } from '../../../../src/aplicacion/plan/estado-repasos.ts';

const LUNES = new Date('2026-03-02T09:00:00Z');
const MARTES = new Date('2026-03-03T09:00:00Z');
const MEMORIA = { repeticiones: 1, intervaloDias: 1, factor: 2.5 };

/** Los repasos de un dominio al que se han programado estos ítems, en ese orden. */
function programados(...items: readonly (readonly [string, RepasoDeItem])[]): RepasosDelDominio {
  const repasos = new RepasosDelDominio();
  items.forEach(([id, repaso]) => {
    repasos.programar(id, repaso);
  });
  return repasos;
}

describe('RepasosDelDominio: el horizonte', () => {
  it('@PLAN-4.1 un dominio nuevo no tiene horizonte elegido', () => {
    expect(new RepasosDelDominio().horizonte).toBeUndefined();
  });

  it('@PLAN-3.1 elegir un horizonte lo guarda, y elegir otro lo sustituye', () => {
    const repasos = new RepasosDelDominio();
    repasos.elegirHorizonte('1 año');
    expect(repasos.horizonte).toBe('1 año');
    repasos.elegirHorizonte('1 semana');
    expect(repasos.horizonte).toBe('1 semana');
  });

  it('@PLAN-3.1 el horizonte no toca los repasos ya programados', () => {
    const repasos = programados(['Q1', { fecha: LUNES }]);
    repasos.elegirHorizonte('1 año');
    expect(repasos.de('Q1')).toStrictEqual({ fecha: LUNES });
  });
});

describe('RepasosDelDominio: lo programado de cada ítem', () => {
  it('@PLAN-4.1 un dominio nuevo no tiene ningún ítem programado', () => {
    const repasos = new RepasosDelDominio();
    expect(repasos.de('H1')).toBeUndefined();
    expect(repasos.todos.size).toBe(0);
  });

  it('@PLAN-1.1 lo programado de un ítem se recupera con su id, tal cual, y no se mezcla con el de otro', () => {
    const repasos = programados(['H1', { fecha: LUNES, fsrs: { n: 1 }, sm2: MEMORIA }], ['H2', { fecha: MARTES }]);
    expect(repasos.de('H1')).toStrictEqual({ fecha: LUNES, fsrs: { n: 1 }, sm2: MEMORIA });
    expect(repasos.de('H2')).toStrictEqual({ fecha: MARTES });
    expect(repasos.de('H3')).toBeUndefined();
  });

  it('@PLAN-2.1 programar un ítem otra vez sustituye entero lo que se sabía de él', () => {
    const repasos = programados(['H1', { fecha: LUNES, fsrs: { n: 1 }, sm2: MEMORIA }]);
    repasos.programar('H1', { fecha: MARTES });
    expect(repasos.de('H1')).toStrictEqual({ fecha: MARTES });
  });

  it('@PLAN-4.1 todos salen en el orden en que se programaron por primera vez, con lo último de cada uno', () => {
    const repasos = programados(['H2', { fecha: LUNES }], ['H1', { fecha: LUNES }], ['H2', { fecha: MARTES }]);
    expect([...repasos.todos]).toStrictEqual([
      ['H2', { fecha: MARTES }],
      ['H1', { fecha: LUNES }],
    ]);
  });
});

describe('RepasosDelDominio: los cambios que se guardan en progreso.json', () => {
  it('@PANT-2.1 un dominio nuevo no lleva cambios, y elegir el horizonte suma uno cada vez, aunque repita', () => {
    const repasos = new RepasosDelDominio();
    expect(repasos.cambios).toBe(0);
    repasos.elegirHorizonte('1 año');
    expect(repasos.cambios).toBe(1);
    repasos.elegirHorizonte('1 año');
    expect(repasos.cambios).toBe(2);
  });

  it('@PANT-2.1 programar un ítem suma uno cada vez, también al sustituir lo que se sabía de él', () => {
    const repasos = programados(['H1', { fecha: LUNES }], ['H2', { fecha: LUNES }]);
    expect(repasos.cambios).toBe(2);
    repasos.programar('H1', { fecha: MARTES, sm2: MEMORIA });
    repasos.programar('H1', { fecha: MARTES, sm2: MEMORIA });
    expect(repasos.cambios).toBe(4);
  });

  it('@PANT-2.1 mirar el horizonte, un repaso o la lista de todos no suma (regla que la feature no cubre)', () => {
    const repasos = programados(['H1', { fecha: LUNES }]);
    expect(repasos.horizonte).toBeUndefined();
    expect(repasos.de('H1')).toStrictEqual({ fecha: LUNES });
    expect(repasos.todos.size).toBe(1);
    expect(repasos.cambios).toBe(1);
  });
});
