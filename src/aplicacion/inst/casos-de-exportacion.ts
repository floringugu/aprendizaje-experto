import { exportarCsv } from './csv.ts';
import type { Entorno } from '../comun/estado.ts';
import type { CasosDeExportacion } from './exportacion.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/** Los casos de la exportación (INST). */
export function crearCasosDeExportacion(entorno: Entorno): CasosDeExportacion {
  return {
    exportarCsv: (peticion) => exportarCsv(entorno, peticion),
    listarExportaciones: sinImplementar,
    ofrecerDescargasEnLaWeb: sinImplementar,
  };
}
