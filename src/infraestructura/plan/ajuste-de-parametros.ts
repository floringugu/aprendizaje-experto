import { sinImplementar } from '../../aplicacion/comun/sin-implementar.ts';
import type { OptimizadorFsrs, SorteoDeValores } from '../../aplicacion/comun/puertos.ts';

/** El sorteo de las variaciones de los parámetros (PLAN-6), al azar uniforme: aún sin implementar. */
export function crearSorteoAlAzar(): SorteoDeValores {
  return { elegir: sinImplementar };
}

/** El optimizador de los pesos de FSRS de la librería (PLAN-8): aún sin implementar. */
export function crearOptimizadorFsrs(): OptimizadorFsrs {
  return { optimizar: sinImplementar, pesosPorDefecto: sinImplementar };
}
