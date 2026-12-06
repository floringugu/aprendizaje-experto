import type { Entorno, Situacion } from '../comun/estado.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import type { ResultadoBucle } from './bucle.ts';
import type { BucleEnCurso } from './estado-bucle.ts';

// Lo que hace un bucle semanal al empezar y lo que presenta (BUCL-2, BUCL-3). Decisiones en «## Diseño» de
// docs/tickets/bucl.md.

/**
 * Empieza un bucle en `situacion` y lo devuelve ya guardado, en el paso 1:
 * - Su semana son los intentos desde el bucle anterior (`ultimo.hasta`) o, si no hay ninguno, desde el
 *   siguiente al último intento de contexto `diagnostico`; acaba en el último intento registrado.
 * - Paso 3: para cada objetivo del contenido llama una vez a `ajustarPasosRetirados` (con
 *   `umbral_retirada_ayuda` y `pasos_retirados_por_ajuste`; `pasosTotales` es el mayor número de pasos de sus
 *   ejemplos resueltos, 0 si no tiene) con todas las respuestas de la semana a sus ítems: origen `exploracion` o
 *   `prepregunta` según el contexto; `problema` si el contexto es un intento del ítem y el ítem es un problema;
 *   las demás (hechos, reintentos) no entran. Los objetivos cuyos pasos cambian se guardan con una sola llamada a
 *   `estado.ayuda.fijar` (ninguna llamada si no cambia ninguno) y salen en `ajustes` con el antes y el después.
 * - `inicio` es la hora del reloj.
 */
export function empezarBucle(entorno: Entorno, situacion: Situacion): BucleEnCurso {
  throw new Error('sin implementar');
}

/**
 * `ejecutarBucle`: empieza un bucle si no hay uno en curso y presenta el que hay. Antes de presentarlo
 * recalcula los repasos (paso 4): si `planificador_algoritmo.principal` es `fsrs`, cada repaso con tarjeta de FSRS se
 * recalcula con `PlanificadorFsrs.recalcular` y `retencion_objetivo_fsrs` en `ahora`, y se guarda con
 * `estado.repasos.programar` conservando lo demás; con otro algoritmo no se recalcula nada. El resultado:
 * - `pasos` en orden y `pasoActual` el del bucle en curso;
 * - paso 1: `aciertoSinAyudaPorObjetivo` de los intentos de la semana cuyo contexto es un intento del ítem
 *   (`QUE_HACE_CADA_CONTEXTO[...].intentoDelItem`), y `pideAutoevaluacion: false`;
 * - paso 2: `hayRespuestas` si algún intento de la semana tiene confianza, y `siluetas`, `tarjetas` y `textos`
 *   vacíos, sin `confianzaMedia`, `acierto`, `diferencia` ni `recuento` (los conecta `bucl-cierre`);
 * - paso 3: los `ajustes` guardados con el bucle, sin repetirlos;
 * - paso 4: `ventanaDias` es `periodicidad_bucle_dias` y `cantidad` los repasos de `consultarRepasos` con fecha
 *   hasta `ahora + ventanaDias`, esta incluida;
 * - paso 5: `pideIntencion: true`, `formatoIntencion: 'si X, entonces Y'`, `recordatorioSueno: true`,
 *   `intencionAnterior` (la de `estado.bucle.intencion`, solo si la hay) y `puedeConfirmarAnterior` si la hay.
 */
export function ejecutarBucle(entorno: Entorno, peticion: PeticionDominio): Resultado<ResultadoBucle> {
  throw new Error('sin implementar');
}
