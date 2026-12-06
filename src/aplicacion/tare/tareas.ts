import type { CriterioRubrica } from '../comun/contenido.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import type { CasosDeExamenFinal } from './examen-final.ts';

export interface TareaPresentada {
  readonly tarea: string;
  readonly enunciado: string;
  readonly rubrica: readonly CriterioRubrica[];
  /** Siempre falso: la persona no puntúa su propio trabajo (TARE-1.2). */
  readonly pideAutoevaluacion: boolean;
}

export interface TareaListada {
  readonly tarea: string;
  readonly practicada: boolean;
}

/** Avisos que acompañan al nivel; son códigos, el texto sale del catálogo de textos. */
export type CodigoAviso =
  | 'nivel_experto_lo_dan_examenes_finales'
  | 'definicion_es_convencion_no_estandar'
  | 'no_da_titulos';

export interface NivelExperto {
  readonly cumpleDefinicionOperativa: boolean;
  readonly avisos: readonly CodigoAviso[];
  /** AAAA-MM-DD: desde cuándo un examen final aprobado da el nivel; `undefined` si no hay un aprobado que lo fije (TARE-3.7). */
  readonly otroAprobadoDesde: string | undefined;
}

export interface CasosDeTareas extends CasosDeExamenFinal {
  /** Presenta la siguiente tarea no practicada y la marca como practicada (TARE-1.1). */
  pedirTarea(peticion: PeticionDominio): Resultado<TareaPresentada>;
  consultarTareas(peticion: PeticionDominio): Resultado<readonly TareaListada[]>;
  /** También responde a «consultar su nivel»: el nivel lo dan los exámenes finales aprobados (TARE-3). */
  evaluarNivelExperto(peticion: PeticionDominio): Resultado<NivelExperto>;
}
