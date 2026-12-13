import type { Entorno } from '../comun/estado.ts';
import type { CasosDelMovil } from './movil.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/** Los casos de la app del móvil: sincronizar, la cola de la IA y los avisos (MOVI-2 a MOVI-8), aún sin implementar. */
export const crearCasosDelMovil: (entorno: Entorno) => CasosDelMovil = () => ({
  sincronizar: sinImplementar,
  consultarSincronizacion: sinImplementar,
  alAbrirLaApp: sinImplementar,
  alVolverLaConexion: sinImplementar,
  recogerResultados: sinImplementar,
  consultarMaterialDelMovil: sinImplementar,
  avisoJuntoA: sinImplementar,
  encenderAvisos: sinImplementar,
  apagarAvisos: sinImplementar,
  consultarAjustesDeAvisos: sinImplementar,
  recalcularAvisos: sinImplementar,
});
