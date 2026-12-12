import type { Resultado } from '../comun/resultado.ts';

export interface CasosDeExportacion {
  /** Texto del CSV con todos los dominios y las filas en orden cronológico (INST-2.2). */
  exportarCsv(peticion: { readonly fichero: string }): Resultado<string>;
  /** Nombres de los ficheros que se pueden descargar (INST-2.3). */
  listarExportaciones(): Resultado<readonly string[]>;
  /**
   * Los ficheros que la web del PC ofrece para descargar en sus pantallas, Hoy, Progreso y Ajustes (INST-2.4): ninguno, porque
   * los CSV se exportan solo desde la app del móvil (INST-2.3).
   */
  ofrecerDescargasEnLaWeb(): Resultado<readonly string[]>;
}
