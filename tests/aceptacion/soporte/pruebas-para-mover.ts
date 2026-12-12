import { parametroNumerico } from '../../../src/aplicacion/comun/parametros.ts';
import type { ParametroAjustable } from '../../../src/aplicacion/comun/puertos.ts';
import { presente } from './comprobar.ts';
import type { Mundo } from './mundo.ts';
import { valoresComparados } from './parametros-ajustables.ts';
import { anotarPruebas } from './pruebas-de-retencion.ts';
import { actualDe } from './valores-de-la-persona.ts';

// Las pruebas de retención que da un escenario a los valores de un parámetro, con el acierto de cada uno decidido por su
// posición entre los valores que se comparan (el más bajo, el actual, el más alto) y no por su número. Lo usan los pasos de
// PLAN-5, PLAN-7 y PLAN-9, que cuentan «datos suficientes» o «un acierto que sube» sin decir qué valor es cuál.

const MINIMO_DE_PRUEBAS = 'minimo_pruebas_por_brazo';
const PUNTOS_POR_UNIDAD = 100;
/** Con estos aciertos, de menor a mayor valor, el valor más alto supera al actual en 40 puntos: se sube. */
const ACIERTOS_PARA_SUBIR = [0.4, 0.5, 0.9];
/** Con estos, los valores más bajos aciertan más: es lo que sugerirían los datos si se pudiera ajustar un parámetro de medida. */
const ACIERTOS_CON_LOS_BAJOS_MEJOR = [0.9, 0.7, 0.5];
/** Dónde empieza el acierto de las pruebas que suben de un valor al siguiente (PLAN-7.11). */
const ACIERTO_INICIAL_DE_LA_PROGRESION = 0.4;
const PRUEBAS_DE_MENOS = 1;
const PRUEBAS_DE_MAS = 1;
/** El acierto de las pruebas que se reparten entre los valores sin favorecer a ninguno (PLAN-9.2). */
const ACIERTO_DE_LAS_PRUEBAS_REPARTIDAS = 0.6;

/** El acierto de la posición `posicion` de `total` valores: con menos valores que aciertos se usan los de los extremos. */
function aciertoDeLaPosicion(aciertos: readonly number[], posicion: number, total: number): number {
  const indice = total === aciertos.length || posicion === 0 ? posicion : aciertos.length - 1;
  return presente(aciertos[indice], `el acierto de la posición ${String(posicion)}`);
}

/** Las pruebas por valor de un parámetro son `pruebas`; el acierto de cada valor, de menor a mayor, es el de la lista. */
export function anotarPorPosicion(
  mundo: Mundo,
  peticion: { parametro: ParametroAjustable; pruebas: number; aciertos: readonly number[] },
): void {
  const { parametro, pruebas, aciertos } = peticion;
  const valores = valoresComparados(mundo, { parametro, actual: actualDe(mundo, parametro) });
  valores.forEach((valor, posicion) => {
    anotarPruebas(mundo, {
      parametro,
      valor,
      pruebas,
      acierto: aciertoDeLaPosicion(aciertos, posicion, valores.length),
    });
  });
}

/** Las pruebas mínimas por valor de la configuración del escenario. */
function minimoDePruebas(mundo: Mundo): number {
  return parametroNumerico(mundo.parametros, MINIMO_DE_PRUEBAS);
}

/** El parámetro tiene pruebas suficientes (o una menos) en cada valor, y el de mayor valor acierta mucho más que el actual. */
export function darDatosParaSubir(
  mundo: Mundo,
  peticion: { parametro: ParametroAjustable; suficientes: boolean },
): void {
  const pruebas = minimoDePruebas(mundo) - (peticion.suficientes ? 0 : PRUEBAS_DE_MENOS);
  anotarPorPosicion(mundo, { parametro: peticion.parametro, pruebas, aciertos: ACIERTOS_PARA_SUBIR });
}

/** Cuántas pruebas lleva cada valor cuando el escenario pide más que las mínimas. */
export function pruebasQueSuperanElMinimo(mundo: Mundo): number {
  return minimoDePruebas(mundo) + PRUEBAS_DE_MAS;
}

/** Cada valor del parámetro tiene `pruebas` pruebas y los valores más bajos aciertan más (PLAN-5.2). */
export function darAciertoALosValoresBajos(
  mundo: Mundo,
  peticion: { parametro: ParametroAjustable; pruebas: number },
): void {
  anotarPorPosicion(mundo, { ...peticion, aciertos: ACIERTOS_CON_LOS_BAJOS_MEJOR });
}

/** El acierto sube `puntos` puntos de un valor al siguiente, desde el 40 % del más bajo (PLAN-7.11). */
export function darAciertoQueSube(
  mundo: Mundo,
  peticion: { parametro: ParametroAjustable; pruebas: number; puntos: number },
): void {
  const { parametro, pruebas, puntos } = peticion;
  const total = valoresComparados(mundo, { parametro, actual: actualDe(mundo, parametro) }).length;
  const aciertos = Array.from(
    { length: total },
    (_, posicion) => ACIERTO_INICIAL_DE_LA_PROGRESION + (posicion * puntos) / PUNTOS_POR_UNIDAD,
  );
  anotarPorPosicion(mundo, { parametro, pruebas, aciertos });
}

/** Reparte `pruebas` pruebas entre los valores del parámetro, un 60 % de acierto en todas, y los primeros valores se llevan el resto. */
export function repartirPruebas(mundo: Mundo, peticion: { parametro: ParametroAjustable; pruebas: number }): void {
  const { parametro, pruebas } = peticion;
  const valores = valoresComparados(mundo, { parametro, actual: actualDe(mundo, parametro) });
  const base = Math.floor(pruebas / valores.length);
  const sobran = pruebas - base * valores.length;
  valores.forEach((valor, posicion) => {
    anotarPruebas(mundo, {
      parametro,
      valor,
      pruebas: base + (posicion < sobran ? 1 : 0),
      acierto: ACIERTO_DE_LAS_PRUEBAS_REPARTIDAS,
    });
  });
}

/** Cada valor del parámetro tiene el mínimo de pruebas, con ítems de todos los tipos y solo acertados los que mide (PLAN-7.9). */
export function darPruebasDeTodosLosTipos(mundo: Mundo, parametro: ParametroAjustable): void {
  const pruebas = minimoDePruebas(mundo);
  for (const valor of valoresComparados(mundo, { parametro, actual: actualDe(mundo, parametro) })) {
    anotarPruebas(mundo, { parametro, valor, pruebas, acierto: 1, todosLosTipos: true });
  }
}
