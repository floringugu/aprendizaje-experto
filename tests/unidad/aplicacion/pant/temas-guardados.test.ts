import { describe, expect, it } from 'vitest';
import {
  guardarTemasGuardados,
  leerTemasGuardados,
  TEMAS_POR_DEFECTO,
} from '../../../../src/aplicacion/pant/temas-guardados.ts';
import { borradorDeFabrica } from '../../../../src/dominio/pant/temas-de-fabrica.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { preferenciasGuardadas } from './escena-de-temas.ts';

// Lo que `preferencias.json` guarda de los temas (@PANT-4.5, @PANT-5.7), junto al modo y la vibración (@PANT-3).

const MAR = borradorDeFabrica('Mar');
const BOSQUE = { nombre: 'Bosque', borrador: MAR };
const DUNA = { nombre: 'Duna', borrador: borradorDeFabrica('Arcilla') };

function conPreferencias(contenido: unknown) {
  const { ficheros, contenidos } = ficherosEnMemoria();
  const texto = typeof contenido === 'string' ? contenido : JSON.stringify(contenido);
  contenidos.set('preferencias.json', new TextEncoder().encode(texto));
  return { ficheros, contenidos };
}

describe('leerTemasGuardados', () => {
  it('sin fichero vale Base elegido y ningún tema personal (@PANT-4.2)', () => {
    expect(leerTemasGuardados(ficherosEnMemoria().ficheros)).toStrictEqual({ elegido: 'Base', personales: [] });
    expect(TEMAS_POR_DEFECTO).toStrictEqual({ elegido: 'Base', personales: [] });
  });

  it('un fichero que no es JSON o no es un objeto vale lo de por defecto', () => {
    for (const contenido of ['esto no es JSON', 'null', '"Mar"', '7', '[1]']) {
      expect(leerTemasGuardados(conPreferencias(contenido).ficheros)).toStrictEqual(TEMAS_POR_DEFECTO);
    }
  });

  it('un fichero con solo el modo y la vibración vale lo de por defecto', () => {
    const { ficheros } = conPreferencias({ tema: 'oscuro', vibracion: false });
    expect(leerTemasGuardados(ficheros)).toStrictEqual(TEMAS_POR_DEFECTO);
  });

  it('lee el elegido y los personales en el orden guardado (@PANT-5.7)', () => {
    const { ficheros } = conPreferencias({ temaElegido: 'Duna', temasPersonales: [BOSQUE, DUNA] });
    expect(leerTemasGuardados(ficheros)).toStrictEqual({ elegido: 'Duna', personales: [BOSQUE, DUNA] });
  });

  it('un tema de fábrica elegido vale aunque no haya personales (@PANT-4.5)', () => {
    const { ficheros } = conPreferencias({ temaElegido: 'Prado' });
    expect(leerTemasGuardados(ficheros)).toStrictEqual({ elegido: 'Prado', personales: [] });
  });

  it('un elegido que no es de fábrica ni personal, o que no es un texto, vale Base', () => {
    for (const temaElegido of ['Selva', 7, null, ['Bosque'], undefined]) {
      const { ficheros } = conPreferencias({ temaElegido, temasPersonales: [BOSQUE] });
      expect(leerTemasGuardados(ficheros).elegido).toBe('Base');
    }
  });

  it('si el elegido era un personal mal formado, que se ignora, vale Base', () => {
    const malFormado = { nombre: 'Selva', borrador: { ...MAR, acento: 'rojo' } };
    const { ficheros } = conPreferencias({ temaElegido: 'Selva', temasPersonales: [malFormado, BOSQUE] });
    expect(leerTemasGuardados(ficheros)).toStrictEqual({ elegido: 'Base', personales: [BOSQUE] });
  });

  it('un personal mal formado se ignora sin tirar los demás', () => {
    const malos = [
      null,
      7,
      'Selva',
      {},
      { nombre: 'Sin borrador' },
      { nombre: 7, borrador: MAR },
      { borrador: MAR },
      { nombre: 'Base mala', borrador: { ...MAR, base: 'Cielo' } },
      { nombre: 'Bloque malo', borrador: { ...MAR, bloques: { ...MAR.bloques, cielo: 'azul' } } },
    ];
    const { ficheros } = conPreferencias({ temasPersonales: [malos[0], BOSQUE, ...malos.slice(1), DUNA] });
    expect(leerTemasGuardados(ficheros).personales).toStrictEqual([BOSQUE, DUNA]);
  });

  it('si la lista de personales no es una lista, no hay personales', () => {
    for (const temasPersonales of [BOSQUE, 'Bosque', null, 7]) {
      const { ficheros } = conPreferencias({ temaElegido: 'Mar', temasPersonales });
      expect(leerTemasGuardados(ficheros)).toStrictEqual({ elegido: 'Mar', personales: [] });
    }
  });

  it('un personal con el nombre de uno de fábrica o repetido se ignora: el selector no tiene dos temas con el mismo nombre', () => {
    const repetido = { nombre: 'Bosque', borrador: borradorDeFabrica('Prado') };
    const deFabrica = { nombre: 'Mar', borrador: MAR };
    const { ficheros } = conPreferencias({ temasPersonales: [deFabrica, BOSQUE, repetido, DUNA] });
    expect(leerTemasGuardados(ficheros).personales).toStrictEqual([BOSQUE, DUNA]);
  });

  it('los nombres se distinguen por mayúsculas: «bosque» y «Bosque» son dos temas', () => {
    const minusculas = { nombre: 'bosque', borrador: MAR };
    const { ficheros } = conPreferencias({ temasPersonales: [BOSQUE, minusculas] });
    expect(leerTemasGuardados(ficheros).personales).toStrictEqual([BOSQUE, minusculas]);
  });

  it('el borrador que lee es una copia con solo sus campos', () => {
    const { ficheros } = conPreferencias({ temasPersonales: [{ nombre: 'Bosque', borrador: { ...MAR, css: 'x' } }] });
    expect(leerTemasGuardados(ficheros).personales).toStrictEqual([BOSQUE]);
  });
});

