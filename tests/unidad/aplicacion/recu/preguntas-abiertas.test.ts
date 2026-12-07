import { describe, expect, it } from 'vitest';
import type { Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import { consultarCorreccionDePreguntaAbierta } from '../../../../src/aplicacion/recu/preguntas-abiertas.ts';
import {
  ABIERTA,
  DESCRIPTORES,
  PETICION,
  RESPUESTA_DE_LA_ABIERTA,
  aceptado,
  colaDeLaSesion,
  entornoConIa,
  estadoDe,
  filasDeRespuestas,
  iaQueDa,
  intentos,
  practicar,
  responderYDeclarar,
} from './preguntas-abiertas-ayudantes.ts';

// La corrección de una pregunta abierta de la práctica (RECU-7.5 a RECU-7.9, RECU-7.11): lo que da la IA en cada
// pasada, la mediana, la nota dudosa y lo que queda como intento. Con la sesión de práctica de O1 en curso, A1 va
// la primera de la cola, y los cuatro problemas que la siguen son los que quedan si A1 sale sin volver.

const RESTO_DE_LA_COLA = ['X1', 'X2', 'X3', 'X4'];

const consultar = (entorno: Entorno) => consultarCorreccionDePreguntaAbierta(entorno, { ...PETICION, item: ABIERTA });

/** El valor de `correcta` de cada fila de A1 en respuestas.csv. */
const filasDeA1 = (entorno: Entorno): string[] =>
  filasDeRespuestas(entorno)
    .filter((fila) => fila['item'] === ABIERTA)
    .map((fila) => fila['correcta'] ?? '');

describe('corregir una pregunta abierta con tres pasadas', () => {
  it.each([
    { notas: [2, 2, 1], mediana: 2, resultado: 'acertada', correcta: true },
    { notas: [1, 2, 1], mediana: 1, resultado: 'fallada', correcta: false },
    { notas: [0, 1, 1], mediana: 1, resultado: 'fallada', correcta: false },
  ])('@RECU-7.5 con las notas $notas la mediana es $mediana y A1 queda $resultado', async (caso) => {
    const entorno = entornoConIa(iaQueDa(...caso.notas));
    practicar(entorno);

    const resultado = await responderYDeclarar(entorno);

    const criterios = [{ nivel: caso.mediana, notas: caso.notas }];
    expect(resultado).toMatchObject({
      corregida: true,
      correccion: { resultado: caso.resultado, notaDudosa: false, criterios },
    });
    expect(intentos(entorno)).toMatchObject([{ item: ABIERTA, correcta: caso.correcta, confianza: 3 }]);
  });

  it('@RECU-7.6 las notas 0, 2 y 1 son nota dudosa: sin intento, sin respuesta pendiente y fuera de la sesión', async () => {
    const entorno = entornoConIa(iaQueDa(0, 2, 1));
    practicar(entorno);
    expect(colaDeLaSesion(entorno)[0]).toBe(ABIERTA);

    const resultado = await responderYDeclarar(entorno);

    expect(resultado).toMatchObject({ corregida: true, correccion: { resultado: 'dudosa', notaDudosa: true } });
    expect(intentos(entorno)).toStrictEqual([]);
    expect(estadoDe(entorno).respuestas.respuestaPendiente(ABIERTA)).toBeUndefined();
    expect(estadoDe(entorno).respuestas.enCurso(ABIERTA)).toBe(false);
    // Sale de la cola como tras un intento, pero no vuelve: no hay fallo que reintentar.
    expect(colaDeLaSesion(entorno)).toStrictEqual(RESTO_DE_LA_COLA);
  });

  it.each([
    { notas: [2, 2, 2], filas: ['true'] },
    { notas: [1, 1, 1], filas: ['false'] },
    { notas: [0, 2, 1], filas: [] },
  ])('@RECU-7.7 con las notas $notas, respuestas.csv tiene las filas de A1 $filas', async ({ notas, filas }) => {
    const entorno = entornoConIa(iaQueDa(...notas));
    practicar(entorno);

    await responderYDeclarar(entorno);

    expect(filasDeA1(entorno)).toStrictEqual(filas);
  });

  it('@RECU-7.9 la corrección lleva el criterio con su nivel y descriptores, la justificación, la referencia y el aviso', async () => {
    const entorno = entornoConIa(iaQueDa(1, 1, 1));
    await responderYDeclarar(entorno);

    expect(aceptado(consultar(entorno))).toStrictEqual({
      item: ABIERTA,
      resultado: 'fallada',
      criterios: [
        {
          criterio: 'Argumento',
          nivel: 1,
          descriptorNivel: DESCRIPTORES[1],
          descriptorNivelMaximo: DESCRIPTORES[2],
          nivelQueBasta: 2,
          justificacion: 'Justificación del nivel 1',
          notas: [1, 1, 1],
        },
      ],
      avisos: ['la_nota_de_la_ia_puede_tener_errores'],
      notaDudosa: false,
      respuestaDeReferencia: RESPUESTA_DE_LA_ABIERTA.referencia,
    });
  });

  it('@RECU-7.9 la corrección de una nota dudosa también se consulta, y dice que lo es', async () => {
    const entorno = entornoConIa(iaQueDa(0, 2, 1));
    await responderYDeclarar(entorno);

    expect(aceptado(consultar(entorno))).toMatchObject({ resultado: 'dudosa', notaDudosa: true });
  });
});

describe('la IA no puede corregir', () => {
  it.each([
    ['sin IA configurada', undefined],
    ['con una IA que rechaza todas las pasadas', iaQueDa()],
  ])('@RECU-7.8 %s: no se ha podido corregir, sin intento, la sesión sigue y no se consulta', async (_caso, ia) => {
    const entorno = entornoConIa(ia);
    practicar(entorno);

    const resultado = await responderYDeclarar(entorno);

    expect(resultado).toStrictEqual({ corregida: false, aviso: 'no_se_ha_podido_corregir' });
    expect(intentos(entorno)).toStrictEqual([]);
    expect(estadoDe(entorno).respuestas.respuestaPendiente(ABIERTA)).toBeUndefined();
    expect(colaDeLaSesion(entorno)).toStrictEqual(RESTO_DE_LA_COLA);
    expect(consultar(entorno)).toMatchObject({ ok: false });
  });
});

describe('lo que se le pide a la IA y las cifras de la configuración', () => {
  const CINCO_PASADAS = {
    correcciones_por_pregunta_abierta: { valor: 5 },
    diferencia_maxima_nota_dudosa: { valor: 0 },
  };

  it.each([
    { notas: [2, 2, 2, 2, 2], resultado: 'acertada' },
    { notas: [2, 2, 2, 2, 1], resultado: 'dudosa' },
  ])('@RECU-7.11 con 5 pasadas y diferencia 0, las notas $notas dan $resultado', async ({ notas, resultado }) => {
    const ia = iaQueDa(...notas);
    const entorno = entornoConIa(ia, CINCO_PASADAS);

    const corregida = await responderYDeclarar(entorno);

    expect(ia.peticiones).toHaveLength(5);
    expect(corregida).toMatchObject({ corregida: true, correccion: { resultado } });
  });

  it('@RECU-7.5 la petición a la IA lleva enunciado, referencia y ejemplos, y la rúbrica sin el nivel que basta', async () => {
    const ia = iaQueDa(2, 2, 2);

    await responderYDeclarar(entornoConIa(ia));

    expect(ia.peticiones).toHaveLength(3);
    expect(ia.peticiones[0]).toStrictEqual({
      pregunta: 'Enunciado de A1',
      rubrica: [{ criterio: 'Argumento', niveles: RESPUESTA_DE_LA_ABIERTA.rubrica[0]?.niveles }],
      respuestaDeReferencia: RESPUESTA_DE_LA_ABIERTA.referencia,
      ejemplosPorNivel: [0, 1, 2].map((nivel) => ({ nivel, ejemplo: `Ejemplo de nivel ${String(nivel)}` })),
      respuesta: 'Mi respuesta',
    });
  });
});
