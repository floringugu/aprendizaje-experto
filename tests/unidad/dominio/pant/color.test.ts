import { describe, expect, it } from 'vitest';
import {
  aOklab,
  contraste,
  deOklab,
  distancia,
  esColor,
  luminancia,
  masCercanoConContraste,
} from '../../../../src/dominio/pant/color.ts';

// El color de los temas (PANT-5 a PANT-8): contraste de WCAG 2.2, distancia en OKLab con daltonismo y el color válido más cercano.

describe('esColor', () => {
  it('acepta #rrggbb en minúsculas', () => {
    expect(esColor('#1d6a4f')).toBe(true);
    expect(esColor('#000000')).toBe(true);
  });

  it.each(['#1D6A4F', '#1d6a4', '#1d6a4f0', '1d6a4f', 'rojo', '', ' #1d6a4f', '#1d6a4f ', '#gggggg'])(
    'rechaza «%s»',
    (texto) => {
      expect(esColor(texto)).toBe(false);
    },
  );
});

describe('luminancia y contraste (WCAG 2.2)', () => {
  it('da la luminancia relativa, con el tramo recto y el de la curva', () => {
    expect(luminancia('#000000')).toBe(0);
    expect(luminancia('#ffffff')).toBeCloseTo(1, 12);
    expect(luminancia('#808080')).toBeCloseTo(0.215_860_500_1, 9);
    expect(luminancia('#010101')).toBeCloseTo(0.000_303_527, 9);
  });

  it('pesa cada canal: el verde pesa más que el rojo y el rojo más que el azul', () => {
    expect(luminancia('#ff0000')).toBeCloseTo(0.2126, 6);
    expect(luminancia('#00ff00')).toBeCloseTo(0.7152, 6);
    expect(luminancia('#0000ff')).toBeCloseTo(0.0722, 6);
  });

  it('da 21 entre el negro y el blanco, 1 entre iguales y no depende del orden', () => {
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 9);
    expect(contraste('#ffffff', '#000000')).toBeCloseTo(21, 9);
    expect(contraste('#1d6a4f', '#1d6a4f')).toBe(1);
  });

  it('da el valor conocido de #767676 sobre blanco, el gris más claro que llega a 4,5', () => {
    expect(contraste('#767676', '#ffffff')).toBeCloseTo(4.542_225, 5);
  });

  it('falla si el texto no es un color #rrggbb', () => {
    expect(() => contraste('rojo', '#ffffff')).toThrow('«rojo» no es un color #rrggbb');
    expect(() => luminancia('#FFFFFF')).toThrow('«#FFFFFF» no es un color #rrggbb');
  });
});

describe('OKLab', () => {
  it('pasa un color a OKLab', () => {
    expect(aOklab('#ff0000')).toEqual({
      l: expect.closeTo(0.627_955_36, 6) as number,
      a: expect.closeTo(0.224_863_06, 6) as number,
      b: expect.closeTo(0.125_846_3, 6) as number,
    });
    expect(aOklab('#ffffff').l).toBeCloseTo(1, 6);
    expect(aOklab('#000000')).toEqual({ l: 0, a: 0, b: 0 });
  });

  it.each([
    '#000000',
    '#ffffff',
    '#010101',
    '#f6f1e7',
    '#171512',
    '#1d6a4f',
    '#89beeb',
    '#ee9781',
    '#014ec4',
    '#96befe',
  ])('vuelve de OKLab al mismo color: %s', (color) => {
    expect(deOklab(aOklab(color))).toBe(color);
  });

  it('recorta la claridad a [0, 1]', () => {
    expect(deOklab({ l: 2, a: 0, b: 0 })).toBe('#ffffff');
    expect(deOklab({ l: -1, a: 0, b: 0 })).toBe('#000000');
  });

  it('si el color no cabe en sRGB, mantiene la claridad y el matiz y le quita color', () => {
    const rojizo = deOklab({ l: 0.6, a: 0.4, b: 0.3 });
    expect(rojizo).toBe('#de4100');
    expect(aOklab(rojizo).l).toBeCloseTo(0.6, 1);
    expect(deOklab({ l: 0.6, a: -0.4, b: -0.3 })).toBe('#008faa');
  });
});

describe('distancia (ΔE en OKLab por cien, con daltonismo)', () => {
  it('es 100 entre el negro y el blanco y 0 entre iguales, con cualquier visión', () => {
    expect(distancia('#000000', '#ffffff', 'normal')).toBeCloseTo(100, 4);
    for (const vision of ['normal', 'deuteranopia', 'protanopia'] as const) {
      expect(distancia('#1d6a4f', '#1d6a4f', vision)).toBe(0);
    }
  });

  it('con daltonismo acerca el rojo y el verde, cada visión a su manera', () => {
    expect(distancia('#ff0000', '#00ff00', 'normal')).toBeCloseTo(51.981_289, 5);
    expect(distancia('#ff0000', '#00ff00', 'deuteranopia')).toBeCloseTo(22.215_467, 5);
    expect(distancia('#ff0000', '#00ff00', 'protanopia')).toBeCloseTo(44.086_107, 5);
  });

  it('los grises se ven casi igual con cualquier visión', () => {
    expect(distancia('#808080', '#404040', 'deuteranopia')).toBeCloseTo(distancia('#808080', '#404040', 'normal'), 3);
  });
});

// Cada búsqueda recorre los 16 millones de colores: tarda alrededor de un segundo.
describe('masCercanoConContraste (PANT-6.3)', { timeout: 30_000 }, () => {
  const TEXTOS = ['#1c1a17', '#5a5348'];

  it('da el color más cercano con el que todos los textos llegan al contraste mínimo', () => {
    const encontrado = masCercanoConContraste('#1f3a5f', TEXTOS, 4.5);
    expect(encontrado?.color).toBe('#76d4f0');
    expect(encontrado?.distancia).toBeCloseTo(47.908_672, 5);
    expect(contraste('#76d4f0', '#5a5348')).toBeGreaterThanOrEqual(4.5);
    expect(contraste('#76d4f0', '#1c1a17')).toBeGreaterThanOrEqual(4.5);
  });

  it('si el color elegido ya llega, es él mismo y la distancia es 0', () => {
    expect(masCercanoConContraste('#76d4f0', TEXTOS, 4.5)).toEqual({ color: '#76d4f0', distancia: 0 });
  });

  it('si ningún color llega, no propone ninguno', () => {
    expect(masCercanoConContraste('#1f3a5f', ['#1c1a17'], 18)).toBeUndefined();
  });

  it('con un mínimo que ni el blanco sobre el negro alcanza, no propone ninguno', () => {
    expect(masCercanoConContraste('#1f3a5f', ['#000000'], 21.5)).toBeUndefined();
    expect(masCercanoConContraste('#ffffff', ['#000000'], 21)).toEqual({ color: '#ffffff', distancia: 0 });
  });

  it('repite el resultado sin volver a buscar, y olvida las búsquedas más antiguas', () => {
    const primero = masCercanoConContraste('#1f3a5f', TEXTOS, 4.5);
    expect(masCercanoConContraste('#1f3a5f', TEXTOS, 4.5)).toBe(primero);
    for (let minimo = 22; minimo < 31; minimo += 1) {
      expect(masCercanoConContraste('#1f3a5f', TEXTOS, minimo)).toBeUndefined();
    }
    const otraVez = masCercanoConContraste('#1f3a5f', TEXTOS, 4.5);
    expect(otraVez).toEqual(primero);
    expect(otraVez).not.toBe(primero);
  });
});
