import type { Entorno } from './estado.ts';
import type { CasosDePantallas } from './pantallas.ts';
import { sinImplementar } from './sin-implementar.ts';

/** Los casos de las pantallas (PANT), aún sin implementar. */
export const crearCasosDePantallas: (entorno: Entorno) => CasosDePantallas = () => ({
  abrirPantalla: sinImplementar,
});
