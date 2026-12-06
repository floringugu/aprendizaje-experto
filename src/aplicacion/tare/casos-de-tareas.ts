import type { Entorno } from '../comun/estado.ts';
import { evaluarNivelExperto } from './nivel-experto.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';
import type { CasosDeTareas } from './tareas.ts';

/** Los casos de las tareas representativas (TARE): ya está el nivel experto; las tareas y el examen final, aún no. */
export function crearCasosDeTareas(entorno: Entorno): CasosDeTareas {
  return {
    pedirTarea: sinImplementar,
    consultarTareas: sinImplementar,
    consultarOfertaExamenFinal: sinImplementar,
    empezarExamenFinal: sinImplementar,
    consultarExamenFinal: sinImplementar,
    responderPreguntaDelExamen: sinImplementar,
    entregarExamenFinal: sinImplementar,
    consultarResultadoExamenFinal: sinImplementar,
    consultarCorreccionDePregunta: sinImplementar,
    registrarExamenEntregado: sinImplementar,
    evaluarNivelExperto: (peticion) => evaluarNivelExperto(entorno, peticion),
  };
}
