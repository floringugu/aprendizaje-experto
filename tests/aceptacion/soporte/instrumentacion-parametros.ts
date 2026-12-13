import assert from 'node:assert/strict';
import type { ParametroAjustable } from '../../../src/aplicacion/plan/parametros-adaptativos.ts';
import { parametroNumerico } from '../../../src/aplicacion/comun/parametros.ts';
import { exportarTexto } from './csv.ts';
import type { Mundo } from './mundo.ts';
import { redondear, saltoDeConfiguracion, valorDeConfiguracion } from './parametros-ajustables.ts';
import { anotarPruebas, fijarValorActual, moverValorActual, optimizarPesos } from './planificador-parametros.ts';

// Lo que preparan y comprueban los pasos de INST-5 (los tres CSV de los parámetros adaptativos) con las funciones de PLAN: este
// fichero solo junta lo que INST-5 necesita de varias, y las cuentas de «cuántas filas había antes» de INST-5.4.

const RETENCION = 'retencion_objetivo_fsrs';
const REPASOS_DE_MARGEN = 50;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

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

/** El bucle semanal de ese instante mueve la retención objetivo, que partía de `desde`, hasta `hasta`. */
export function moverLaRetencionEnElBucle(mundo: Mundo, peticion: { instante: Date; hasta: number }): void {
  mundo.listo();
  moverValorActual(mundo, { parametro: RETENCION, hasta: peticion.hasta, fecha: peticion.instante });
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

/**
 * Se mueve un valor (la retención objetivo, un salto hacia arriba) en un bucle semanal y, en otro posterior, se optimizan los
 * pesos de FSRS con los repasos justos para que el optimizador se ejecute.
 */
export function moverUnValorYOptimizarLosPesos(mundo: Mundo): void {
  const partida = valorDeConfiguracion(mundo, RETENCION);
  mundo.listo();
  moverValorActual(mundo, { parametro: RETENCION, hasta: redondear(partida + saltoDeConfiguracion(mundo, RETENCION)) });
  const repasos = parametroNumerico(mundo.parametros, 'optimizador_fsrs_repasos_minimos') + REPASOS_DE_MARGEN;
  // Registrar los repasos hace avanzar el reloj, así que el bucle que optimiza va un día después: el reloj solo avanza.
  const fecha = new Date(mundo.reloj.ahora().getTime() + MS_POR_DIA);
  optimizarPesos(mundo, { repasos, fecha });
}

/** El fichero conserva las líneas que tenía antes, y en el mismo orden: lo registrado después va detrás. */
export function comprobarQueConservaSusFilas(mundo: Mundo, fichero: string): void {
  const antes = mundo.instrumentacion.filasAntes?.get(fichero);
  assert.ok(antes !== undefined, `El escenario no anotó las filas de ${fichero} antes del ajuste`);
  const ahora = lineasDe(exportarTexto(mundo, fichero));
  assert.deepEqual(ahora.slice(0, antes.length), antes, `${fichero} ha cambiado lo que ya tenía registrado`);
}
