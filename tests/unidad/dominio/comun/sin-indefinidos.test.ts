import { describe, expect, it } from 'vitest';
import { sinIndefinidos } from '../../../../src/dominio/comun/sin-indefinidos.ts';

// Es el refactor de la deuda D21, no un escenario: los tests dicen qué se omite y qué se conserva.
describe('sinIndefinidos', () => {
  it('D21 quita los campos que valen undefined: la clave no queda en el objeto', () => {
    const resultado = sinIndefinidos({ id: 'a', acierto: undefined, total: 3 });

    expect(resultado).toStrictEqual({ id: 'a', total: 3 });
    expect(Object.keys(resultado)).toStrictEqual(['id', 'total']);
    expect('acierto' in resultado).toBe(false);
  });

  it('D21 deja los campos que tienen valor, aunque ese valor sea falso: null, 0, cadena vacía y false', () => {
    const campos = { nulo: null, cero: 0, vacia: '', falso: false, noEsUnNumero: Number.NaN };

    expect(sinIndefinidos(campos)).toStrictEqual(campos);
  });

  it('D21 conserva el orden de los campos que se quedan', () => {
    const resultado = sinIndefinidos({ segundo: 2, quitado: undefined, primero: 1, tercero: 3 });

    expect(Object.keys(resultado)).toStrictEqual(['segundo', 'primero', 'tercero']);
  });

  it('D21 no modifica el objeto de entrada', () => {
    const entrada = { a: 1, b: undefined };

    const resultado = sinIndefinidos(entrada);

    expect(entrada).toStrictEqual({ a: 1, b: undefined });
    expect('b' in entrada).toBe(true);
    expect(resultado).not.toBe(entrada);
  });

  it('D21 solo mira el primer nivel: un undefined dentro de un campo se queda', () => {
    const interior = { hondo: undefined };
    const resultado = sinIndefinidos({ interior, lista: [undefined, 1] });

    expect(resultado).toStrictEqual({ interior: { hondo: undefined }, lista: [undefined, 1] });
    expect(resultado.interior).toBe(interior);
  });

  it('D21 un objeto vacío da otro objeto vacío, y uno con todo undefined también', () => {
    expect(sinIndefinidos({})).toStrictEqual({});
    expect(sinIndefinidos({ a: undefined, b: undefined })).toStrictEqual({});
  });

  it('D21 el resultado se puede esparcir sobre otro objeto sin pisar sus campos con undefined', () => {
    const base = { id: 'a', nota: 'de antes' };

    expect({ ...base, ...sinIndefinidos({ nota: undefined, extra: 1 }) }).toStrictEqual({
      id: 'a',
      nota: 'de antes',
      extra: 1,
    });
  });
});
