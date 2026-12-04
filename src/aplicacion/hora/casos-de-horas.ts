import type { Entorno } from '../comun/estado.ts';
import type { CasosDeHoras } from './horas.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/** Los casos del registro de horas (HORA), aún sin implementar. */
export const crearCasosDeHoras: (entorno: Entorno) => CasosDeHoras = () => ({
  registrarHoras: sinImplementar,
  consultarHoras: sinImplementar,
});