describe('guardarTemasGuardados', () => {
  it('sin fichero crea uno solo con el elegido y los personales', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardarTemasGuardados(ficheros, { elegido: 'Bosque', personales: [BOSQUE] });
    expect(preferenciasGuardadas(contenidos)).toStrictEqual({ temaElegido: 'Bosque', temasPersonales: [BOSQUE] });
  });

  it('conserva el modo, la vibración y cualquier otra clave (@PANT-3.2, @PANT-4.4)', () => {
    const { ficheros, contenidos } = conPreferencias({ tema: 'oscuro', vibracion: false, otra: [1, 2] });
    guardarTemasGuardados(ficheros, { elegido: 'Mar', personales: [] });
    expect(preferenciasGuardadas(contenidos)).toStrictEqual({
      tema: 'oscuro',
      vibracion: false,
      otra: [1, 2],
      temaElegido: 'Mar',
      temasPersonales: [],
    });
  });

  it('sustituye lo que había de los temas', () => {
    const { ficheros, contenidos } = conPreferencias({ temaElegido: 'Mar', temasPersonales: [BOSQUE, DUNA] });
    guardarTemasGuardados(ficheros, { elegido: 'Base', personales: [DUNA] });
    expect(preferenciasGuardadas(contenidos)).toStrictEqual({ temaElegido: 'Base', temasPersonales: [DUNA] });
  });

  it('un fichero que no es un objeto JSON se sustituye por uno con solo estas dos claves', () => {
    for (const contenido of ['esto no es JSON', 'null', '[1, 2]', '7']) {
      const { ficheros, contenidos } = conPreferencias(contenido);
      guardarTemasGuardados(ficheros, { elegido: 'Base', personales: [] });
      expect(preferenciasGuardadas(contenidos)).toStrictEqual({ temaElegido: 'Base', temasPersonales: [] });
    }
  });

  it('lo que guarda se lee igual (@PANT-5.7)', () => {
    const { ficheros } = ficherosEnMemoria();
    const temas = { elegido: 'Duna', personales: [BOSQUE, DUNA] };
    guardarTemasGuardados(ficheros, temas);
    expect(leerTemasGuardados(ficheros)).toStrictEqual(temas);
  });
});
