import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { crearCasosDeNombresEIconos } from '../../../../src/aplicacion/mate/nombres-e-iconos.ts';
import { MARCA_POR_REVISAR, TITULO_DE_LOS_NOMBRES } from '../../../../src/aplicacion/mate/propuestas-de-nombre.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, mesaDe, objetivo } from '../comun/revision-fabricas.ts';
import { entorno, iaQueContesta, MESA, nombrado, PETICION, propuesta } from './nombres-e-iconos-fabricas.ts';
import { DOMINIO, SUGERIDOS_DE_PRUEBA } from './redaccion-fabricas.ts';

// Las pantallas de la revisión de nombres e iconos (MATE-10.17 a 10.19, 10.9, 10.13): la rejilla de un objetivo, «Ver
// todos» y el apartado de «Material». Con ficheros en memoria; la lógica pura está en `propuestas-de-nombre-rejilla`.

const EN_EL_BORRADOR = { ...objetivo('O4'), nombre: 'Derivadas', icono: 'b1', iconos_sugeridos: ['b2', 'i1'] };
const CON_PROPUESTA = mesaDe(
  { propuestas_de_nombre: [propuesta('O1', { iconos_sugeridos: SUGERIDOS_DE_PRUEBA })] },
  { objetivos: [objetivo('O1'), nombrado('O3')] },
);
const CON_PENDIENTE = mesaDe({ objetivos: [EN_EL_BORRADOR] }, { objetivos: [nombrado('O3')] });

/** Los parámetros reales de `config/parametros/`, tal como los lee la aplicación. */
const PARAMETROS_REALES: ParametrosJson = Object.fromEntries(
  ['catalogo_iconos_objetivo', 'longitud_maxima_nombre_objetivo'].map((nombre) => [
    nombre,
    JSON.parse(
      readFileSync(new URL(`../../../../config/parametros/${nombre}.json`, import.meta.url), 'utf8'),
    ) as unknown,
  ]),
) as ParametrosJson;

describe('verRejillaDeIconos', () => {
  it('@MATE-10.17 una propuesta del borrador da el elegido primero y los 11 sugeridos tal cual están guardados', () => {
    const { casos, escrituras } = entorno(undefined, CON_PROPUESTA);

    const resultado = casos.verRejillaDeIconos({ ...PETICION, objetivo: 'O1' });

    expect(resultado.ok && resultado.valor).toMatchObject({
      iconos: ['i1', ...SUGERIDOS_DE_PRUEBA],
      elegido: 'i1',
      verTodos: true,
    });
    expect(resultado.ok && resultado.valor.iconos).toHaveLength(12);
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-10.17 trae el nombre de cada icono del catálogo para escribirlo al lado del dibujo', () => {
    const { casos } = entorno(undefined, CON_PROPUESTA);

    const resultado = casos.verRejillaDeIconos({ ...PETICION, objetivo: 'O1' });

    expect(resultado.ok && resultado.valor.nombresDeLosIconos).toMatchObject({
      i1: 'Tema de i1',
      b2: 'Tema de b2',
      'tema-general': 'Tema de tema-general',
    });
  });

  it('@MATE-10.4 trae el máximo de caracteres del nombre, de longitud_maxima_nombre_objetivo', () => {
    const { casos } = entorno(undefined, CON_PROPUESTA);

    const resultado = casos.verRejillaDeIconos({ ...PETICION, objetivo: 'O1' });

    expect(resultado.ok && resultado.valor.longitudMaximaDelNombre).toBe(30);
  });

  it('@MATE-10.4 una pieza pendiente del borrador da su icono y sus iconos_sugeridos', () => {
    const { casos } = entorno(undefined, CON_PENDIENTE);

    const resultado = casos.verRejillaDeIconos({ ...PETICION, objetivo: 'O4' });

    expect(resultado.ok && resultado.valor).toMatchObject({
      iconos: ['b1', 'b2', 'i1'],
      elegido: 'b1',
      verTodos: true,
    });
  });

  it('@MATE-10.14 un objetivo sin sugeridos da la rejilla vacía, con el botón «Ver todos» igualmente', () => {
    const sin = mesaDe({ propuestas_de_nombre: [propuesta('O1')] }, { objetivos: [objetivo('O1')] });
    const { casos } = entorno(undefined, sin);

    const resultado = casos.verRejillaDeIconos({ ...PETICION, objetivo: 'O1' });

    expect(resultado.ok && resultado.valor).toMatchObject({ iconos: [], elegido: 'i1', verTodos: true });
  });

  it('@MATE-10.17 un objetivo que no está en el borrador rechaza con «objetivo_no_encontrado» y no escribe nada', () => {
    const { casos, escrituras } = entorno(undefined, CON_PROPUESTA);

    const resultado = casos.verRejillaDeIconos({ ...PETICION, objetivo: 'O3' });

    expect(resultado).toStrictEqual({
      ok: false,
      motivo: 'Ese objetivo no está en el borrador.',
      causa: 'objetivo_no_encontrado',
    });
    expect(escrituras).toStrictEqual([]);
  });

  it('un dominio que no pasa dominioValido se rechaza sin leer nada (regla que la feature no cubre)', () => {
    const { casos, lecturas } = entorno();

    expect(casos.verRejillaDeIconos({ dominio: '../etc', objetivo: 'O1' })).toMatchObject({
      ok: false,
      campo: 'dominio',
    });
    expect(casos.verTodosLosIconos({ dominio: '../etc', objetivo: 'O1' })).toMatchObject({
      ok: false,
      campo: 'dominio',
    });
    expect(casos.apartadosDeMaterial({ dominio: '../etc' })).toMatchObject({ ok: false, campo: 'dominio' });
    expect(lecturas).toStrictEqual([]);
  });
});

