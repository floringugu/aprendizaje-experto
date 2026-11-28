import { exportarCsv } from './csv.ts';
import type { Entorno } from './estado.ts';
import type { CasosDeExportacion } from './exportacion.ts';
import { sinImplementar } from './sin-implementar.ts';

/** Los casos de la exportación (INST): el CSV ya está; la lista de descargas, aún no. */
export function crearCasosDeExportacion(entorno: Entorno): CasosDeExportacion {
  return {
    exportarCsv: (peticion) => exportarCsv(entorno, peticion),
    listarExportaciones: sinImplementar,
  };
}
