import { describe, expect, it } from 'vitest';
import {
  cifra,
  FormatoRoto,
  listaDe,
  listaDeTextos,
  listaOpcionalDe,
  listaOpcionalDeTextos,
} from '../../../../src/aplicacion/comun/persistencia-lectura.ts';

// Los lectores de listas: una lista de lo que lea otro lector, con el lugar del elemento que falla.

describe('listaDe', () => {
  const listaDeCifras = listaDe(cifra);

  it('lee los elementos en su orden con el lector dado', () => {
    expect(listaDeCifras({ notas: [3, 1, 2] }, 'notas', 'dominios.O1.')).toStrictEqual([3, 1, 2]);
  });

  it('una lista vacía es válida', () => {
    expect(listaDeTextos({ tareas: [] }, 'tareas', '')).toStrictEqual([]);
  });

  it.each([[undefined], [null], ['3'], [{ 0: 3 }]])(
    'si la propiedad es %j y no una lista, nombra la propiedad',
    (valor) => {
      expect(() => listaDeCifras({ notas: valor }, 'notas', 'dominios.O1.')).toThrow(
        'progreso.json no cumple el formato: revisa dominios.O1.notas.',
      );
    },
  );

  it('un elemento que el lector no admite nombra su lugar en la lista', () => {
    expect(() => listaDeCifras({ notas: [1, Number.NaN, 3] }, 'notas', 'dominios.O1.')).toThrow(
      'progreso.json no cumple el formato: revisa dominios.O1.notas[1].',
    );
    expect(() => listaDeTextos({ tareas: ['a', 'b', 7] }, 'tareas', 'dominios.O1.')).toThrow(FormatoRoto);
    expect(() => listaDeTextos({ tareas: ['a', 'b', 7] }, 'tareas', 'dominios.O1.')).toThrow(
      'revisa dominios.O1.tareas[2].',
    );
  });
});

describe('listaOpcionalDe', () => {
  it('si la propiedad falta, es la lista vacía', () => {
    expect(listaOpcionalDeTextos({}, 'tareas', '')).toStrictEqual([]);
    expect(listaOpcionalDe(cifra)({ otra: 1 }, 'notas', '')).toStrictEqual([]);
  });

  it('si está, se lee como `listaDe`', () => {
    expect(listaOpcionalDeTextos({ tareas: ['a', 'b'] }, 'tareas', '')).toStrictEqual(['a', 'b']);
  });

  it('una propiedad que está pero no es una lista sigue siendo un fichero roto, aunque sea `null`', () => {
    expect(() => listaOpcionalDeTextos({ tareas: null }, 'tareas', 'dominios.O1.')).toThrow(
      'revisa dominios.O1.tareas.',
    );
    expect(() => listaOpcionalDeTextos({ tareas: [1] }, 'tareas', 'dominios.O1.')).toThrow('dominios.O1.tareas[0].');
  });
});