describe('verTodosLosIconos', () => {
  it('@MATE-10.18 da el catálogo entero por ámbitos y en su orden, con el elegido de ese objetivo', () => {
    const { casos } = entorno(undefined, CON_PROPUESTA);

    const resultado = casos.verTodosLosIconos({ ...PETICION, objetivo: 'O1' });

    expect(resultado.ok && resultado.valor.elegido).toBe('i1');
    expect(resultado.ok && resultado.valor.ambitos.map(({ ambito }) => ambito)).toStrictEqual([
      'Ámbito A',
      'Ámbito B',
      'Tema general',
    ]);
    expect(resultado.ok && resultado.valor.ambitos.map(({ iconos }) => iconos)).toStrictEqual([
      Array.from({ length: 12 }, (_, n) => `i${String(n + 1)}`),
      ['b1', 'b2'],
      ['tema-general'],
    ]);
    expect(resultado.ok && resultado.valor.nombresDeLosIconos['b1']).toBe('Tema de b1');
  });

  it('@MATE-10.18 el elegido es el mismo que el de la rejilla, también en una pieza pendiente', () => {
    const { casos } = entorno(undefined, CON_PENDIENTE);

    const rejilla = casos.verRejillaDeIconos({ ...PETICION, objetivo: 'O4' });
    const todos = casos.verTodosLosIconos({ ...PETICION, objetivo: 'O4' });

    expect(todos.ok && todos.valor.elegido).toBe('b1');
    expect(todos.ok && todos.valor.elegido).toBe(rejilla.ok && rejilla.valor.elegido);
  });

  it('@MATE-10.18 un objetivo que no está en el borrador rechaza igual que la rejilla', () => {
    const { casos, escrituras } = entorno(undefined, CON_PROPUESTA);

    const resultado = casos.verTodosLosIconos({ ...PETICION, objetivo: 'O9' });

    expect(resultado).toMatchObject({ ok: false, causa: 'objetivo_no_encontrado' });
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-10.18 con el catálogo real: Matemáticas primero, con 12 iconos, y los nombres cortos con inicial en mayúscula', () => {
    const memoria = ficherosEnMemoria();
    escribirMesa(
      memoria.ficheros,
      mesaDe({ propuestas_de_nombre: [propuesta('O1', { icono: 'limites' })] }, MESA.aprobado),
    );
    const casos = crearCasosDeNombresEIconos({
      ficheros: memoria.ficheros,
      leerIa: () => undefined,
      leerParametros: () => PARAMETROS_REALES,
    });

    const resultado = casos.verTodosLosIconos({ dominio: DOMINIO, objetivo: 'O1' });

    expect(resultado.ok && resultado.valor.ambitos[0]?.ambito).toBe('Matemáticas');
    expect(resultado.ok && resultado.valor.ambitos[0]?.iconos).toHaveLength(12);
    expect(resultado.ok && resultado.valor.ambitos.at(-1)?.ambito).toBe('Tema general');
    expect(resultado.ok && resultado.valor.nombresDeLosIconos).toMatchObject({
      limites: 'Límites',
      derivadas: 'Derivadas',
      'tema-general': 'Tema general',
    });
  });
});

