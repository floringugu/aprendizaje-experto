import type { Entorno } from '../comun/estado.ts';
import { evaluarNivelExperto } from './nivel-experto.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';
import { empezarExamenFinal } from './escribir-examen.ts';
import { crearCasosDeExamenFinal } from './examen-final.ts';
import { consultarTareas, pedirTarea } from './practica.ts';
import type { CasosDeTareas } from './tareas.ts';

/**
 * Los casos de las tareas representativas (TARE): el nivel experto, el examen final con su corrección y las tareas (pedirlas y listarlas);
 * la corrección de las tareas, aún no.
 */
export function crearCasosDeTareas(entorno: Entorno): CasosDeTareas {
  return {
    pedirTarea: (peticion) => pedirTarea(entorno, peticion),
    consultarTareas: (peticion) => consultarTareas(entorno, peticion),
    entregarTrabajoDeTarea: sinImplementar,
    consultarCorreccionDeTarea: sinImplementar,
    ...crearCasosDeExamenFinal(entorno),
    empezarExamenFinal: (peticion) => empezarExamenFinal(entorno, peticion),
    evaluarNivelExperto: (peticion) => evaluarNivelExperto(entorno, peticion),
  };
}
