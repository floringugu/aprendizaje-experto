import type { Entorno } from '../comun/estado.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';
import type { CasosDeParametros } from './parametros-adaptativos.ts';

/** Los casos de los parámetros que se ajustan a la persona (PLAN-5 a PLAN-9): aún sin implementar. */
export const crearCasosDeParametros: (entorno: Entorno) => CasosDeParametros = () => ({
  consultarParametros: sinImplementar,
  consultarAsignaciones: sinImplementar,
  consultarAjustesDeParametros: sinImplementar,
});
