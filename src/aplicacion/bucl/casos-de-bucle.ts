import type { AperturaSesion, CasosDeBucle, IntencionDelPlan } from './bucle.ts';
import type { ClavePaso } from '../../dominio/bucl/pasos.ts';
import type { Entorno } from '../comun/estado.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';
import { ejecutarBucle } from './ejecucion.ts';

/**
 * `abrirSesion` (BUCL-1). La base de la cuenta es el inicio del último bucle y, si no hay ninguno, el fin del
 * diagnóstico (la fecha del primer cambio de fase de `estado.avance.cambiosFase` cuyo `anterior` es
 * `diagnostico`); sin ninguno de los dos, no toca nunca y `proximoBucle` es `ahora` más la periodicidad
 * (`periodicidad_bucle_dias`, leída en cada llamada). Si toca (`tocaElBucle`), empieza un bucle con
 * `empezarBucle` aunque haya otro sin terminar: lo sustituye. `bucles` es 1 si lo ha empezado y 0 si no;
 * `proximoBucle` es el del bucle recién empezado o el de la base; `bucleEnCurso` si queda alguno sin terminar.
 * No cambia nada si no toca.
 */
function abrirSesion(entorno: Entorno, peticion: PeticionDominio): Resultado<AperturaSesion> {
  throw new Error('sin implementar');
}

/**
 * `avanzarPaso`: el bucle en curso pasa al paso que sigue (`siguientePaso`) y queda guardado con
 * `estado.bucle.irAlPaso`. Rechaza, sin cambiar nada, si no hay bucle en curso («No hay un bucle semanal en
 * curso.») o si va en el último paso («El último paso se acaba con la intención de implementación.»).
 */
function avanzarPaso(entorno: Entorno, peticion: PeticionDominio): Resultado<ClavePaso> {
  throw new Error('sin implementar');
}

/**
 * `terminarBucle` (BUCL-3.1, BUCL-3.2, BUCL-3.4): termina el bucle en curso con `estado.bucle.terminar`.
 * Rechaza, sin cambiar nada y con su motivo, por este orden: no hay bucle en curso; falta la intención; la
 * intención nueva es un texto en blanco; confirma la anterior y no hay ninguna. Una intención nueva se guarda
 * sin los espacios de los extremos; confirmar la anterior la deja como estaba. No toca otra parte del estado.
 */
function terminarBucle(
  entorno: Entorno,
  peticion: { readonly dominio: string; readonly intencion?: IntencionDelPlan },
): Resultado<null> {
  throw new Error('sin implementar');
}

/** Los casos del bucle de autorregulación (BUCL). `abrirTarjeta` lo conecta `bucl-cierre`. */
export const crearCasosDeBucle: (entorno: Entorno) => CasosDeBucle = (entorno) => ({
  abrirSesion: (peticion) => abrirSesion(entorno, peticion),
  ejecutarBucle: (peticion) => ejecutarBucle(entorno, peticion),
  avanzarPaso: (peticion) => avanzarPaso(entorno, peticion),
  terminarBucle: (peticion) => terminarBucle(entorno, peticion),
  abrirTarjeta: sinImplementar,
});
