import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import type { Pagina, PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import { cuerpoDeSinTareas } from './tare/sin-tareas.ts';

function paginaSinTareas({ aplicacion, parametros }: PeticionDePantalla): Resultado<Pagina> {
  const dominio = parametros.get('dominio');
  if (dominio === null) {
    return rechazar('Falta el dominio.');
  }
  const tareas = aplicacion.consultarTareas({ dominio });
  if (!tareas.ok) {
    return tareas;
  }
  const cuerpo = cuerpoDeSinTareas({ dominio, total: tareas.valor.length });
  return aceptar({ titulo: 'Tarea de práctica', cuerpo });
}

// «No quedan tareas por practicar» (TARE-1.6, ticket `tare-practica-pantallas`): `GET /tarea/sin-tareas?dominio=<d>`, adonde va
// `/tarea/pedir` cuando no queda ninguna. La vista es `./tare/sin-tareas.ts`.

/**
 * La pantalla `/tarea/sin-tareas`, sin acciones:
 * - `pagina`: sin `dominio`, rechaza. `consultarTareas({ dominio })` (rechaza con su motivo si rechaza); `total` es cuántas tareas
 *   tiene. `cuerpoDeSinTareas({ dominio, total })`; `titulo` «Tarea de práctica», sin pestaña.
 */
export const pantalla: PantallaWeb = {
  ruta: '/tarea/sin-tareas',
  pagina: paginaSinTareas,
};
