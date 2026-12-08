import type { CriterioRubrica, Fuente } from '../comun/contenido.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import type { CasosDeExamenFinal } from './examen-final.ts';

export interface TareaPresentada {
  readonly tarea: string;
  readonly enunciado: string;
  readonly rubrica: readonly CriterioRubrica[];
  /** El texto profesional del que parte la tarea, si parte de uno: su `fuente` del contenido (TARE-1.5). */
  readonly fuente?: Fuente;
  /** Siempre falso: la persona no puntúa su propio trabajo (TARE-1.2). */
  readonly pideAutoevaluacion: boolean;
}

export interface TareaListada {
  readonly tarea: string;
  readonly practicada: boolean;
}

/** Lo que la persona entrega de una tarea que ya se le presentó: su trabajo, escrito (TARE-1.2). */
interface PeticionDeTrabajo {
  readonly dominio: string;
  readonly tarea: string;
  readonly trabajo: string;
}

/** Un criterio de la rúbrica de la tarea, tal como lo ve la persona tras la corrección de la IA (TARE-1.7 a TARE-1.9). */
interface CriterioDeTareaCorregido {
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
  readonly avisos: readonly 'la_nota_de_la_ia_puede_tener_errores'[];
}

/** Avisos que acompañan al nivel; son códigos, el texto sale del catálogo de textos. */
export type CodigoAviso =
  'nivel_experto_lo_dan_examenes_finales' | 'definicion_es_convencion_no_estandar' | 'no_da_titulos';

/** Un examen final aprobado, tal como lo lista el nivel experto. */
export interface ExamenAprobado {
  /** El día de su entrega, AAAA-MM-DD (UTC, como `otroAprobadoDesde`). */
  readonly fecha: string;
  readonly acierto: { readonly acertadas: number; readonly cuentan: number };
  /** El acierto por cien, entero de 0 a 100. */
  readonly porcentaje: number;
}

/** Las cifras de la regla del nivel experto que citan sus textos, de `config/parametros/`. */
export interface ReglaDelNivel {
  readonly examenesRequeridos: number;
  /** `acierto_examen_final` en porcentaje entero, de 0 a 100. */
  readonly aciertoParaAprobar: number;
  readonly separacionMinimaMeses: number;
}

export interface NivelExperto {
  readonly cumpleDefinicionOperativa: boolean;
  /** Todos los exámenes finales aprobados, del más antiguo al más reciente, aunque no cuenten para la separación. */
  readonly examenesAprobados: readonly ExamenAprobado[];
  readonly regla: ReglaDelNivel;
  readonly avisos: readonly CodigoAviso[];
  /** AAAA-MM-DD: desde cuándo un examen final aprobado da el nivel; `undefined` si no hay un aprobado que lo fije (TARE-3.7). */
  readonly otroAprobadoDesde: string | undefined;
}

export interface CasosDeTareas extends CasosDeExamenFinal {
  /** Presenta la siguiente tarea no practicada y la marca como practicada (TARE-1.1). */
  pedirTarea(peticion: PeticionDominio): Resultado<TareaPresentada>;
  consultarTareas(peticion: PeticionDominio): Resultado<readonly TareaListada[]>;
  /**
   * La persona entrega su trabajo de una tarea que ya se le presentó (si no, se rechaza) y la IA lo corrige con el mismo
   * método que las preguntas abiertas del examen (`corregirRespuesta` de `IaDeExamenes`, `correcciones_por_pregunta_abierta`
   * veces, mediana por criterio, nota dudosa con `diferencia_maxima_nota_dudosa`). La corrección sustituye a la anterior de
   * esa tarea. No toca el dominio, la ayuda ni la fase, ni escribe en `respuestas.csv` (TARE-1.2, TARE-1.7 a TARE-1.10).
   */
  entregarTrabajoDeTarea(peticion: PeticionDeTrabajo): Promise<Resultado<CorreccionDeTarea>>;
  /** La última corrección de la tarea; se rechaza si la persona aún no ha entregado su trabajo (TARE-1.9). */
  consultarCorreccionDeTarea(peticion: {
    readonly dominio: string;
    readonly tarea: string;
  }): Resultado<CorreccionDeTarea>;
  /** También responde a «consultar su nivel»: el nivel lo dan los exámenes finales aprobados (TARE-3). */
  evaluarNivelExperto(peticion: PeticionDominio): Resultado<NivelExperto>;
}
