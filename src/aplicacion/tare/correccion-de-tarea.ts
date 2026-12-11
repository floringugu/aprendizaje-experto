import type { AvisoNotaDeLaIa } from '../comun/aviso-nota-de-la-ia.ts';

// Lo que ve la persona de la corrección de la IA de una tarea (TARE-1.7 a TARE-1.10). Va aparte de `tareas.ts` para que
// `estado-tareas.ts` la guarde sin importar los casos del examen final (que cerrarían un ciclo entre capas).

/** Un criterio de la rúbrica de la tarea, tal como lo ve la persona tras la corrección de la IA (TARE-1.7 a TARE-1.9). */
export interface CriterioDeTareaCorregido {
  readonly criterio: string;
  /** La mediana de las correcciones de la IA; `undefined` si el criterio es «nota dudosa»: no se enseña ningún nivel (TARE-1.8). */
  readonly nivel: number | undefined;
  readonly notaDudosa: boolean;
  /** El descriptor del nivel `nivel`; `undefined` si el criterio es «nota dudosa». */
  readonly descriptorNivel: string | undefined;
  readonly descriptorNivelMaximo: string;
  /** La de la primera pasada cuyo nivel es la mediana; `undefined` si el criterio es «nota dudosa». */
  readonly justificacion: string | undefined;
  /** Las notas de cada pasada, en orden. */
  readonly notas: readonly number[];
}

/**
 * La corrección de la IA de un trabajo: criterio a criterio, sin nota en conjunto ni resultado de acertada o fallada, porque
 * la tarea es feedback y no cuenta para el dominio, la ayuda ni la fase (TARE-1.10). Sin criterios si la IA no pudo corregir.
 */
export interface CorreccionDeTarea {
  readonly tarea: string;
  /** En el orden de la rúbrica de la tarea. */
  readonly criterios: readonly CriterioDeTareaCorregido[];
  readonly respuestaDeReferencia: string;
  readonly avisos: readonly AvisoNotaDeLaIa[];
}
