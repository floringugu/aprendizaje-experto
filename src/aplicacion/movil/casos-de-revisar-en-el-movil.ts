import type { Entorno } from '../comun/estado.ts';
import type { CasosDeRevisarEnElMovil } from './revisar.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/** Los casos de revisar en el móvil lo que volvió redactado (MOVI-10), aún sin implementar. */
export const crearCasosDeRevisarEnElMovil: (entorno: Entorno) => CasosDeRevisarEnElMovil = () => ({
  abrirRevisionEnElMovil: sinImplementar,
  verFuenteEnElMovil: sinImplementar,
  decidirEnElMovil: sinImplementar,
});
