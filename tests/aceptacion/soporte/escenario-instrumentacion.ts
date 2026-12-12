import type { ContextoRespuesta } from '../../../src/aplicacion/comun/sesiones.ts';
import type { ModeloDePantalla } from '../../../src/aplicacion/pant/pantallas.ts';

/** Lo que recuerdan los pasos de INST entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioInstrumentacion {
  /** El último CSV que exportó la persona. */
  csv: string | undefined;
  /** Los textos de los dos CSV que exportó la persona de una vez (INST-1.15). */
  csvs: readonly string[] = [];
  /** Los ficheros que la persona puede descargar en la pantalla de exportación (INST-2.3). */
  exportaciones: readonly string[] | undefined;
  /** Lo que la web del PC ofrece para descargar (INST-2.4). */
  descargasDeLaWeb: readonly string[] | undefined;
  /** Los modelos de las pantallas de la web que abrió la persona (INST-2.4). */
  pantallasDeLaWeb: readonly ModeloDePantalla[] | undefined;
  /** El contexto con el que se le presentó el ítem que responde (INST-1.2, INST-1.7). */
  contexto: ContextoRespuesta = 'practica';
  /** El texto de la autoexplicación que escribió la persona, tal cual (INST-1.6). */
  autoexplicacion: string | undefined;
}
