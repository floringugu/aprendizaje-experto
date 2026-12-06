import type { Entorno } from '../comun/estado.ts';
import { descargarParaAnki, descargarParaLeer } from './descarga-de-contenido.ts';
import type { CasosDeDescarga } from './descarga.ts';

/** Los casos de la descarga de lo aprobado de un dominio (MATE-9): la lógica está en `descarga-de-contenido.ts`. */
export const crearCasosDeDescarga: (entorno: Entorno) => CasosDeDescarga = (entorno) => ({
  descargarParaLeer: (peticion) => descargarParaLeer(entorno, peticion),
  descargarParaAnki: (peticion) => descargarParaAnki(entorno, peticion),
});
