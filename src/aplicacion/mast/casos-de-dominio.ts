import { consultarObjetivo, evaluarFase, evaluarObjetivo } from './criterio-dominio.ts';
import { abrirDominio, terminarDiagnostico } from '../diag/diagnostico.ts';
import type { CasosDeDominio } from './dominio.ts';
import type { Entorno } from '../comun/estado.ts';
import { consultarProgreso } from './progreso.ts';
import { consultarRangoDeDominio, consultarRangoDeObjetivo } from './rangos.ts';

/** Los casos de un dominio: el diagnóstico (DIAG), el progreso y el criterio de dominio (MAST). */
export function crearCasosDeDominio(entorno: Entorno): CasosDeDominio {
  return {
    abrirDominio: (peticion) => abrirDominio(entorno, peticion),
    terminarDiagnostico: (peticion) => terminarDiagnostico(entorno, peticion),
    consultarProgreso: (peticion) => consultarProgreso(entorno, peticion),
    consultarObjetivo: (peticion) => consultarObjetivo(entorno, peticion),
    evaluarObjetivo: (peticion) => evaluarObjetivo(entorno, peticion),
    evaluarFase: (peticion) => evaluarFase(entorno, peticion),
    consultarRangoDeObjetivo: (peticion) => consultarRangoDeObjetivo(entorno, peticion),
    consultarRangoDeDominio: (peticion) => consultarRangoDeDominio(entorno, peticion),
  };
}
