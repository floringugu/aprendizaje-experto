import { describe, expect, it } from 'vitest';
import { empezarExamenFinal } from '../../../../src/aplicacion/tare/escribir-examen.ts';
import type { PreguntaCorregida } from '../../../../src/dominio/tare/examen-final.ts';
import { abierta, cerrada, conPreguntas } from '../../dominio/tare/examen-auxiliar.ts';
import { DOMINIO, dominarTodos, prepararExamen, type Preparado } from './preparacion-examen.ts';

// Los números y la fecha que dicen las líneas de «Lo que le puede faltar» al examen de la IA (TARE-2.7, TARE-3.3).

const PETICION = { dominio: DOMINIO };

/** Un examen válido: cuando un examen entregado tuvo el enunciado de C2, solo falla por repetirlo. */
const EXAMEN_QUE_REPITE_C2 = conPreguntas(
  cerrada('C1', 'O1'),
  cerrada('C2', 'O2'),
  cerrada('C3', 'O3'),
  abierta('A1', 'O1'),
);

/** Una pregunta cerrada ya entregada, con ese enunciado. */
function preguntaEntregada(id: string, enunciado: string): PreguntaCorregida {
  return { id, objetivo: 'O1', tipo: 'cerrada', enunciado, respuesta: 'a', resultado: 'fallada' };
}

/** Todos los objetivos dominados y una IA que escribe ese examen. */
function conExamenDeLaIa(examen: unknown): Preparado {
  const preparado = prepararExamen();
  dominarTodos(preparado.estado);
  preparado.ia.respuestaExamen = examen;
  return preparado;
}

/** Las faltas que da empezar, o nada si no se presentó por otro motivo. */
async function faltasAlEmpezar(preparado: Preparado) {
  const resultado = await empezarExamenFinal(preparado.entorno, PETICION);
  return resultado.ok && !resultado.valor.presentado ? resultado.valor.faltas : undefined;
}

describe('las faltas del examen de la IA dicen sus números', () => {
  it('@TARE-2.7 abiertas_fuera_de_proporcion da cuántas abiertas tiene el examen y entre cuántas debería tener', async () => {
    // El modelo tiene 3 cerradas y 1 abierta: de 7 preguntas se esperan 2 abiertas, entre 1 y 3. Hay 4.
    const demasiadasAbiertas = conPreguntas(
      cerrada('C1', 'O1'),
      cerrada('C2', 'O2'),
      cerrada('C3', 'O3'),
      abierta('A1', 'O1'),
      abierta('A2', 'O1'),
      abierta('A3', 'O1'),
      abierta('A4', 'O1'),
    );
    expect(await faltasAlEmpezar(conExamenDeLaIa(demasiadasAbiertas))).toStrictEqual([
      { codigo: 'abiertas_fuera_de_proporcion', abiertas: 4, minimo: 1, maximo: 3 },
    ]);
  });
});

describe('las faltas del examen de la IA dicen la fecha del examen anterior', () => {
  it('@TARE-3.3 repite_enunciado_de_examen_anterior da el día del examen entregado, en AAAA-MM-DD y UTC', async () => {
    const preparado = conExamenDeLaIa(EXAMEN_QUE_REPITE_C2);
    // Entregado a última hora del 15 de enero en UTC: el día es el 15, no el 16 de las zonas por delante de UTC.
    preparado.estado.examen.registrar({
      entregadoEn: new Date('2026-01-15T23:30:00Z'),
      preguntas: [preguntaEntregada('X1', 'Enunciado de C2')],
    });
    expect(await faltasAlEmpezar(preparado)).toStrictEqual([
      { codigo: 'repite_enunciado_de_examen_anterior', pregunta: 'C2', examenDel: '2026-01-15' },
    ]);
  });

  it('@TARE-3.3 si dos exámenes tuvieron el enunciado, da el día del más reciente', async () => {
    const preparado = conExamenDeLaIa(EXAMEN_QUE_REPITE_C2);
    preparado.estado.examen.registrar({
      entregadoEn: new Date('2026-01-15T12:00:00Z'),
      preguntas: [preguntaEntregada('X1', 'Enunciado de C2')],
    });
    preparado.estado.examen.registrar({
      entregadoEn: new Date('2026-04-20T12:00:00Z'),
      preguntas: [preguntaEntregada('Y1', 'Enunciado de C2')],
    });
    const faltas = await faltasAlEmpezar(preparado);
    expect(faltas?.map(({ examenDel }) => examenDel)).toStrictEqual(['2026-04-20']);
  });

  it('@TARE-3.3 una falta que no es de examen anterior no lleva `examenDel`', async () => {
    const sinO3 = conPreguntas(cerrada('C1', 'O1'), cerrada('C2', 'O2'), abierta('A1', 'O1'));
    const faltas = await faltasAlEmpezar(conExamenDeLaIa(sinO3));
    expect(faltas?.map((falta) => 'examenDel' in falta)).toStrictEqual([false]);
  });

  it('@TARE-3.3 la IA recibe solo los textos de los enunciados ya vistos, sin la fecha de sus exámenes', async () => {
    const preparado = conExamenDeLaIa(null);
    preparado.estado.examen.registrar({
      entregadoEn: new Date('2026-01-15T12:00:00Z'),
      preguntas: [preguntaEntregada('X1', 'Enunciado de X1')],
    });
    await empezarExamenFinal(preparado.entorno, PETICION);
    const vistos = preparado.ia.peticiones[0]?.enunciadosVistos;
    expect(vistos?.at(-1)).toBe('Enunciado de X1');
    expect(vistos?.every((enunciado) => typeof enunciado === 'string')).toBe(true);
  });
});
