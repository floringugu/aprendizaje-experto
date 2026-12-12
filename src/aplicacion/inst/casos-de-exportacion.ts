import { exportarCsv } from './csv.ts';
import type { Entorno } from '../comun/estado.ts';
import type { CasosDeExportacion } from './exportacion.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/** Los casos de la exportación (INST): el CSV ya está; la lista de descargas de la app y lo que ofrece la web, aún no. */
export function crearCasosDeExportacion(entorno: Entorno): CasosDeExportacion {
  return {
    exportarCsv: (peticion) => exportarCsv(entorno, peticion),
    listarExportaciones: sinImplementar,
    ofrecerDescargasEnLaWeb: sinImplementar,
  };
}
