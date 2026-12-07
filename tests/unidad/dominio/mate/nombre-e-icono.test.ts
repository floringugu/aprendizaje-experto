import { describe, expect, it } from 'vitest';
import { ICONOS_SUGERIDOS_POR_OBJETIVO } from '../../../../src/dominio/comun/unidades.ts';
import {
  fallaNombreEIcono,
  iconosSugeridos,
  nombreLimpio,
  type CatalogoDeIconos,
  type ReglasDeNombre,
} from '../../../../src/dominio/mate/nombre-e-icono.ts';

const MAXIMO = 5;

/** Los ids de un ámbito de los tests: `<prefijo>1`, `<prefijo>2`… hasta `cuantos`. */
function iconosDe(prefijo: string, cuantos: number): { id: string; tema: string }[] {
  return Array.from({ length: cuantos }, (_, i) => ({
    id: `${prefijo}${String(i + 1)}`,
    tema: `tema ${prefijo}${String(i + 1)}`,
  }));
}

/**
 * El catálogo de los tests: tres ámbitos de 6 iconos y el de respaldo. Tiene 19 iconos, más que los 11 sugeridos y
 * que los 12 del catálogo real, para que ni completar ni recortar acaben justo en el borde.
 */
const CATALOGO: CatalogoDeIconos = [
  { ambito: 'Álgebra', iconos: iconosDe('a', 6) },
  { ambito: 'Geometría', iconos: iconosDe('g', 6) },
  { ambito: 'Datos', iconos: iconosDe('d', 6) },
  { ambito: 'Tema general', iconos: [{ id: 'tema-general', tema: 'general' }] },
];

const REGLAS: ReglasDeNombre = { maximo: MAXIMO, catalogo: CATALOGO };

describe('nombreLimpio', () => {
  it('@MATE-10.1 quita los espacios del principio y del final', () => {
    expect(nombreLimpio('  Fracciones \n')).toBe('Fracciones');
  });

  it('@MATE-10.1 deja los espacios de dentro', () => {
    expect(nombreLimpio('Suma  de fracciones')).toBe('Suma  de fracciones');
  });

  it('@MATE-10.1 un texto solo de espacios queda vacío', () => {
    expect(nombreLimpio('   ')).toBe('');
  });

  it('@MATE-10.1 un valor que no es texto da undefined', () => {
    expect(nombreLimpio(undefined)).toBeUndefined();
    expect(nombreLimpio(null)).toBeUndefined();
    expect(nombreLimpio(42)).toBeUndefined();
    expect(nombreLimpio(['Fracciones'])).toBeUndefined();
  });
});

describe('fallaNombreEIcono: el nombre', () => {
  it('@MATE-10.1 un nombre y un icono que valen no fallan', () => {
    expect(fallaNombreEIcono('Suma', 'a1', REGLAS)).toBeUndefined();
  });

  it('@MATE-10.1 sin nombre da «falta» sin motivo', () => {
    expect(fallaNombreEIcono(undefined, 'a1', REGLAS)).toEqual({ falta: 'nombre' });
  });

  it('@MATE-10.1 un nombre que no es texto da «falta» sin motivo', () => {
    expect(fallaNombreEIcono(7, 'a1', REGLAS)).toEqual({ falta: 'nombre' });
  });

  it('@MATE-10.1 un nombre vacío da «falta» sin motivo', () => {
    expect(fallaNombreEIcono('', 'a1', REGLAS)).toEqual({ falta: 'nombre' });
  });

  it('@MATE-10.1 un nombre solo de espacios da «falta» sin motivo', () => {
    expect(fallaNombreEIcono('  \t ', 'a1', REGLAS)).toEqual({ falta: 'nombre' });
  });

  it('@MATE-10.2 un nombre de exactamente el máximo vale', () => {
    expect(fallaNombreEIcono('abcde', 'a1', REGLAS)).toBeUndefined();
  });

  it('@MATE-10.2 un nombre de un carácter más que el máximo da el motivo con el máximo', () => {
    expect(fallaNombreEIcono('abcdef', 'a1', REGLAS)).toEqual({
      falta: 'nombre',
      motivo: 'su nombre pasa de 5 caracteres',
    });
  });

  it('@MATE-10.2 el motivo lleva el máximo configurado, no uno fijo', () => {
    const reglas = { maximo: 30, catalogo: CATALOGO };
    expect(fallaNombreEIcono('x'.repeat(31), 'a1', reglas)).toEqual({
      falta: 'nombre',
      motivo: 'su nombre pasa de 30 caracteres',
    });
  });

  it('@MATE-10.2 los espacios de los extremos no cuentan para el largo', () => {
    expect(fallaNombreEIcono('   abcde   ', 'a1', REGLAS)).toBeUndefined();
  });

  it('@MATE-10.2 los espacios de dentro sí cuentan para el largo', () => {
    expect(fallaNombreEIcono('ab de f', 'a1', REGLAS)).toEqual({
      falta: 'nombre',
      motivo: 'su nombre pasa de 5 caracteres',
    });
  });

  it('@MATE-10.2 un emoji cuenta como un solo carácter (punto de código astral)', () => {
    // «😀» ocupa 2 unidades UTF-16: 5 emojis son 10 unidades pero 5 caracteres.
    expect(fallaNombreEIcono('😀😀😀😀😀', 'a1', REGLAS)).toBeUndefined();
  });

  it('@MATE-10.2 seis emojis pasan del máximo', () => {
    expect(fallaNombreEIcono('😀😀😀😀😀😀', 'a1', REGLAS)).toEqual({
      falta: 'nombre',
      motivo: 'su nombre pasa de 5 caracteres',
    });
  });

  it('@MATE-10.2 el nombre se mira antes que el icono', () => {
    expect(fallaNombreEIcono('', undefined, REGLAS)).toEqual({ falta: 'nombre' });
    expect(fallaNombreEIcono('abcdef', 'no-existe', REGLAS)).toEqual({
      falta: 'nombre',
      motivo: 'su nombre pasa de 5 caracteres',
    });
  });
});

