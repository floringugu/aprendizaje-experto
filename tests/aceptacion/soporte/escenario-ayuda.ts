import type { EjemploPresentado } from '../../../src/aplicacion/sesiones.ts';

/** Lo que recuerdan los pasos de AYUD entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioAyuda {
  /** Último ejemplo resuelto que estudió la persona (AYUD-3). */
  ejemplo: EjemploPresentado | undefined;
}
