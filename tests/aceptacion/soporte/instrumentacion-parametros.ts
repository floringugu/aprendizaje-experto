import assert from 'node:assert/strict';
import type { ParametroAjustable } from '../../../src/aplicacion/plan/parametros-adaptativos.ts';
import { parametroNumerico } from '../../../src/aplicacion/comun/parametros.ts';
import { exportarTexto, lineasDe } from './csv.ts';
import type { Mundo } from './mundo.ts';
import { MS_POR_DIA } from './reloj.ts';
import { redondear, saltoDeConfiguracion, valorDeConfiguracion } from './parametros-ajustables.ts';
import { anotarPruebas, fijarValorActual, moverValorActual, optimizarPesos } from './planificador-parametros.ts';

// Lo que preparan y comprueban los pasos de INST-5 (los tres CSV de los parámetros adaptativos) con las funciones de PLAN: este
// fichero solo junta lo que INST-5 necesita de varias, y las cuentas de «cuántas filas había antes» de INST-5.4.

const RETENCION = 'retencion_objetivo_fsrs';

/** Las pruebas de un valor: cuántas hay y con qué acierto. */
export interface PruebasDeUnValorDelEscenario {
  readonly valor: number;
  readonly pruebas: number;
  readonly acierto: number;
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

/**
 * El bucle semanal de ese instante mueve la retención objetivo de `desde` a `hasta`. El valor de partida se fija antes que las
 * pruebas y que cualquier otro «Dado»: es de lo que se parte.
 */
export function moverLaRetencionEnElBucle(
  mundo: Mundo,
  peticion: { desde: number; hasta: number; instante: Date },
): void {
  mundo.prepararAntes(() => {
    fijarValorActual(mundo, { parametro: RETENCION, valor: peticion.desde });
  });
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
 * pesos de FSRS con los repasos mínimos para que el optimizador se ejecute. Después comprueba que cada ajuste dejó su fila en
 * cambios_parametros.csv y en pesos_fsrs.csv.
 */
export function moverUnValorYOptimizarLosPesos(mundo: Mundo): void {
  const partida = valorDeConfiguracion(mundo, RETENCION);
  mundo.listo();
  moverValorActual(mundo, { parametro: RETENCION, hasta: redondear(partida + saltoDeConfiguracion(mundo, RETENCION)) });
  const repasos = parametroNumerico(mundo.parametros, 'optimizador_fsrs_repasos_minimos');
  // Registrar los repasos hace avanzar el reloj, así que el bucle que optimiza va un día después: el reloj solo avanza.
  const fecha = new Date(mundo.reloj.ahora().getTime() + MS_POR_DIA);
  optimizarPesos(mundo, { repasos, fecha });
  // Sin esto el escenario pasaría en cuanto PLAN tenga impl, sin que INST escriba nada: el ajuste tiene que haber dejado su fila.
  for (const fichero of ['cambios_parametros.csv', 'pesos_fsrs.csv']) {
    assert.ok(lineasDe(exportarTexto(mundo, fichero)).length > 1, `${fichero} no tiene ninguna fila tras el ajuste`);
  }
}

/** El fichero conserva las líneas que tenía antes, y en el mismo orden: lo registrado después va detrás. */
export function comprobarQueConservaSusFilas(mundo: Mundo, fichero: string): void {
  const antes = mundo.instrumentacion.filasAntes?.get(fichero);
  assert.ok(antes !== undefined, `El escenario no anotó las filas de ${fichero} antes del ajuste`);
  const ahora = lineasDe(exportarTexto(mundo, fichero));
  assert.deepEqual(ahora.slice(0, antes.length), antes, `${fichero} ha cambiado lo que ya tenía registrado`);
}
