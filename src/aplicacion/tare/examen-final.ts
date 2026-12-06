import type { CriterioRubrica } from '../comun/contenido.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';

// El «Examen final» (TARE-2 a TARE-5): lo escribe la IA al dominar todos los objetivos, la aplicación
// comprueba lo que se puede comprobar sin leerlo, y lo corrige: las cerradas solas, las abiertas la IA.
// Aquí solo están los tipos y las firmas; los cuerpos son de `tare-examen` y `tare-examen-correccion`.

// --- Lo que devuelve la IA (JSON sin validar; la aplicación lo comprueba) ---------------------------

/** Un examen de modelo que el examen cita: uno del material (`documento`) o uno de internet (`universidad`). */
export interface ModeloCitado {
  readonly documento?: string;
  readonly universidad?: string;
  readonly direccion?: string;
  readonly preguntas_cerradas: number;
  readonly preguntas_abiertas: number;
  readonly minutos?: number;
}

export interface PreguntaCerradaDeLaIa {
  readonly tipo: 'cerrada';
  readonly id: string;
  readonly objetivo: string;
  readonly enunciado: string;
  readonly opciones: readonly string[];
  readonly correcta: string;
}

export interface PreguntaAbiertaDeLaIa {
  readonly tipo: 'abierta';
  readonly id: string;
  readonly objetivo: string;
  readonly enunciado: string;
  readonly rubrica: readonly (CriterioRubrica & { readonly nivel_que_basta?: number })[];
  readonly respuesta_de_referencia?: string;
  readonly ejemplos_por_nivel: readonly { readonly nivel: number; readonly ejemplo: string }[];
}

/** El formato que la IA da al escribir el examen. */
export interface ExamenDeLaIa {
  readonly modelos: readonly ModeloCitado[];
  readonly duracion?: { readonly minutos: number; readonly propuesta_por_la_ia: boolean };
  readonly preguntas: readonly (PreguntaCerradaDeLaIa | PreguntaAbiertaDeLaIa)[];
}

// --- Lo que ve la persona --------------------------------------------------------------------------

/** Por qué la aplicación no presenta un examen de la IA (TARE-2.5, TARE-2.7, TARE-3.3). */
export type CodigoDeFalta =
  | 'sin_modelos'
  | 'sin_pregunta_de_objetivo'
  | 'abiertas_fuera_de_proporcion'
  | 'sin_modelo_citado'
  | 'sin_duracion'
  | 'abierta_sin_respuesta_de_referencia'
  | 'abierta_sin_ejemplo_de_nivel'
  | 'criterio_sin_nivel_que_basta'
  | 'repite_enunciado_del_contenido'
  | 'repite_enunciado_de_examen_anterior';

export interface OfertaDeExamenFinal {
  readonly ofrecido: boolean;
  /** Si no se ofrece: el examen aparece al dominar todos los objetivos (TARE-2.1). */
  readonly avisos: readonly 'el_examen_aparece_al_dominar_todos_los_objetivos'[];
}

interface PreguntaPresentada {
  readonly id: string;
  readonly objetivo: string;
  readonly tipo: 'cerrada' | 'abierta';
  readonly enunciado: string;
  /** Solo las cerradas. */
  readonly opciones: readonly string[];
}

/** Lo que la persona ve al empezar: sin la respuesta correcta ni la rúbrica oculta. */
export interface ExamenPresentado {
  readonly preguntas: readonly PreguntaPresentada[];
  readonly modelos: readonly {
    readonly documento?: string;
    readonly universidad?: string;
    readonly direccion?: string;
  }[];
  readonly duracion: {
    readonly minutos: number;
    /** De dónde sale: de los modelos (`documento` dice de cuál) o propuesta por la IA para `preguntas` preguntas. */
    readonly origen: 'modelo' | 'ia';
    readonly documento?: string;
    readonly preguntas?: number;
  };
  /** Instante en que la persona empezó, ISO 8601: desde ahí cuenta el tiempo (TARE-2.10). */
  readonly empezadoEn: string;
}

export type ResultadoDeEmpezar =
  | { readonly presentado: true; readonly examen: ExamenPresentado }
  | {
      readonly presentado: false;
      readonly faltas: readonly {
        readonly codigo: CodigoDeFalta;
        readonly objetivo?: string;
        readonly pregunta?: string;
      }[];
      /** Sin modelos se ofrece subir un examen al material (TARE-2.5); si no, pedir otro a la IA (TARE-2.7). */
      readonly ofrece: 'pedirlo_otra_vez' | 'subir_examen_al_material';
    };

