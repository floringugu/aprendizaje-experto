import { describe, expect, it } from 'vitest';
import { esEnteroNoNegativo, esLista, esRegistro } from '../../../../src/dominio/comun/guardas.ts';

// Es el refactor de la deuda del cierre de TARE, no un escenario: los tests dicen qué valores pasan cada guarda.
describe('esRegistro', () => {
  it('acepta un objeto, también vacío', () => {
    expect(esRegistro({ a: 1 })).toBe(true);
    expect(esRegistro({})).toBe(true);
  });

  it('rechaza null, las listas y lo que no es un objeto', () => {
    expect(esRegistro(null)).toBe(false);
    expect(esRegistro([])).toBe(false);
    expect(esRegistro([{ a: 1 }])).toBe(false);
    expect(esRegistro('texto')).toBe(false);
    expect(esRegistro(3)).toBe(false);
    expect(esRegistro(undefined)).toBe(false);
  });
});

describe('esLista', () => {
  it('acepta una lista, también vacía', () => {
    expect(esLista([])).toBe(true);
    expect(esLista([1, 'dos'])).toBe(true);
  });

  it('rechaza un objeto, un texto, null y undefined', () => {
    expect(esLista({ length: 0 })).toBe(false);
    expect(esLista('abc')).toBe(false);
    expect(esLista(null)).toBe(false);
    expect(esLista(undefined)).toBe(false);
  });
});

describe('esEnteroNoNegativo', () => {
  it('acepta el 0 y los enteros positivos', () => {
    expect(esEnteroNoNegativo(0)).toBe(true);
    expect(esEnteroNoNegativo(7)).toBe(true);
  });

  it('rechaza negativos, decimales, NaN, infinito y lo que no es un número', () => {
    expect(esEnteroNoNegativo(-1)).toBe(false);
    expect(esEnteroNoNegativo(1.5)).toBe(false);
    expect(esEnteroNoNegativo(Number.NaN)).toBe(false);
    expect(esEnteroNoNegativo(Number.POSITIVE_INFINITY)).toBe(false);
    expect(esEnteroNoNegativo('1')).toBe(false);
    expect(esEnteroNoNegativo(null)).toBe(false);
  });
});
