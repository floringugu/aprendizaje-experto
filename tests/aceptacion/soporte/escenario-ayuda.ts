import type { EjemploPresentado, Feedback, RespuestaRecogida } from '../../../src/aplicacion/comun/sesiones.ts';
import type { Resultado } from '../../../src/aplicacion/comun/resultado.ts';

/** El objetivo que se aprueba con MATE cuando la persona ya está en su fase (el Antecedentes de AYUD-5, 6 y 8). */
export interface ObjetivoNuevo {
  readonly id: string;
  readonly instruccion: string;
  readonly ejemplo: string;
}

/** Lo que recuerdan los pasos de AYUD entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioAyuda {
  /** Último ejemplo resuelto que estudió la persona (AYUD-3). */
  ejemplo: EjemploPresentado | undefined;
  /**
   * El objetivo que se aprobó con su instrucción y su ejemplo, sin entrar aún en el contenido: lo hace
   * `incorporarObjetivoNuevo` cuando algún paso lo toca, ya con la persona en su fase.
   */
  objetivoNuevo: ObjetivoNuevo | undefined;
  /** Lo que recogió la aplicación al responder el último ítem previo a la instrucción (AYUD-5.8, AYUD-8.13). */
  recogida: RespuestaRecogida | undefined;
  /** El feedback que vio la persona tras declarar su confianza en ese ítem. */
  feedbackFinal: Feedback | undefined;
  /** El ítem al que se refieren `recogida` y `feedbackFinal`. */
  itemRespondido: string | undefined;
  /** Lo que devolvió la aplicación a la última autoexplicación (AYUD-6). */
  autoexplicacion: Resultado<null> | undefined;
  /** El texto de esa autoexplicación. */
  textoAutoexplicado: string | undefined;
  /** Filas de respuestas.csv justo antes de enviar la autoexplicación. */
  respuestasAntes = 0;
}
