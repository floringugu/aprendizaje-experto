import type { Entorno } from '../comun/estado.ts';
import { evaluarNivelExperto } from './nivel-experto.ts';
import { empezarExamenFinal } from './escribir-examen.ts';
import { consultarCorreccionDeTarea, entregarTrabajoDeTarea } from './corregir-tarea.ts';
import { crearCasosDeExamenFinal } from './examen-final.ts';
import { consultarTarea, consultarTareas, pedirTarea } from './practica.ts';
import type { CasosDeTareas } from './tareas.ts';

/**
 * Los casos de las tareas representativas (TARE): el nivel experto, el examen final con su corrección y las tareas (pedirlas, listarlas y corregir su trabajo).
 */
export function crearCasosDeTareas(entorno: Entorno): CasosDeTareas {
  return {
    pedirTarea: (peticion) => pedirTarea(entorno, peticion),
    consultarTareas: (peticion) => consultarTareas(entorno, peticion),
    consultarTarea: (peticion) => consultarTarea(entorno, peticion),
    entregarTrabajoDeTarea: (peticion) => entregarTrabajoDeTarea(entorno, peticion),
    consultarCorreccionDeTarea: (peticion) => consultarCorreccionDeTarea(entorno, peticion),
    ...crearCasosDeExamenFinal(entorno),
    empezarExamenFinal: (peticion) => empezarExamenFinal(entorno, peticion),
    evaluarNivelExperto: (peticion) => evaluarNivelExperto(entorno, peticion),
  };
}
