import type { Entorno } from '../comun/estado.ts';
import type { CasosDeRedactarEnElMovil } from './redactar.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/** Los casos de redactar material desde el móvil (MOVI-9), aún sin implementar. */
export const crearCasosDeRedactarEnElMovil: (entorno: Entorno) => CasosDeRedactarEnElMovil = () => ({
  guardarPdfEnElMovil: sinImplementar,
  consultarPdfsDelMovil: sinImplementar,
  pedirBorradorEnElMovil: sinImplementar,
  consultarBorradorDelMovil: sinImplementar,
});
