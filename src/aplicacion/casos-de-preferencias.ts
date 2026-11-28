import type { Entorno } from './estado.ts';
import type { CasosDePreferencias } from './preferencias.ts';
import { sinImplementar } from './sin-implementar.ts';

/** Los casos de las preferencias de la persona (PANT), aún sin implementar. */
export const crearCasosDePreferencias: (entorno: Entorno) => CasosDePreferencias = () => ({
  consultarPreferencias: sinImplementar,
  cambiarPreferencias: sinImplementar,
});
