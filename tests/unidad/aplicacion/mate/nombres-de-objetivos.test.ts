import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { catalogoDeIconos, reglasDeNombre } from '../../../../src/aplicacion/mate/nombres-de-objetivos.ts';

/** Un parámetro real de `config/parametros/`, tal como lo lee la aplicación. */
function parametroReal(nombre: string): { readonly valor: unknown } {
  const ruta = new URL(`../../../../config/parametros/${nombre}.json`, import.meta.url);
  return JSON.parse(readFileSync(ruta, 'utf8')) as { readonly valor: unknown };
}

const CATALOGO = [
  {
    ambito: 'Matemáticas',
    iconos: [
      { id: 'limites', tema: 'límites' },
      { id: 'derivadas', tema: 'derivadas' },
    ],
  },
  { ambito: 'Tema general', iconos: [{ id: 'tema-general', tema: 'cualquier otro tema' }] },
];

/** Parámetros con el catálogo dado (y nada más). */
function conCatalogo(valor: unknown): ParametrosJson {
  return { catalogo_iconos_objetivo: { valor } };
}

describe('catalogoDeIconos', () => {
  it('@MATE-10.1 devuelve los ámbitos y los iconos en su orden', () => {
    expect(catalogoDeIconos(conCatalogo(CATALOGO))).toStrictEqual(CATALOGO);
  });

  it('@MATE-10.1 se queda solo con ámbito, id y tema: los campos de más no pasan', () => {
    const conExtras = [{ ambito: 'A', otro: 1, iconos: [{ id: 'x', tema: 'y', dibujo: 'z' }] }];
    expect(catalogoDeIconos(conCatalogo(conExtras))).toStrictEqual([{ ambito: 'A', iconos: [{ id: 'x', tema: 'y' }] }]);
  });

  it('@MATE-10.1 un catálogo vacío es válido y da una lista vacía', () => {
    expect(catalogoDeIconos(conCatalogo([]))).toStrictEqual([]);
  });

  it('@MATE-10.1 un ámbito sin iconos es válido', () => {
    expect(catalogoDeIconos(conCatalogo([{ ambito: 'A', iconos: [] }]))).toStrictEqual([{ ambito: 'A', iconos: [] }]);
  });

  it('@MATE-10.1 lee el catálogo real: el último ámbito es «Tema general» y trae el icono de respaldo', () => {
    const catalogo = catalogoDeIconos({ catalogo_iconos_objetivo: parametroReal('catalogo_iconos_objetivo') });
    const ultimo = catalogo.at(-1);
    expect(ultimo?.ambito).toBe('Tema general');
    expect(ultimo?.iconos.map((icono) => icono.id)).toContain('tema-general');
  });
});

describe('catalogoDeIconos: errores de configuración', () => {
  it('@MATE-10.1 falla si falta el parámetro', () => {
    expect(() => catalogoDeIconos({})).toThrow(/«catalogo_iconos_objetivo».*no es una lista/);
  });

  it('@MATE-10.1 falla si el valor no es una lista', () => {
    expect(() => catalogoDeIconos(conCatalogo({ ambito: 'A', iconos: [] }))).toThrow(/no es una lista/);
  });

  it.each([
    ['no tiene `ambito`', [{ iconos: [] }]],
    ['tiene un `ambito` que no es texto', [{ ambito: 3, iconos: [] }]],
    ['no es un objeto', ['Matemáticas']],
  ])('@MATE-10.1 falla si un ámbito %s', (_descripcion, valor) => {
    expect(() => catalogoDeIconos(conCatalogo(valor))).toThrow(/«catalogo_iconos_objetivo».*«?ambito»?/);
  });

  it.each([
    ['falta `iconos`', [{ ambito: 'A' }]],
    ['`iconos` no es una lista', [{ ambito: 'A', iconos: 'limites' }]],
  ])('@MATE-10.1 falla si en un ámbito %s, y dice cuál', (_descripcion, valor) => {
    expect(() => catalogoDeIconos(conCatalogo(valor))).toThrow(/iconos del ámbito «A».*no es una lista/);
  });

  it.each([
    ['sin `id`', { tema: 'límites' }],
    ['sin `tema`', { id: 'limites' }],
    ['con `id` que no es texto', { id: 1, tema: 'límites' }],
    ['con `tema` que no es texto', { id: 'limites', tema: 1 }],
  ])('@MATE-10.1 falla si un icono va %s, y dice de qué ámbito', (_descripcion, icono) => {
    expect(() => catalogoDeIconos(conCatalogo([{ ambito: 'A', iconos: [icono] }]))).toThrow(
      /iconos del ámbito «A».*\[id, tema\]/,
    );
  });
});

describe('reglasDeNombre', () => {
  it('@MATE-10.2 junta el largo máximo y el catálogo', () => {
    const parametros: ParametrosJson = {
      longitud_maxima_nombre_objetivo: { valor: 12 },
      catalogo_iconos_objetivo: { valor: CATALOGO },
    };
    expect(reglasDeNombre(parametros)).toStrictEqual({ maximo: 12, catalogo: CATALOGO });
  });

  it('@MATE-10.2 con la configuración real, el máximo es 30 y el último ámbito, «Tema general»', () => {
    const reglas = reglasDeNombre({
      longitud_maxima_nombre_objetivo: parametroReal('longitud_maxima_nombre_objetivo'),
      catalogo_iconos_objetivo: parametroReal('catalogo_iconos_objetivo'),
    });
    expect(reglas.maximo).toBe(30);
    expect(reglas.catalogo.at(-1)?.ambito).toBe('Tema general');
  });

  it('@MATE-10.2 falla si falta el largo máximo o no es un número', () => {
    const catalogo = { catalogo_iconos_objetivo: { valor: CATALOGO } };
    expect(() => reglasDeNombre(catalogo)).toThrow(/«longitud_maxima_nombre_objetivo».*no es un número/);
    expect(() => reglasDeNombre({ ...catalogo, longitud_maxima_nombre_objetivo: { valor: '30' } })).toThrow(
      /no es un número/,
    );
  });

  it('@MATE-10.2 falla si falta el catálogo', () => {
    expect(() => reglasDeNombre({ longitud_maxima_nombre_objetivo: { valor: 30 } })).toThrow(
      /«catalogo_iconos_objetivo»/,
    );
  });
});
