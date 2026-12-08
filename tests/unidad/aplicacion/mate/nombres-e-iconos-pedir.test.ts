import { describe, expect, it } from 'vitest';
import { crearCasosDeNombresEIconos } from '../../../../src/aplicacion/mate/nombres-e-iconos.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, mesaDe, objetivo } from '../comun/revision-fabricas.ts';
import {
  nombrado,
  propuesta,
  MESA,
  PIDEN_O1_Y_O2,
  dice,
  iaQueContesta,
  iaQueEspera,
  entorno,
  borradorDe,
  aprobadoDe,
  PETICION,
  idsPedidos,
} from './nombres-e-iconos-fabricas.ts';
import {
  CATALOGO_DE_PRUEBA,
  PARAMETROS_DE_NOMBRE,
  RUTA_DEL_BORRADOR,
  SUGERIDOS_DE_PRUEBA,
} from './redaccion-fabricas.ts';

// `pedirNombresEIconos` (MATE-10.7, 10.8, 10.10, 10.14, 10.20): qué se pide, las peticiones en curso y lo que contesta la IA.

describe('pedirNombresEIconos: qué se pide', () => {
  it('@MATE-10.14 sin IA acepta sin apartadas, sin leer ningún fichero ni escribir nada', async () => {
    const { casos, lecturas, escrituras } = entorno(undefined);

    const resultado = await casos.pedirNombresEIconos(PETICION);

    expect(resultado).toStrictEqual({ ok: true, valor: { apartadas: [] } });
    expect([lecturas, escrituras]).toStrictEqual([[], []]);
  });

  it('un aprobado que no cumple el formato rechaza como leerMesa y no llama a la IA (regla que la feature no cubre)', async () => {
    const { ia, peticiones } = iaQueContesta({});
    const { casos, base, escrituras } = entorno(ia);
    base.ficheros.escribir('contenido/otro.json', new TextEncoder().encode('{"objetivos": 1}'));
    escrituras.length = 0;

    const resultado = await casos.pedirNombresEIconos({ dominio: 'otro' });

    expect(resultado).toMatchObject({ ok: false, motivo: expect.stringContaining('no cumple el formato') as unknown });
    expect([peticiones, escrituras]).toStrictEqual([[], []]);
  });

  it('@MATE-10.7 sin objetivos sin nombre no pide nada ni escribe', async () => {
    const { ia, peticiones } = iaQueContesta({});
    const mesa = mesaDe({}, { objetivos: [nombrado('O1')] });
    const { casos, escrituras } = entorno(ia, mesa);

    const resultado = await casos.pedirNombresEIconos(PETICION);

    expect(resultado).toStrictEqual({ ok: true, valor: { apartadas: [] } });
    expect([peticiones, escrituras]).toStrictEqual([[], []]);
  });

  it('@MATE-10.7 la petición lleva solo los objetivos sin nombre, con su instrucción, y el catálogo; ningún documento', async () => {
    const { ia, peticiones } = iaQueContesta({});
    const { casos } = entorno(ia);

    await casos.pedirNombresEIconos(PETICION);

    expect(peticiones).toStrictEqual([{ nombresDe: PIDEN_O1_Y_O2, catalogoDeIconos: CATALOGO_DE_PRUEBA }]);
  });

  it('@MATE-10.9 un objetivo con propuesta en el borrador no se vuelve a pedir', async () => {
    const { ia, peticiones } = iaQueContesta({});
    const mesa = mesaDe({ propuestas_de_nombre: [propuesta('O1')] }, { objetivos: MESA.aprobado.objetivos.slice() });
    const { casos } = entorno(ia, mesa);

    await casos.pedirNombresEIconos(PETICION);

    expect(peticiones).toStrictEqual([
      { nombresDe: [{ objetivo: 'O2', instruccion: 'Instrucción de O2' }], catalogoDeIconos: CATALOGO_DE_PRUEBA },
    ]);
  });
});

