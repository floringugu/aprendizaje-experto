import type { Entorno } from '../comun/estado.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';
import type { CasosDeLaWeb } from './la-web.ts';

/** Los casos de lo que llega al servidor y no es una pantalla (PANT-1.3, PANT-1.5, PANT-2.1): aún sin implementar. */
export const crearCasosDeLaWeb: (entorno: Entorno) => CasosDeLaWeb = () => ({
  pedirPracticaEnLaWeb: sinImplementar,
  recibirRespuestaEnLaWeb: sinImplementar,
  subirCopiaDelProgreso: sinImplementar,
});