/** El examen en curso, o ya entregado: por tiempo agotado se entrega solo, y se ve al reabrir (TARE-2.10). */
export type EstadoDelExamen =
  | { readonly entregado: false; readonly examen: ExamenPresentado }
  | { readonly entregado: true; readonly respuestas: number; readonly sinResponder: number };

export type ResultadoDePregunta = 'acertada' | 'fallada' | 'dudosa';

export interface ResultadoDelExamen {
  readonly aprobado: boolean;
  /** `cuentan` son las preguntas que no son nota dudosa; sin ninguna, el examen no se aprueba (TARE-4.4). */
  readonly acierto: { readonly acertadas: number; readonly cuentan: number };
  readonly preguntas: readonly {
    readonly id: string;
    readonly objetivo: string;
    readonly tipo: 'cerrada' | 'abierta';
    readonly resultado: ResultadoDePregunta;
  }[];
  /** Los objetivos por debajo de `acierto_examen_final` sin las dudosas: dejan de estar dominados (TARE-5). */
  readonly objetivosFallados: readonly string[];
}

export interface CorreccionDePregunta {
  readonly pregunta: string;
  readonly criterios: readonly {
    readonly criterio: string;
    /** La mediana de las correcciones de la IA. */
    readonly nivel: number;
    readonly descriptorNivel: string;
    readonly descriptorNivelMaximo: string;
    readonly justificacion: string;
    /** Las notas de cada pasada, en orden. */
    readonly notas: readonly number[];
  }[];
  readonly resultado: ResultadoDePregunta;
  readonly avisos: readonly 'la_nota_de_la_ia_puede_tener_errores'[];
  readonly notaDudosa: boolean;
}

/**
 * Un examen ya corregido que las pruebas siembran (ver `registrarExamenEntregado`). Su fecha es la del reloj
 * en ese momento: las pruebas lo ponen antes, y los intentos de después son «posteriores al examen» (TARE-5).
 */
export interface PeticionDeExamenEntregado {
  readonly dominio: string;
  readonly preguntas: readonly {
    readonly id: string;
    readonly objetivo: string;
    readonly enunciado: string;
    readonly resultado: ResultadoDePregunta;
  }[];
}

export interface CasosDeExamenFinal {
  /** Si el dominio ofrece el «Examen final»: solo con todos los objetivos dominados (TARE-2.1, TARE-2.2, TARE-5.1). */
  consultarOfertaExamenFinal(peticion: PeticionDominio): Resultado<OfertaDeExamenFinal>;
  /**
   * Pide el examen a la IA (con los modelos del material o de internet), lo comprueba y lo presenta, o dice
   * qué le falta (TARE-2.3 a TARE-2.9, TARE-3.3). El tiempo cuenta desde ahora.
   */
  empezarExamenFinal(peticion: PeticionDominio): Promise<Resultado<ResultadoDeEmpezar>>;
  /** El examen en curso; si se acabó el tiempo, ya está entregado con lo que había (TARE-2.10). */
  consultarExamenFinal(peticion: PeticionDominio): Resultado<EstadoDelExamen>;
  responderPreguntaDelExamen(peticion: {
    readonly dominio: string;
    readonly pregunta: string;
    readonly respuesta: string;
  }): Resultado<null>;
  /** Entrega el examen: corrige las cerradas solas y las abiertas con la IA, tres veces cada una (TARE-4). */
  entregarExamenFinal(peticion: PeticionDominio): Promise<Resultado<ResultadoDelExamen>>;
  /** El resultado del último examen entregado; se rechaza si la persona aún no ha entregado ninguno. */
  consultarResultadoExamenFinal(peticion: PeticionDominio): Resultado<ResultadoDelExamen>;
  consultarCorreccionDePregunta(peticion: {
    readonly dominio: string;
    readonly pregunta: string;
  }): Resultado<CorreccionDePregunta>;
  /**
   * Solo la llaman las pruebas: deja un examen ya corregido, sin pasar por la IA, entregado ahora. Aplica las
   * mismas consecuencias que entregarlo (TARE-5: los objetivos fallados dejan de estar dominados).
   */
  registrarExamenEntregado(peticion: PeticionDeExamenEntregado): Resultado<ResultadoDelExamen>;
}
