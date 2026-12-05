import type { Entorno } from '../comun/estado.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';
import type { CasosDeDescarga } from './descarga.ts';

/** Los casos de la descarga de lo aprobado de un dominio (MATE-9): aún sin cuerpo. */
export const crearCasosDeDescarga: (entorno: Entorno) => CasosDeDescarga = () => ({
  descargarParaLeer: sinImplementar,
  descargarParaAnki: sinImplementar,
});
