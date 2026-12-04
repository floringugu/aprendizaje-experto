import type { Entorno } from '../comun/estado.ts';
import { evaluarNivelExperto } from './nivel-experto.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';
import type { CasosDeTareas } from './tareas.ts';

/** Los casos de las tareas representativas (TARE): ya está el nivel experto; las tareas, aún no. */
export function crearCasosDeTareas(entorno: Entorno): CasosDeTareas {
  return {
    pedirTarea: sinImplementar,
    consultarTareas: sinImplementar,
    registrarEvaluacionExterna: sinImplementar,
    consultarEvaluacionTarea: sinImplementar,
    evaluarNivelExperto: (peticion) => evaluarNivelExperto(entorno, peticion),
  };
}