describe('un objetivo aprobado sin nombre ni icono y sin propuesta (sin IA)', () => {
  it('@MATE-10.14 tiene rejilla vacía y «Ver todos» con el catálogo entero y el icono de respaldo elegido', () => {
    const { casos } = entorno();

    const rejilla = casos.verRejillaDeIconos({ ...PETICION, objetivo: 'O2' });
    const todos = casos.verTodosLosIconos({ ...PETICION, objetivo: 'O2' });

    expect(rejilla).toMatchObject({ ok: true, valor: { iconos: [], elegido: 'tema-general', verTodos: true } });
    expect(todos.ok && todos.valor.elegido).toBe('tema-general');
    expect(todos.ok && todos.valor.ambitos.length).toBeGreaterThan(0);
  });
});

describe('apartadosDeMaterial', () => {
  it('@MATE-10.9 con una propuesta en el borrador sale el apartado «Nombres e iconos de los objetivos» «Por revisar»', () => {
    const { casos, escrituras } = entorno(undefined, CON_PROPUESTA);

    const resultado = casos.apartadosDeMaterial(PETICION);

    expect(resultado).toStrictEqual({
      ok: true,
      valor: [{ titulo: TITULO_DE_LOS_NOMBRES, marca: MARCA_POR_REVISAR }],
    });
    expect(TITULO_DE_LOS_NOMBRES).toBe('Nombres e iconos de los objetivos');
    expect(MARCA_POR_REVISAR).toBe('Por revisar');
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-10.14 sin propuestas pero con objetivos aprobados sin nombre ni icono sale sin la marca, aunque no haya IA', () => {
    const sinMarca = { ok: true, valor: [{ titulo: TITULO_DE_LOS_NOMBRES, marca: '' }] };

    expect(entorno().casos.apartadosDeMaterial(PETICION)).toStrictEqual(sinMarca);
  });

  it('@MATE-10.9 con IA configurada y sin propuestas no sale el apartado aunque falten nombres', () => {
    const { ia } = iaQueContesta({});

    expect(entorno(ia).casos.apartadosDeMaterial(PETICION)).toStrictEqual({ ok: true, valor: [] });
  });

  it('@MATE-10.9 sin propuestas y con todos los objetivos aprobados con nombre e icono la lista va vacía', () => {
    expect(entorno(undefined, CON_PENDIENTE).casos.apartadosDeMaterial(PETICION)).toStrictEqual({
      ok: true,
      valor: [],
    });
  });

  it('@MATE-10.9 una lista de propuestas vacía no cuenta', () => {
    const vacia = mesaDe({ propuestas_de_nombre: [] }, { objetivos: [nombrado('O3')] });

    expect(entorno(undefined, vacia).casos.apartadosDeMaterial(PETICION)).toStrictEqual({ ok: true, valor: [] });
  });

  it('@MATE-10.13 al aprobar los nombres y los iconos el apartado deja de salir', () => {
    const { casos } = entorno(undefined, CON_PROPUESTA);
    expect(casos.apartadosDeMaterial(PETICION)).toMatchObject({ ok: true, valor: [{ marca: MARCA_POR_REVISAR }] });

    casos.aprobarNombresEIconos(PETICION);

    expect(casos.apartadosDeMaterial(PETICION)).toStrictEqual({ ok: true, valor: [] });
  });
});
