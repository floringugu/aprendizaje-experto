import type { Aplicacion } from '../../aplicacion/comun/aplicacion.ts';
import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import type { TareaListada } from '../../aplicacion/tare/tareas.ts';
import type { Pagina, PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import { cuerpoDeTareasPracticadas } from './tare/tareas-practicadas.ts';

/** Los `id` de las tareas practicadas cuya corrección tiene algún criterio; sin criterios, la IA no pudo corregirla. */
function tareasCorregidas(aplicacion: Aplicacion, dominio: string, tareas: readonly TareaListada[]): Set<string> {
  const practicadas = tareas.filter(({ practicada }) => practicada);
  const conCriterios = practicadas.filter(({ tarea }) => {
    const correccion = aplicacion.consultarCorreccionDeTarea({ dominio, tarea });
    return correccion.ok && correccion.valor.criterios.length > 0;
  });
  return new Set(conCriterios.map(({ tarea }) => tarea));
}

function paginaDeLasTareas({ aplicacion, parametros }: PeticionDePantalla): Resultado<Pagina> {
  const dominio = parametros.get('dominio');
  if (dominio === null) {
    return rechazar('Falta el dominio.');
  }
  const consultadas = aplicacion.consultarTareas({ dominio });
  if (!consultadas.ok) {
    return consultadas;
  }
  const tareas = consultadas.valor;
  const cuerpo = cuerpoDeTareasPracticadas({
    dominio,
    tareas,
    corregidas: tareasCorregidas(aplicacion, dominio, tareas),
  });
  return aceptar({ titulo: 'Tareas de práctica', cuerpo });
}

// Las tareas practicadas de un dominio (ticket `tare-practica-pantallas`): `GET /tareas?dominio=<d>`. La vista es
// `./tare/tareas-practicadas.ts`.

/**
 * La pantalla `/tareas`, sin acciones:
 * - `pagina`: sin `dominio`, rechaza. `consultarTareas({ dominio })` (rechaza con su motivo si rechaza) y, por cada tarea practicada,
 *   `consultarCorreccionDeTarea({ dominio, tarea })`: las que aceptan con algún criterio forman `corregidas`.
 *   `cuerpoDeTareasPracticadas`; `titulo` «Tareas de práctica», sin pestaña.
 */
export const pantalla: PantallaWeb = {
  ruta: '/tareas',
  pagina: paginaDeLasTareas,
};
