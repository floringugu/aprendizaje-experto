import type { Entorno } from '../comun/estado.ts';
import { evaluarNivelExperto } from './nivel-experto.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';
import { empezarExamenFinal } from './escribir-examen.ts';
import { crearCasosDeExamenFinal } from './examen-final.ts';
import type { CasosDeTareas } from './tareas.ts';

/**
 * Los casos de las tareas representativas (TARE): el nivel experto y el examen final con su corrección; las tareas y su
 * corrección, aún no.
 */
export function crearCasosDeTareas(entorno: Entorno): CasosDeTareas {
  return {
    pedirTarea: sinImplementar,
    consultarTareas: sinImplementar,
    entregarTrabajoDeTarea: sinImplementar,
    consultarCorreccionDeTarea: sinImplementar,
    ...crearCasosDeExamenFinal(entorno),
    empezarExamenFinal: (peticion) => empezarExamenFinal(entorno, peticion),
    evaluarNivelExperto: (peticion) => evaluarNivelExperto(entorno, peticion),
  };
}
