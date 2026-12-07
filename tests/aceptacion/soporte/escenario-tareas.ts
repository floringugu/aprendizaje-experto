import type {
  CodigoDeFalta,
  EstadoDelExamen,
  ExamenDeLaIa,
  OfertaDeExamenFinal,
  PreguntaAbiertaDeLaIa,
  PreguntaCerradaDeLaIa,
  ResultadoDeEmpezar,
  ResultadoDelExamen,
} from '../../../src/aplicacion/tare/examen-final.ts';
import type { CorreccionDeTarea, NivelExperto, TareaPresentada } from '../../../src/aplicacion/tare/tareas.ts';

/** El examen de modelo que el escenario puso en el material (TARE-2.3): sus cifras las cita el examen. */
export interface ModeloDelMaterial {
  readonly documento: string;
  readonly cerradas: number;
  readonly abiertas: number;
  readonly minutos: number | undefined;
}

/**
 * Lo que los pasos compartidos de la corrección leen de una corrección: la de una pregunta del examen, la de una
 * abierta de la práctica y la de una tarea la cumplen. El nivel y los textos de un criterio «nota dudosa» no existen.
 */
export interface CorreccionVista {
  readonly criterios: readonly {
    readonly criterio: string;
    readonly nivel: number | undefined;
    readonly descriptorNivel: string | undefined;
    readonly descriptorNivelMaximo: string;
    readonly justificacion: string | undefined;
  }[];
  readonly avisos: readonly string[];
}

export type PreguntaDePartida = PreguntaCerradaDeLaIa | PreguntaAbiertaDeLaIa;

/** Lo que recuerdan los pasos de TARE entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioTareas {
  nivel: NivelExperto | undefined;
  /** Última tarea que la aplicación presentó a la persona (TARE-1). */
  tareaPresentada: TareaPresentada | undefined;

  // --- El examen final (TARE-2 a TARE-5) ---
  /** El examen de modelo del material, si el escenario lo dice. Sin él, el modelo es uno de internet. */
  modeloDelMaterial: ModeloDelMaterial | undefined;
  /** Las preguntas que los antecedentes de TARE-4 dicen que tiene el examen; la prueba lo completa hasta que sea válido. */
  preguntasDePartida: readonly PreguntaDePartida[] = [];
  /** El examen que la IA devuelve, si un «Cuando» lo estropeó; si no, el válido que arma `examenValido`. */
  examenDeLaIa: ExamenDeLaIa | undefined;
  /** «Cuando la persona empieza el “Examen final”» solo lo anota: la IA se pide al configurar sus respuestas. */
  empezarPendiente = false;
  oferta: OfertaDeExamenFinal | undefined;
  resultadoEmpezar: ResultadoDeEmpezar | undefined;
  estadoDelExamen: EstadoDelExamen | undefined;
  resultadoDelExamen: ResultadoDelExamen | undefined;
  correccion: CorreccionVista | undefined;
  /** La corrección de la última tarea que la persona consultó (TARE-1.7 a TARE-1.10). */
  correccionDeTarea: CorreccionDeTarea | undefined;
  /** El progreso y los ficheros de la persona justo antes de entregar el trabajo de una tarea (TARE-1.10). */
  fotoAntesDeEntregar: string | undefined;
  /** Id de la pregunta cuya corrección configuró el último «Cuando» (TARE-4.2, TARE-4.3). */
  preguntaEnCurso = '';
  /** Ids de las preguntas que la persona respondió antes de cerrar la aplicación (TARE-2.10). */
  respondidas: readonly string[] = [];
  /** Lo que el examen de la IA incumplía a propósito (TARE-2.7, TARE-3.3). */
  faltaEsperada: CodigoDeFalta | undefined;
}