describe('fallaNombreEIcono: el icono', () => {
  it('@MATE-10.10 el id de cualquier icono del catálogo vale, también el de un ámbito posterior', () => {
    expect(fallaNombreEIcono('Suma', 'd6', REGLAS)).toBeUndefined();
    expect(fallaNombreEIcono('Suma', 'tema-general', REGLAS)).toBeUndefined();
  });

  it('@MATE-10.10 sin icono da «falta» sin motivo', () => {
    expect(fallaNombreEIcono('Suma', undefined, REGLAS)).toEqual({ falta: 'icono' });
  });

  it('@MATE-10.10 un icono que no es texto da «falta» sin motivo', () => {
    expect(fallaNombreEIcono('Suma', 3, REGLAS)).toEqual({ falta: 'icono' });
    expect(fallaNombreEIcono('Suma', null, REGLAS)).toEqual({ falta: 'icono' });
  });

  it('@MATE-10.10 un texto vacío no está en el catálogo', () => {
    expect(fallaNombreEIcono('Suma', '', REGLAS)).toEqual({
      falta: 'icono',
      motivo: 'su icono no está en el catálogo',
    });
  });

  it('@MATE-10.10 un id que no es del catálogo da el motivo del catálogo', () => {
    expect(fallaNombreEIcono('Suma', 'no-existe', REGLAS)).toEqual({
      falta: 'icono',
      motivo: 'su icono no está en el catálogo',
    });
  });

  it('@MATE-10.10 un tema del catálogo no vale como id', () => {
    expect(fallaNombreEIcono('Suma', 'tema a1', REGLAS)).toEqual({
      falta: 'icono',
      motivo: 'su icono no está en el catálogo',
    });
  });

  it('@MATE-10.10 un SVG no vale', () => {
    expect(fallaNombreEIcono('Suma', '<svg xmlns="http://www.w3.org/2000/svg"></svg>', REGLAS)).toEqual({
      falta: 'icono',
      motivo: 'su icono no está en el catálogo',
    });
  });
});

