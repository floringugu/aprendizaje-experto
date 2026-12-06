import type { CasosDeBucle } from './bucle.ts';
import type { Entorno } from '../comun/estado.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/** Los casos del bucle de autorregulación (BUCL), aún sin implementar. */
export const crearCasosDeBucle: (entorno: Entorno) => CasosDeBucle = () => ({
  abrirSesion: sinImplementar,
  avanzarPaso: sinImplementar,
  ejecutarBucle: sinImplementar,
  terminarBucle: sinImplementar,
  abrirTarjeta: sinImplementar,
});
