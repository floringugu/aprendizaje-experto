import type { CasosDeEmparejamiento } from './emparejamiento.ts';
import type { Entorno } from '../comun/estado.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/** Los casos del emparejamiento de dispositivos con el servidor (PANT), aún sin implementar. */
export const crearCasosDeEmparejamiento: (entorno: Entorno) => CasosDeEmparejamiento = () => ({
  abrirEmparejamiento: sinImplementar,
  emparejar: sinImplementar,
});
