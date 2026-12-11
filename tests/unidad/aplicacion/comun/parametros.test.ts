import { describe, expect, it } from 'vitest';
import {
  aciertoParaAprobar,
  parametroListaDeObjetos,
  parametroTexto,
} from '../../../../src/aplicacion/comun/parametros.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';

// Los dos lectores que añadió PLAN a los de números: un campo de texto de un objeto y una lista de objetos.

const HORIZONTES = [
  { horizonte: '1 semana', horizonte_dias: 7, fraccion_usada: 0.3, fraccion_minima: 0.2 },
  { horizonte: '1 año', horizonte_dias: 365, fraccion_usada: 0.075, fraccion_minima: 0.05 },
];
const CAMPOS = { textos: ['horizonte'], numeros: ['horizonte_dias', 'fraccion_usada'] } as const;

/** Los parámetros con uno solo, `x`, con ese valor. */
const con = (valor: unknown): ParametrosJson => ({ x: { valor } });

describe('parametroTexto', () => {
  it('@PLAN-1.1 devuelve el campo de texto del objeto, y no mira los demás', () => {
    expect(parametroTexto(con({ principal: 'fsrs', alternativa: 'sm2' }), 'x', 'principal')).toBe('fsrs');
    expect(parametroTexto(con({ principal: 'fsrs', alternativa: 'sm2' }), 'x', 'alternativa')).toBe('sm2');
  });

  it('falla, nombrando el parámetro, si no existe', () => {
    expect(() => parametroTexto({}, 'planificador_algoritmo', 'principal')).toThrow(
      'El parámetro «planificador_algoritmo» de config/parametros/ falta, no es un objeto o su campo «principal» no es texto',
    );
  });

  it.each([['sm2'], [2], [null], [['principal']], [undefined]])('falla si el valor es %j y no un objeto', (valor) => {
    expect(() => parametroTexto(con(valor), 'x', 'principal')).toThrow(/«x».*«principal»/);
  });

  it.each([[{}], [{ principal: 3 }], [{ principal: null }], [{ principal: ['fsrs'] }]])(
    'falla, nombrando el campo, si en %j no es texto',
    (valor) => {
      expect(() => parametroTexto(con(valor), 'x', 'principal')).toThrow(/«x».*«principal»/);
    },
  );
});

describe('parametroListaDeObjetos', () => {
  it('@PLAN-3.2 devuelve los objetos en su orden, con los campos pedidos', () => {
    const lista = parametroListaDeObjetos(con(HORIZONTES), 'x', CAMPOS);
    expect(lista.map(({ horizonte }) => horizonte)).toStrictEqual(['1 semana', '1 año']);
    expect(lista.map(({ horizonte_dias: dias }) => dias)).toStrictEqual([7, 365]);
    expect(lista.map(({ fraccion_usada: fraccion }) => fraccion)).toStrictEqual([0.3, 0.075]);
  });

  it('una lista vacía es válida', () => {
    expect(parametroListaDeObjetos(con([]), 'x', CAMPOS)).toStrictEqual([]);
  });

  it('sin campos que pedir, vale cualquier lista de objetos', () => {
    expect(parametroListaDeObjetos(con([{}, { a: 1 }]), 'x', { textos: [], numeros: [] })).toHaveLength(2);
  });

  it('falla, nombrando el parámetro, si no existe', () => {
    expect(() => parametroListaDeObjetos({}, 'intervalo_repaso_por_horizonte', CAMPOS)).toThrow(
      'El parámetro «intervalo_repaso_por_horizonte» de config/parametros/ falta o no es una lista',
    );
  });

  it.each([['1 semana'], [{ horizonte: '1 semana' }], [3], [null]])(
    'falla si el valor es %j y no una lista',
    (valor) => {
      expect(() => parametroListaDeObjetos(con(valor), 'x', CAMPOS)).toThrow(
        '«x» de config/parametros/ falta o no es una lista',
      );
    },
  );

  const MENSAJE =
    'El parámetro «x» de config/parametros/ tiene un elemento que no es un objeto con los campos de texto ' +
    '[horizonte] y los campos numéricos [horizonte_dias, fraccion_usada]';
  const UNO_BUENO = HORIZONTES[0];

  it.each([
    ['un texto suelto', '1 semana'],
    ['un número', 7],
    ['null', null],
    ['una lista', [UNO_BUENO]],
    ['sin el campo de texto', { horizonte_dias: 7, fraccion_usada: 0.3 }],
    ['con el campo de texto numérico', { ...UNO_BUENO, horizonte: 7 }],
    ['sin un campo numérico', { horizonte: '1 semana', fraccion_usada: 0.3 }],
    ['con el campo numérico en texto', { ...UNO_BUENO, horizonte_dias: '7' }],
    ['con el otro campo numérico en texto', { ...UNO_BUENO, fraccion_usada: '0.3' }],
  ])('falla, nombrando todos los campos, si un elemento es %s', (_caso, elemento) => {
    expect(() => parametroListaDeObjetos(con([UNO_BUENO, elemento]), 'x', CAMPOS)).toThrow(MENSAJE);
  });
});

describe('aciertoParaAprobar', () => {
  it('@TARE-5.1 devuelve la fracción de `acierto_examen_final`, sin convertirla a porcentaje', () => {
    expect(aciertoParaAprobar({ acierto_examen_final: { valor: 0.85 } })).toBe(0.85);
  });

  it.each([[undefined], ['0,85'], [null]])('falla, nombrando el parámetro, si su valor es %j', (valor) => {
    expect(() => aciertoParaAprobar({ acierto_examen_final: { valor } })).toThrow(
      'El parámetro «acierto_examen_final» de config/parametros/ falta o no es un número',
    );
  });

  it('falla si el parámetro no existe', () => {
    expect(() => aciertoParaAprobar({})).toThrow('«acierto_examen_final»');
  });
});
