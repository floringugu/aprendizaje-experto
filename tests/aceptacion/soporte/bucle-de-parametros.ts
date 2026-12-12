import { ejecutarBucleSemanal } from './acciones.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { instanteUtc } from './reloj.ts';

// El bucle semanal que mueve los valores y optimiza los pesos (PLAN-7, PLAN-8): se ejecuta en una fecha y se termina, para que
// el siguiente no reutilice el que quedó abierto. Lo usan las funciones de preparación que llama también INST-5.

/** Algo más que la periodicidad del bucle, para que el siguiente bucle semanal empiece de cero. */
const DIAS_ENTRE_BUCLES = 8;
const HORA_DEL_BUCLE = '09:00:00';
const INTENCION_DEL_BUCLE = 'si son las 9:00 y estoy en la mesa, hago 20 problemas';

/** Un día (`AAAA-MM-DD`, a las 9:00) o un instante exacto. */
export type DiaOInstante = string | Date;

/** El instante que es: un día es ese día a las 9:00 UTC; un `Date` es él mismo. */
export function instanteDe(fecha: DiaOInstante): Date {
  return typeof fecha === 'string' ? instanteUtc(fecha, HORA_DEL_BUCLE) : fecha;
}

/** Termina el bucle semanal en curso dejando escrita una intención (BUCL-3.1). */
export function terminarElBucle(mundo: Mundo): void {
  aceptado(
    mundo.aplicacion().terminarBucle({
      dominio: mundo.dominio,
      intencion: { accion: 'nueva', texto: INTENCION_DEL_BUCLE },
    }),
  );
}

/** Pasa el tiempo que hace falta para que pueda empezar el siguiente bucle semanal. */
export function esperarAlSiguienteBucle(mundo: Mundo): void {
  mundo.reloj.avanzarDias(DIAS_ENTRE_BUCLES);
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
  ejecutarBucleSemanal(mundo);
  terminarElBucle(mundo);
}
