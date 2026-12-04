import type { CasosDeAutoexplicaciones } from './autoexplicaciones.ts';
import type { Entorno } from '../comun/estado.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/** Los casos de las autoexplicaciones de la persona (AYUD-6), aún sin implementar. */
export const crearCasosDeAutoexplicaciones: (entorno: Entorno) => CasosDeAutoexplicaciones = () => ({
  escribirAutoexplicacion: sinImplementar,
});
