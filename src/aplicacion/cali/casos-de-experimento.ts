import type { Entorno } from '../comun/estado.ts';
import type { CasosDeExperimento } from './experimento.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/** Los casos del experimento de releer frente a recuperar (CALI-7 a CALI-13), aún sin implementar. */
export const crearCasosDeExperimento: (entorno: Entorno) => CasosDeExperimento = () => ({
  consultarExperimento: sinImplementar,
  repartirItems: sinImplementar,
  empezarExperimento: sinImplementar,
  consultarEstudio: sinImplementar,
  verItemReleido: sinImplementar,
  pasarAlSiguiente: sinImplementar,
  cancelarExperimento: sinImplementar,
  iniciarPrueba: sinImplementar,
});
