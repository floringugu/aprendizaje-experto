import type { EvaluacionFase, EvaluacionObjetivo, ObjetivoConsultado } from '../../../src/aplicacion/mast/dominio.ts';

/** Lo que recuerdan los pasos de MAST entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioMaestria {
  /** Lo último que vio la persona al consultar un objetivo. */
  consultado: ObjetivoConsultado | undefined;
  evaluacionObjetivo: EvaluacionObjetivo | undefined;
  evaluacionFase: EvaluacionFase | undefined;
}
