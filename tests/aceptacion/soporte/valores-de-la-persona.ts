import type { ParametroAjustable } from '../../../src/aplicacion/comun/puertos.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import {
  fijarRangoDeConfiguracion,
  fijarSaltoDeConfiguracion,
  fijarValorDeConfiguracion,
  horizontePorDefecto,
  valorDeConfiguracion,
} from './parametros-ajustables.ts';

// Lo que un escenario dice de los valores de la persona: cuál es el actual, cuánto salta, hasta dónde llega y a qué valor le
// toca a un objetivo. Son las funciones de preparación de PLAN-5 a PLAN-9, y las llama también INST-5.

/**
 * El valor actual de la persona: el que un paso fijó o movió y, si no, el de partida de `config/parametros/`. La
 * aplicación lo sabe por su cuenta; esto es lo que el escenario cree que es.
 */
export function actualDe(mundo: Mundo, parametro: ParametroAjustable): number {
  return mundo.planificador.actuales.get(parametro) ?? valorDeConfiguracion(mundo, parametro);
}

/**
 * La persona no ha movido el parámetro y su valor actual es `valor`: el valor de partida de la configuración es ese, porque
 * mientras no se mueva el actual es el de partida (planificador.feature, introducción). Falla si ya se movió: entonces el
 * actual lo decide el bucle semanal, no el escenario.
 */
export function fijarValorActual(mundo: Mundo, peticion: { parametro: ParametroAjustable; valor: number }): void {
  if (mundo.planificador.movidos.has(peticion.parametro)) {
    throw new Error(`${peticion.parametro} ya se movió: su valor actual lo decide el bucle semanal`);
  }
  fijarValorDeConfiguracion(mundo, peticion);
  mundo.planificador.actuales.set(peticion.parametro, peticion.valor);
}

/** El salto del parámetro es `salto` (el de la fracción, una parte de la anchura de su rango: la que da ese salto). */
export function fijarSalto(mundo: Mundo, peticion: { parametro: ParametroAjustable; salto: number }): void {
  fijarSaltoDeConfiguracion(mundo, peticion);
}

/** El rango del parámetro es de `minimo` a `maximo`. */
export function fijarRango(
  mundo: Mundo,
  peticion: { parametro: ParametroAjustable; minimo: number; maximo: number },
): void {
  fijarRangoDeConfiguracion(mundo, peticion);
}

/**
 * Al objetivo le toca `valor` del parámetro cuando la aplicación lo sortee. `dominio` es el del mundo si no se dice otro. Se
 * llama antes de que la persona practique el objetivo por primera vez: el sorteo solo lo consulta entonces.
 */
export function forzarValor(
  mundo: Mundo,
  peticion: { objetivo: string; parametro: ParametroAjustable; valor: number; dominio?: string },
): void {
  mundo.sorteo.forzar({
    dominio: peticion.dominio ?? mundo.dominio,
    objetivo: peticion.objetivo,
    parametro: peticion.parametro,
    valor: peticion.valor,
  });
}

/** El horizonte que tiene ahora el dominio del mundo: el que la persona eligió o, si no, el primero de la configuración. */
export function horizonteDelDominio(mundo: Mundo): string {
  return mundo.planificador.horizonteDelDominio ?? horizontePorDefecto(mundo);
}

/** La persona elige ese horizonte para el dominio del mundo, si no es ya el suyo. */
export function elegirHorizonteDelDominio(mundo: Mundo, horizonte: string): void {
  if (horizonteDelDominio(mundo) === horizonte) {
    return;
  }
  aceptado(mundo.listo().elegirHorizonte({ dominio: mundo.dominio, horizonte }));
  mundo.planificador.horizonteDelDominio = horizonte;
}
