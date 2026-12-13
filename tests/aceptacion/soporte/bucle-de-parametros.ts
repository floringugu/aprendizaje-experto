import { parametroNumerico } from '../../../src/aplicacion/comun/parametros.ts';
import { INTENCION_DE_PRUEBA, cerrarBucleSemanal, terminarBucleSemanal } from './acciones.ts';
import type { Mundo } from './mundo.ts';
import { instanteUtc } from './reloj.ts';

// El bucle semanal que mueve los valores y optimiza los pesos (PLAN-7, PLAN-8): se ejecuta en una fecha y se termina, para que
// el siguiente no reutilice el que quedó abierto. Lo usan las funciones de preparación que llama también INST-5.

const HORA_DEL_BUCLE = '09:00:00';
const DIA_DE_MARGEN = 1;

/** Un día (`AAAA-MM-DD`, a las 9:00) o un instante exacto. */
export type DiaOInstante = string | Date;

/** El instante que es: un día es ese día a las 9:00 UTC; un `Date` es él mismo. */
export function instanteDe(fecha: DiaOInstante): Date {
  return typeof fecha === 'string' ? instanteUtc(fecha, HORA_DEL_BUCLE) : fecha;
}

/** Termina el bucle semanal en curso dejando escrita una intención (BUCL-3.1). */
export function terminarElBucle(mundo: Mundo): void {
  terminarBucleSemanal(mundo, INTENCION_DE_PRUEBA);
}

/** Pasa el tiempo que hace falta para que pueda empezar el siguiente bucle semanal. */
export function esperarAlSiguienteBucle(mundo: Mundo): void {
  const periodicidad = parametroNumerico(mundo.parametros, 'periodicidad_bucle_dias');
  mundo.reloj.avanzarDias(periodicidad + DIA_DE_MARGEN);
}

/** El reloj de prueba solo avanza: si el instante ya pasó, el escenario pide algo que no puede darse. */
function avanzarHasta(mundo: Mundo, instante: Date): void {
  const ahora = mundo.reloj.ahora();
  if (instante.getTime() < ahora.getTime()) {
    throw new Error(
      `El escenario pide el bucle semanal el ${instante.toISOString()}, pero el reloj ya va por ${ahora.toISOString()} y solo avanza`,
    );
  }
  mundo.reloj.fijar(instante);
}

/**
 * Ejecuta el bucle semanal y lo termina. Con `fecha`, el reloj salta (hacia delante) antes a ese día (a las 9:00) o a ese instante; sin ella, se
 * ejecuta cuando está el reloj.
 */
export function ejecutarYTerminarElBucle(mundo: Mundo, fecha?: DiaOInstante): void {
  if (fecha !== undefined) {
    avanzarHasta(mundo, instanteDe(fecha));
  }
  cerrarBucleSemanal(mundo, INTENCION_DE_PRUEBA);
}
