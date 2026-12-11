import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { esFaseAvanzada } from '../../dominio/mast/fases.ts';
import { siguienteTareaPorPracticar } from '../../dominio/tare/orden-de-practica.ts';
import type { TareaContenido } from '../comun/contenido.ts';
import { enDominio, type Entorno } from '../comun/estado.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import { aceptar, rechazarPorCausa, type Resultado } from '../comun/resultado.ts';
import { tareaPracticada } from './corregir-tarea.ts';
import type { TareaListada, TareaPresentada } from './tareas.ts';

/** La `causa` del rechazo de `pedirTarea` fuera de la fase `avanzado_experto`. */
export const CAUSA_FASE_NO_AVANZADA = 'fase_no_avanzada';
/** La `causa` del rechazo de `pedirTarea` cuando la persona ya practicó todas las tareas del contenido. */
export const CAUSA_SIN_TAREAS_POR_PRACTICAR = 'sin_tareas_por_practicar';

/**
 * Presenta la siguiente tarea no practicada, en el orden del contenido aprobado (nunca el borrador), con su enunciado, su
 * rúbrica y su `fuente` si parte de un texto profesional, y la marca como practicada (TARE-1.1, 1.4, 1.5, 1.6). No pide
 * autoevaluación. Rechaza con `CAUSA_FASE_NO_AVANZADA` fuera de `avanzado_experto` y con `CAUSA_SIN_TAREAS_POR_PRACTICAR`
 * si no queda ninguna; en los dos casos no marca nada.
 */
export function pedirTarea(entorno: Entorno, peticion: PeticionDominio): Resultado<TareaPresentada> {
  return enDominio(entorno, peticion.dominio, ({ contenido, estado }) => {
    if (!esFaseAvanzada(estado.avance.fase)) {
      return rechazarPorCausa(
        CAUSA_FASE_NO_AVANZADA,
        'Las tareas de práctica llegan en la fase avanzado_experto: primero domina los objetivos del dominio.',
      );
    }
    const elegida = siguienteTareaPorPracticar(contenido.tareas, estado.tareas.practicadas);
    if (elegida === undefined) {
      return rechazarPorCausa(
        CAUSA_SIN_TAREAS_POR_PRACTICAR,
        'Ya has practicado todas las tareas de este dominio: no queda ninguna por practicar.',
      );
    }
    // Se marca al final: un rechazo de arriba no deja nada practicado.
    estado.tareas.marcar(elegida.id);
    return aceptar(presentar(elegida));
  });
}

/** La tarea tal como se le enseña a la persona: con su `fuente` solo si la tiene, y sin pedirle que se autoevalúe (TARE-1.2). */
function presentar(tarea: TareaContenido): TareaPresentada {
  return {
    tarea: tarea.id,
    enunciado: tarea.enunciado,
    rubrica: tarea.rubrica,
    ...sinIndefinidos({ fuente: tarea.fuente }),
    pideAutoevaluacion: false,
  };
}

/** Todas las tareas del contenido aprobado, en su orden, con si están practicadas. No exige fase ni cambia nada. */
export function consultarTareas(entorno: Entorno, peticion: PeticionDominio): Resultado<readonly TareaListada[]> {
  return enDominio(entorno, peticion.dominio, ({ contenido, estado }) =>
    aceptar(contenido.tareas.map(({ id }) => ({ tarea: id, practicada: estado.tareas.practicadas.has(id) }))),
  );
}

/**
 * Una tarea ya practicada, presentada igual que `pedirTarea` (`presentar`: enunciado, rúbrica, `fuente` si la tiene y
 * `pideAutoevaluacion` `false`). No marca nada ni mira la fase. Rechaza con `CAUSA_TAREA_DESCONOCIDA` si `peticion.tarea` no
 * es un `id` del contenido aprobado, y con `CAUSA_TAREA_NO_PRACTICADA` si la persona aún no la ha practicado (los dos de
 * `corregir-tarea.ts`, con el mismo texto que `entregarTrabajoDeTarea`).
 */
export function consultarTarea(
  entorno: Entorno,
  peticion: { readonly dominio: string; readonly tarea: string },
): Resultado<TareaPresentada> {
  return enDominio(entorno, peticion.dominio, ({ contenido, estado }) => {
    const practicada = tareaPracticada(contenido.tareas, estado.tareas.practicadas, peticion.tarea);
    // Sin `marcar` ni mirar la fase: solo se vuelve a enseñar lo que ya se presentó.
    return practicada.ok ? aceptar(presentar(practicada.valor)) : practicada;
  });
}