describe('iconosSugeridos', () => {
  it('@MATE-10.16 la constante de los sugeridos es 11 y es menor que el catálogo de los tests', () => {
    expect(ICONOS_SUGERIDOS_POR_OBJETIVO).toBe(11);
    expect(CATALOGO.flatMap((a) => a.iconos).length).toBeGreaterThan(ICONOS_SUGERIDOS_POR_OBJETIVO + 1);
  });

  it('@MATE-10.16 sin lo que dijo la IA se completa con el ámbito del elegido y luego con los demás', () => {
    // g3 es el elegido: primero g1, g2, g4, g5, g6; después los ámbitos a (1.º) y d (3.º) en su orden.
    expect(iconosSugeridos('g3', undefined, CATALOGO)).toEqual([
      'g1',
      'g2',
      'g4',
      'g5',
      'g6',
      'a1',
      'a2',
      'a3',
      'a4',
      'a5',
      'a6',
    ]);
  });

  it('@MATE-10.16 los de la IA van primero y se completa con el ámbito del elegido', () => {
    expect(iconosSugeridos('a1', ['d2', 'g1'], CATALOGO)).toEqual([
      'd2',
      'g1',
      'a2',
      'a3',
      'a4',
      'a5',
      'a6',
      'g2',
      'g3',
      'g4',
      'g5',
    ]);
  });

  it('@MATE-10.16 se quitan los repetidos y se queda el primero', () => {
    expect(iconosSugeridos('a1', ['g2', 'd1', 'g2', 'd1', 'g2'], CATALOGO).slice(0, 4)).toEqual([
      'g2',
      'd1',
      'a2',
      'a3',
    ]);
  });

  it('@MATE-10.16 se quita el propio icono elegido de lo que dijo la IA', () => {
    const resultado = iconosSugeridos('a1', ['a1', 'g1'], CATALOGO);
    expect(resultado).not.toContain('a1');
    expect(resultado.slice(0, 2)).toEqual(['g1', 'a2']);
  });

  it('@MATE-10.16 se quitan los ids que no son del catálogo', () => {
    const resultado = iconosSugeridos('a1', ['inventado', 'g1', '<svg/>', 'tema g2'], CATALOGO);
    expect(resultado.slice(0, 2)).toEqual(['g1', 'a2']);
    expect(resultado).not.toContain('inventado');
    expect(resultado).not.toContain('<svg/>');
  });

  it('@MATE-10.16 se quita lo que dijo la IA que no es texto', () => {
    const resultado = iconosSugeridos('a1', [3, null, undefined, { id: 'g1' }, 'g2'], CATALOGO);
    expect(resultado.slice(0, 2)).toEqual(['g2', 'a2']);
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['un texto', 'g1'],
    ['un número', 4],
    ['un objeto', { 0: 'g1', length: 1 }],
  ])('@MATE-10.16 si lo que dijo la IA es %s cuenta como una lista vacía', (_nombre, dicho) => {
    expect(iconosSugeridos('a1', dicho, CATALOGO)).toEqual(iconosSugeridos('a1', [], CATALOGO));
  });

  it('@MATE-10.16 siempre da 11, sin repetidos y sin el elegido', () => {
    const resultado = iconosSugeridos('d4', ['g1', 'g1', 'x'], CATALOGO);
    expect(resultado).toHaveLength(ICONOS_SUGERIDOS_POR_OBJETIVO);
    expect(new Set(resultado).size).toBe(ICONOS_SUGERIDOS_POR_OBJETIVO);
    expect(resultado).not.toContain('d4');
  });

  it('@MATE-10.16 con exactamente 11 válidos no se añade nada', () => {
    const dicho = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'd1', 'd2', 'd3', 'd4', 'd5'];
    expect(iconosSugeridos('a1', dicho, CATALOGO)).toEqual(dicho);
  });

  it('@MATE-10.16 con más de 11 válidos se quedan los 11 primeros', () => {
    const dicho = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'a2'];
    expect(iconosSugeridos('a1', dicho, CATALOGO)).toEqual(dicho.slice(0, ICONOS_SUGERIDOS_POR_OBJETIVO));
  });

  it('@MATE-10.16 con 12 válidos tras quitar el elegido y repetidos se quedan 11', () => {
    const dicho = ['a1', 'g1', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'];
    const resultado = iconosSugeridos('a1', dicho, CATALOGO);
    expect(resultado).toEqual(['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'd1', 'd2', 'd3', 'd4', 'd5']);
  });

  it('@MATE-10.16 el elegido del ámbito de respaldo se completa con los demás ámbitos en su orden', () => {
    expect(iconosSugeridos('tema-general', [], CATALOGO)).toEqual([
      'a1',
      'a2',
      'a3',
      'a4',
      'a5',
      'a6',
      'g1',
      'g2',
      'g3',
      'g4',
      'g5',
    ]);
  });

  it('@MATE-10.16 un catálogo con menos iconos que 11 da todos los que hay menos el elegido', () => {
    const corto: CatalogoDeIconos = [{ ambito: 'Único', iconos: iconosDe('u', 4) }];
    expect(iconosSugeridos('u2', ['u4'], corto)).toEqual(['u4', 'u1', 'u3']);
  });

  it('@MATE-10.16 el resultado no cambia lo que se le pasa', () => {
    const dicho = ['g1', 'd1'];
    iconosSugeridos('a1', dicho, CATALOGO);
    expect(dicho).toEqual(['g1', 'd1']);
  });
});