describe('pedirNombresEIconos: las peticiones en curso', () => {
  it('@MATE-10.8 un objetivo con petición en curso no se vuelve a pedir, y los demás sí', async () => {
    const espera = iaQueEspera();
    const { casos, base } = entorno(espera.ia);
    const primera = casos.pedirNombresEIconos(PETICION);
    // Mientras la IA tarda, la persona aprueba un contenido con otro objetivo sin nombre.
    escribirMesa(base.ficheros, mesaDe({}, { objetivos: [...MESA.aprobado.objetivos, objetivo('O4')] }));

    const segunda = casos.pedirNombresEIconos(PETICION);

    expect(espera.peticiones.map(idsPedidos)).toStrictEqual([['O1', 'O2'], ['O4']]);
    espera.contestar({});
    await Promise.all([primera, segunda]);
  });

  it('@MATE-10.8 con todos en curso acepta sin pedir otra vez', async () => {
    const espera = iaQueEspera();
    const { casos } = entorno(espera.ia);
    const primera = casos.pedirNombresEIconos(PETICION);

    const segunda = await casos.pedirNombresEIconos(PETICION);

    expect(segunda).toStrictEqual({ ok: true, valor: { apartadas: [] } });
    expect(espera.peticiones).toHaveLength(1);
    espera.contestar({});
    await primera;
  });

  it('@MATE-10.8 la marca de un dominio no vale para otro: la clave lleva el dominio', async () => {
    const espera = iaQueEspera();
    const { casos, base } = entorno(espera.ia);
    escribirMesa(base.ficheros, MESA, 'otro');
    const primera = casos.pedirNombresEIconos(PETICION);

    const segunda = casos.pedirNombresEIconos({ dominio: 'otro' });

    expect(espera.peticiones).toHaveLength(2);
    espera.contestar({});
    await Promise.all([primera, segunda]);
  });

  it('@MATE-10.8 dos aplicaciones no se ven las marcas', async () => {
    const espera = iaQueEspera();
    const { casos, base } = entorno(espera.ia);
    const otra = crearCasosDeNombresEIconos({
      ficheros: base.ficheros,
      leerIa: () => espera.ia,
      leerParametros: () => PARAMETROS_DE_NOMBRE,
    });
    const primera = casos.pedirNombresEIconos(PETICION);

    const segunda = otra.pedirNombresEIconos(PETICION);

    expect(espera.peticiones).toHaveLength(2);
    espera.contestar({});
    await Promise.all([primera, segunda]);
  });

  it('@MATE-10.8 la marca se libera al contestar la IA, también con propuestas apartadas: el objetivo se pide otra vez', async () => {
    const { ia, peticiones } = iaQueContesta({ objetivos: [dice('O1', 'Nombre', 'no-existe')] });
    const { casos } = entorno(ia);
    await casos.pedirNombresEIconos(PETICION);

    await casos.pedirNombresEIconos(PETICION);

    expect(peticiones).toHaveLength(2);
  });

  it('@MATE-10.8 la marca se libera si la IA rechaza la promesa: el objetivo se pide otra vez', async () => {
    const espera = iaQueEspera();
    const { casos } = entorno(espera.ia);
    const primera = casos.pedirNombresEIconos(PETICION);
    espera.fallar(new Error('sin red'));
    await primera;

    const segunda = casos.pedirNombresEIconos(PETICION);

    expect(espera.peticiones).toHaveLength(2);
    espera.contestar({});
    await segunda;
  });
});

