import type {
  CodigoDeFalta,
  CorreccionDePregunta,
  EstadoDelExamen,
  ExamenDeLaIa,
  OfertaDeExamenFinal,
  PreguntaAbiertaDeLaIa,
  PreguntaCerradaDeLaIa,
  ResultadoDeEmpezar,
  ResultadoDelExamen,
} from '../../../src/aplicacion/tare/examen-final.ts';
import type { NivelExperto, TareaPresentada } from '../../../src/aplicacion/tare/tareas.ts';

/** El examen de modelo que el escenario puso en el material (TARE-2.3): sus cifras las cita el examen. */
export interface ModeloDelMaterial {
  readonly documento: string;
  readonly cerradas: number;
  readonly abiertas: number;
  readonly minutos: number | undefined;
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
  correccion: CorreccionDePregunta | undefined;
  /** Id de la pregunta cuya corrección configuró el último «Cuando» (TARE-4.2, TARE-4.3). */
  preguntaEnCurso = '';
  /** Ids de las preguntas que la persona respondió antes de cerrar la aplicación (TARE-2.10). */
  respondidas: readonly string[] = [];
  /** Lo que el examen de la IA incumplía a propósito (TARE-2.7, TARE-3.3). */
  faltaEsperada: CodigoDeFalta | undefined;
}
