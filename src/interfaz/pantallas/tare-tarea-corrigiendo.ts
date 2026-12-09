import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import type { Pagina, PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import { dominioYTarea } from './tare/consulta.ts';
import { entregaDe } from './tare/entregas.ts';
import { cuerpoDeLaEntrega, estadoDeLaEntrega } from './tare/tarea-entrega.ts';

function paginaDeLaEntrega({ aplicacion, parametros }: PeticionDePantalla): Resultado<Pagina> {
  const consulta = dominioYTarea(parametros);
  if (consulta === undefined) {
    return rechazar('Falta el dominio o la tarea.');
  }
  const entrega = entregaDe(consulta.dominio, consulta.tarea);
  if (entrega === undefined) {
    return rechazar('No has entregado trabajo de esa tarea.');
  }
  // Si la IA aún corrige, o no pudo, no hay corrección que enseñar: el estado lo decide con lo que haya.
  const correccion = aplicacion.consultarCorreccionDeTarea(consulta);
  const estado = estadoDeLaEntrega(entrega.corrigiendo, correccion.ok ? correccion.valor : undefined);
  const cuerpo = cuerpoDeLaEntrega({ ...consulta, estado, trabajo: entrega.trabajo });
  return aceptar({ titulo: 'Tarea de práctica', cuerpo });
}

// La entrega de un trabajo de una tarea (ticket `tare-practica-pantallas`): `GET /tarea/corrigiendo?dominio=<d>&tarea=<id>` enseña
// «Corrigiendo tu trabajo» mientras la IA corrige, «Tu corrección está lista» cuando acaba y «La IA no pudo corregir tu trabajo ahora.»
// con «Entregar otra vez» (decisión 5) si no hay criterios. La vista es `./tare/tarea-entrega.ts`.

/**
 * La pantalla `/tarea/corrigiendo`, sin acciones:
 * - `pagina`: sin `dominio` o sin `tarea`, rechaza. Sin `entregaDe(dominio, tarea)` (`./tare/entregas.ts`), rechaza con «No has
 *   entregado trabajo de esa tarea.». El estado es `estadoDeLaEntrega(entrega.corrigiendo, <la corrección de
 *   consultarCorreccionDeTarea({ dominio, tarea }) si acepta, o undefined>)` y la vista, `cuerpoDeLaEntrega` con `trabajo`
 *   `entrega.trabajo` (`./tare/tarea-entrega.ts`). `titulo` «Tarea de práctica», sin pestaña.
 */
export const pantalla: PantallaWeb = {
  ruta: '/tarea/corrigiendo',
  pagina: paginaDeLaEntrega,
};
