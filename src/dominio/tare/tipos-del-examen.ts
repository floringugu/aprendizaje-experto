// Los tipos del «Examen final» (TARE-2): lo que lee `leerExamen` y lo que guarda y corrige la aplicación. Se
// reexportan desde `examen-final.ts`, que es por donde los importa el resto del código.

/** Por qué la aplicación no presenta un examen de la IA (TARE-2.5, TARE-2.7, TARE-3.3). */
export type CodigoDeFalta =
  | 'sin_modelos'
  | 'formato_no_valido'
  | 'sin_pregunta_de_objetivo'
  | 'abiertas_fuera_de_proporcion'
  | 'sin_modelo_citado'
  | 'sin_duracion'
  | 'abierta_sin_respuesta_de_referencia'
  | 'abierta_sin_ejemplo_de_nivel'
  | 'criterio_sin_nivel_que_basta'
  | 'repite_enunciado_del_contenido'
  | 'repite_enunciado_de_examen_anterior';

export interface Falta {
  readonly codigo: CodigoDeFalta;
  /** Solo `sin_pregunta_de_objetivo`: el objetivo sin pregunta. */
  readonly objetivo?: string;
  /** El `id` de la pregunta que falla, si la falta es de una pregunta y la pregunta tiene `id`. */
  readonly pregunta?: string;
  /** Solo `abiertas_fuera_de_proporcion`: las preguntas abiertas que tiene el examen. */
  readonly abiertas?: number;
  /** Solo `abiertas_fuera_de_proporcion`: el mínimo de abiertas que debería tener (lo esperado menos uno, sin bajar de 0). */
  readonly minimo?: number;
  /** Solo `abiertas_fuera_de_proporcion`: lo esperado más uno. */
  readonly maximo?: number;
  /** Solo `repite_enunciado_de_examen_anterior`: cuándo se entregó el examen más reciente que tuvo ese enunciado. */
  readonly examenDel?: Date;
}

export interface ModeloDelExamen {
  readonly documento?: string;
  readonly universidad?: string;
  readonly direccion?: string;
  readonly preguntas_cerradas: number;
  readonly preguntas_abiertas: number;
  readonly minutos?: number;
}

export interface CerradaDelExamen {
  readonly tipo: 'cerrada';
  readonly id: string;
  readonly objetivo: string;
  readonly enunciado: string;
  readonly opciones: readonly string[];
  readonly correcta: string;
}

export interface CriterioDelExamen {
  readonly criterio: string;
  readonly niveles: readonly { readonly nivel: number; readonly descriptor: string }[];
  readonly nivel_que_basta: number;
}

export interface AbiertaDelExamen {
  readonly tipo: 'abierta';
  readonly id: string;
  readonly objetivo: string;
  readonly enunciado: string;
  readonly rubrica: readonly CriterioDelExamen[];
  readonly respuesta_de_referencia: string;
  readonly ejemplos_por_nivel: readonly { readonly nivel: number; readonly ejemplo: string }[];
}

export type PreguntaDelExamen = CerradaDelExamen | AbiertaDelExamen;

/** Un examen de la IA que cumple el formato y todo lo de `comprobarExamen`. */
export interface ExamenComprobado {
  readonly modelos: readonly ModeloDelExamen[];
  readonly duracion: { readonly minutos: number; readonly propuesta_por_la_ia: boolean };
  readonly preguntas: readonly PreguntaDelExamen[];
}

export type Lectura =
  { readonly ok: true; readonly examen: ExamenComprobado } | { readonly ok: false; readonly faltas: readonly Falta[] };

/** Lo que ya ha visto la persona, y lo que el examen tiene que cubrir. */
export interface ContextoDelExamen {
  /** Los ids de los objetivos del dominio: cada uno necesita al menos una pregunta. */
  readonly objetivos: readonly string[];
  readonly enunciadosDelContenido: readonly string[];
  /** Los enunciados de los exámenes ya entregados, cada uno con la fecha en que se entregó su examen. */
  readonly enunciadosDeExamenes: readonly { readonly enunciado: string; readonly entregadoEn: Date }[];
}
