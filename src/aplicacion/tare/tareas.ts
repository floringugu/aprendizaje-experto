import type { CriterioRubrica, Fuente } from '../comun/contenido.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import type { CorreccionDeTarea } from './correccion-de-tarea.ts';
import type { CasosDeExamenFinal } from './examen-final.ts';

export type { CorreccionDeTarea, CriterioDeTareaCorregido } from './correccion-de-tarea.ts';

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
export interface PeticionDeTrabajo {
  readonly dominio: string;
  readonly tarea: string;
  readonly trabajo: string;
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
   * Una tarea ya practicada, tal como la presenta `pedirTarea` (enunciado, rúbrica y `fuente` si la tiene), para volver a
   * abrirla y entregar su trabajo (decisión 4 de `tare-practica-pantallas`). Solo lee: no marca nada ni exige fase. Rechaza con
   * `CAUSA_TAREA_DESCONOCIDA` si la tarea no existe en el contenido aprobado y con `CAUSA_TAREA_NO_PRACTICADA` si la persona
   * aún no la ha practicado (`corregir-tarea.ts`).
   */
  consultarTarea(peticion: { readonly dominio: string; readonly tarea: string }): Resultado<TareaPresentada>;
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
