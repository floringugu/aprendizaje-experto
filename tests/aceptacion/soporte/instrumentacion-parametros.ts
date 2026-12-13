import assert from 'node:assert/strict';
import type { ParametroAjustable } from '../../../src/aplicacion/plan/parametros-adaptativos.ts';
import { esperarCasiIgual } from './comprobar.ts';
import { esperarAlSiguienteBucle, ejecutarYTerminarElBucle } from './bucle-de-parametros.ts';
import type { DiaOInstante } from './bucle-de-parametros.ts';
import { exportarTexto } from './csv.ts';
import type { Mundo } from './mundo.ts';
import { anotarPruebas, estadoDeUnParametro, fijarValorActual, optimizarPesos } from './planificador-parametros.ts';

// Lo que preparan y comprueban los pasos de INST-5 (los tres CSV de los parámetros adaptativos) con las funciones de PLAN: este
// fichero solo junta lo que INST-5 necesita de varias, y las cuentas de «cuántas filas había antes» de INST-5.4.

const RETENCION = 'retencion_objetivo_fsrs';
const REPASOS_PARA_OPTIMIZAR = 500;

/** Las pruebas de un valor: cuántas hay y con qué acierto. */
export interface PruebasDeUnValorDelEscenario {
  readonly valor: number;
  readonly pruebas: number;
  readonly acierto: number;
}

/** Las líneas de un CSV exportado, sin la última vacía. */
function lineasDe(texto: string): readonly string[] {
  return texto.split('\n').filter((linea) => linea !== '');
}

/** Cada valor del parámetro tiene sus pruebas: van a la cola de preparación, como los «Dado» de PLAN. */
export function darPruebasAlosValores(
  mundo: Mundo,
  peticion: { parametro: ParametroAjustable; valores: readonly PruebasDeUnValorDelEscenario[] },
): void {
  mundo.preparar(() => {
    for (const { valor, pruebas, acierto } of peticion.valores) {
      anotarPruebas(mundo, { parametro: peticion.parametro, valor, pruebas, acierto });
    }
  });
}

/** La retención objetivo de la persona es `valor`. Se fija antes que las pruebas y que cualquier otro «Dado»: es de lo que se parte. */
export function partirDeLaRetencion(mundo: Mundo, valor: number): void {
  mundo.prepararAntes(() => {
    fijarValorActual(mundo, { parametro: RETENCION, valor });
  });
}

/** El bucle semanal de ese instante se ejecuta y la retención objetivo pasa de un valor a otro. */
export function ejecutarElBucleYMoverLaRetencion(mundo: Mundo, peticion: { instante: Date; hasta: number }): void {
  mundo.listo();
  ejecutarYTerminarElBucle(mundo, peticion.instante);
  esperarCasiIgual(estadoDeUnParametro(mundo, RETENCION).actual, peticion.hasta, 'retención objetivo tras el bucle');
}

/** Lo que había en estos ficheros antes de que el ajuste hiciera nada: sus líneas, en el orden en que se exportaron. */
export function anotarLasFilasDe(mundo: Mundo, ficheros: readonly string[]): void {
  const antes = new Map<string, readonly string[]>();
  for (const fichero of ficheros) {
    const lineas = lineasDe(exportarTexto(mundo, fichero));
    assert.ok(lineas.length > 1, `${fichero} no tiene ninguna fila con la que comparar`);
    antes.set(fichero, lineas);
  }
  mundo.instrumentacion.filasAntes = antes;
}

/** Se mueve un valor (la retención objetivo) en un bucle semanal y, en otro posterior, se optimizan los pesos de FSRS. */
export function moverUnValorYOptimizarLosPesos(mundo: Mundo): void {
  partirDeLaRetencion(mundo, 0.9);
  darPruebasAlosValores(mundo, {
    parametro: RETENCION,
    valores: [
      { valor: 0.88, pruebas: 10, acierto: 0.6 },
      { valor: 0.9, pruebas: 10, acierto: 0.7 },
      { valor: 0.92, pruebas: 10, acierto: 0.8 },
    ],
  });
  mundo.listo();
  esperarAlSiguienteBucle(mundo);
  ejecutarYTerminarElBucle(mundo);
  esperarAlSiguienteBucle(mundo);
  const fecha: DiaOInstante = mundo.reloj.ahora();
  optimizarPesos(mundo, { repasos: REPASOS_PARA_OPTIMIZAR, fecha });
}

/** El fichero conserva las líneas que tenía antes, y en el mismo orden: lo registrado después va detrás. */
export function comprobarQueConservaSusFilas(mundo: Mundo, fichero: string): void {
  const antes = mundo.instrumentacion.filasAntes?.get(fichero);
  assert.ok(antes !== undefined, `El escenario no anotó las filas de ${fichero} antes del ajuste`);
  const ahora = lineasDe(exportarTexto(mundo, fichero));
  assert.deepEqual(ahora.slice(0, antes.length), antes, `${fichero} ha cambiado lo que ya tenía registrado`);
}
