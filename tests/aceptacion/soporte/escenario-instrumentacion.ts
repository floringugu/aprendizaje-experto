/** Lo que recuerdan los pasos de INST entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioInstrumentacion {
  /** El último CSV que exportó la persona. */
  csv: string | undefined;
  /** Los ficheros que la persona puede descargar en la pantalla de exportación (INST-2.3). */
  exportaciones: readonly string[] | undefined;
}
