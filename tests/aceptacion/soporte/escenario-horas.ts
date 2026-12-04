import type { ConsultaHoras, RegistroHoras } from '../../../src/aplicacion/hora/horas.ts';
import type { Resultado } from '../../../src/aplicacion/comun/resultado.ts';

/** Lo que recuerdan los pasos de HORA entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioHoras {
  /** Último registro de horas que se intentó guardar, aceptado o rechazado (HORA-1). */
  registro: Resultado<RegistroHoras> | undefined;
  /** Lo que ve la persona en su registro de horas (HORA-1.3, HORA-2.1). */
  consulta: ConsultaHoras | undefined;
  /** Lo que debe seguir igual tras una acción: el progreso antes de ella (HORA-3.1). */
  foto: string | undefined;
}