describe('pedirNombresEIconos: lo que contesta la IA', () => {
  it('@MATE-10.14 si la IA rechaza la promesa rechaza sin lanzar, con un motivo, y no escribe nada', async () => {
    const espera = iaQueEspera();
    const { casos, escrituras } = entorno(espera.ia);
    const pedido = casos.pedirNombresEIconos(PETICION);
    espera.fallar(new Error('sin red'));

    const resultado = await pedido;

    expect(resultado).toStrictEqual({
      ok: false,
      motivo: 'No se pudieron pedir los nombres y los iconos a la IA.',
    });
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-10.9 guarda las propuestas válidas en el borrador con los sugeridos completados, y no toca el aprobado', async () => {
    const { ia } = iaQueContesta({ objetivos: [dice('O1', '  Fracciones '), dice('O2', 'Decimales')] });
    const { casos, contenidos, escrituras } = entorno(ia);
    const aprobadoAntes = aprobadoDe(contenidos);

    const resultado = await casos.pedirNombresEIconos(PETICION);

    expect(resultado).toStrictEqual({ ok: true, valor: { apartadas: [] } });
    expect(borradorDe(contenidos)['propuestas_de_nombre']).toStrictEqual([
      { objetivo: 'O1', nombre: 'Fracciones', icono: 'i1', iconos_sugeridos: SUGERIDOS_DE_PRUEBA },
      { objetivo: 'O2', nombre: 'Decimales', icono: 'i1', iconos_sugeridos: SUGERIDOS_DE_PRUEBA },
    ]);
    expect(escrituras).toStrictEqual([RUTA_DEL_BORRADOR]);
    expect(aprobadoDe(contenidos)).toStrictEqual(aprobadoAntes);
  });

  it('@MATE-10.10 con válidas e inválidas guarda las válidas y devuelve las apartadas con su motivo', async () => {
    const { ia } = iaQueContesta({ objetivos: [dice('O1', 'Fracciones'), dice('O2', 'Decimales', 'no-existe')] });
    const { casos, contenidos } = entorno(ia);

    const resultado = await casos.pedirNombresEIconos(PETICION);

    expect(borradorDe(contenidos)['propuestas_de_nombre']).toMatchObject([{ objetivo: 'O1', nombre: 'Fracciones' }]);
    expect(resultado.ok && resultado.valor.apartadas).toStrictEqual([
      { objetivo: 'O2', motivo: 'su icono no está en el catálogo' },
    ]);
  });

  it('@MATE-10.10 si ninguna vale no escribe nada y las devuelve todas apartadas', async () => {
    const { ia } = iaQueContesta({ objetivos: [dice('O1', 'Fracciones', 'zz'), { id: 'O2', icono: 'i1' }] });
    const { casos, escrituras } = entorno(ia);

    const resultado = await casos.pedirNombresEIconos(PETICION);

    expect(escrituras).toStrictEqual([]);
    expect(resultado.ok && resultado.valor.apartadas.map(({ objetivo: id }) => id)).toStrictEqual(['O1', 'O2']);
  });

  it('@MATE-10.9 lo que la IA da de más (un objetivo no pedido o con nombre) se ignora', async () => {
    const { ia } = iaQueContesta({ objetivos: [dice('O3'), dice('O9'), dice('O1')] });
    const { casos, contenidos } = entorno(ia);

    const resultado = await casos.pedirNombresEIconos(PETICION);

    expect(resultado).toStrictEqual({ ok: true, valor: { apartadas: [] } });
    expect(borradorDe(contenidos)['propuestas_de_nombre']).toMatchObject([{ objetivo: 'O1' }]);
  });

  it('@MATE-10.12 si la persona aprobó un objetivo mientras la IA tardaba, no se guarda su propuesta ni se aparta', async () => {
    const espera = iaQueEspera();
    const { casos, base, contenidos } = entorno(espera.ia);
    const pedido = casos.pedirNombresEIconos(PETICION);
    escribirMesa(base.ficheros, mesaDe({}, { objetivos: [nombrado('O1'), objetivo('O2'), nombrado('O3')] }));

    espera.contestar({ objetivos: [dice('O1', 'Nombre', 'zz'), dice('O2', 'Decimales')] });
    const resultado = await pedido;

    expect(resultado).toStrictEqual({ ok: true, valor: { apartadas: [] } });
    expect(borradorDe(contenidos)['propuestas_de_nombre']).toMatchObject([{ objetivo: 'O2', nombre: 'Decimales' }]);
  });

  it('@MATE-10.12 si la persona escribió una propuesta mientras la IA tardaba, la de la IA no la sustituye', async () => {
    const espera = iaQueEspera();
    const { casos, base, contenidos } = entorno(espera.ia);
    const pedido = casos.pedirNombresEIconos(PETICION);
    const suya = propuesta('O1', { nombre: 'La mía', escrita_por_la_persona: true });
    escribirMesa(base.ficheros, mesaDe({ propuestas_de_nombre: [suya] }, MESA.aprobado));

    espera.contestar({ objetivos: [dice('O1', 'De la IA'), dice('O2', 'Decimales')] });
    await pedido;

    expect(borradorDe(contenidos)['propuestas_de_nombre']).toMatchObject([
      { objetivo: 'O1', nombre: 'La mía' },
      { objetivo: 'O2', nombre: 'Decimales' },
    ]);
  });

  it('si la mesa deja de leerse mientras la IA tarda, rechaza como leerMesa y no escribe nada (regla que la feature no cubre)', async () => {
    const espera = iaQueEspera();
    const { casos, base, escrituras } = entorno(espera.ia);
    const pedido = casos.pedirNombresEIconos(PETICION);
    base.ficheros.escribir(RUTA_DEL_BORRADOR, new TextEncoder().encode('no es json'));

    espera.contestar({ objetivos: [dice('O1')] });
    const resultado = await pedido;

    expect(resultado).toMatchObject({ ok: false, motivo: expect.stringContaining('no es JSON') as string });
    expect(escrituras).toStrictEqual([]);
  });

  it('un catálogo mal escrito lanza (error de configuración) y no deja marcas puestas', async () => {
    const { ia, peticiones } = iaQueContesta({});
    const memoria = ficherosEnMemoria();
    escribirMesa(memoria.ficheros, MESA);
    let parametros = {};
    const casos = crearCasosDeNombresEIconos({
      ficheros: memoria.ficheros,
      leerIa: () => ia,
      leerParametros: () => parametros,
    });

    await expect(casos.pedirNombresEIconos(PETICION)).rejects.toThrow();
    parametros = PARAMETROS_DE_NOMBRE;
    await casos.pedirNombresEIconos(PETICION);

    expect(peticiones).toHaveLength(1);
  });
});
