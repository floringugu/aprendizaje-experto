import { describe, expect, it } from 'vitest';
import { cambioDeRango } from '../../../../src/dominio/bucl/cambio-de-rango.ts';
import type { RangoCalculado } from '../../../../src/dominio/mast/rangos.ts';

const SIN_RANGO: RangoCalculado = {};
const BRONCE_I: RangoCalculado = { rango: 'Bronce', nivel: 'I' };
const BRONCE_II: RangoCalculado = { rango: 'Bronce', nivel: 'II' };
const BRONCE_III: RangoCalculado = { rango: 'Bronce', nivel: 'III' };
const PLATA: RangoCalculado = { rango: 'Plata' };
const ORO: RangoCalculado = { rango: 'Oro' };
const DIAMANTE: RangoCalculado = { rango: 'Diamante' };

describe('cambioDeRango', () => {
  // Las filas de la tabla de BUCL-4.1 (en la feature el objetivo se llama «Límites»; aquí, «O1»).
  it.each([
    { caso: 'sin rango a Bronce I', antes: SIN_RANGO, ahora: BRONCE_I, esperado: 'O1 empieza en Bronce I' },
    { caso: 'Bronce I a Bronce II', antes: BRONCE_I, ahora: BRONCE_II, esperado: 'O1 sube a Bronce II' },
    { caso: 'Bronce III a Plata', antes: BRONCE_III, ahora: PLATA, esperado: 'O1 sube a Plata' },
    { caso: 'Plata a Oro', antes: PLATA, ahora: ORO, esperado: 'O1 sube a Oro' },
    { caso: 'Oro a Diamante', antes: ORO, ahora: DIAMANTE, esperado: 'O1 sube a Diamante' },
    { caso: 'Plata a Diamante', antes: PLATA, ahora: DIAMANTE, esperado: 'O1 sube a Diamante' },
    { caso: 'Bronce III a Bronce II', antes: BRONCE_III, ahora: BRONCE_II, esperado: 'O1 baja a Bronce II' },
    { caso: 'Plata a Bronce II', antes: PLATA, ahora: BRONCE_II, esperado: 'O1 vuelve a Bronce II' },
    { caso: 'Diamante a Bronce III', antes: DIAMANTE, ahora: BRONCE_III, esperado: 'O1 vuelve a Bronce III' },
  ])('@BUCL-4.1 de $caso', ({ antes, ahora, esperado }) => {
    expect(cambioDeRango('O1', antes, ahora)).toBe(esperado);
  });

  it.each([
    ['sin rango', SIN_RANGO],
    ['Bronce I', BRONCE_I],
    ['Bronce II', BRONCE_II],
    ['Bronce III', BRONCE_III],
    ['Plata', PLATA],
    ['Oro', ORO],
    ['Diamante', DIAMANTE],
  ])('@BUCL-4.2 sigue en %s: no hay cambio', (_nombre, rango) => {
    expect(cambioDeRango('O1', rango, rango)).toBeUndefined();
  });

  it('@BUCL-4.2 un objetivo con rango que ahora no lo tiene no lleva cambio', () => {
    expect(cambioDeRango('O1', BRONCE_II, SIN_RANGO)).toBeUndefined();
  });

  it('@BUCL-4.1 dentro de Bronce, de I a III sube a Bronce III', () => {
    expect(cambioDeRango('O1', BRONCE_I, BRONCE_III)).toBe('O1 sube a Bronce III');
  });

  it('@BUCL-4.1 entre Plata, Oro y Diamante, una bajada es «baja a»', () => {
    expect(cambioDeRango('O1', ORO, PLATA)).toBe('O1 baja a Plata');
    expect(cambioDeRango('O1', DIAMANTE, ORO)).toBe('O1 baja a Oro');
  });

  it('@BUCL-4.1 un Bronce sin nivel cuenta como Bronce I', () => {
    expect(cambioDeRango('O1', SIN_RANGO, { rango: 'Bronce' })).toBe('O1 empieza en Bronce I');
    expect(cambioDeRango('O1', { rango: 'Bronce' }, BRONCE_II)).toBe('O1 sube a Bronce II');
  });
});
