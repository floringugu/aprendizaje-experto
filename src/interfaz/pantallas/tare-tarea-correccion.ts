import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import type { Pagina, PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import { criterioDeLaConsulta, dominioYTarea } from './tare/consulta.ts';
import { entregaDe } from './tare/entregas.ts';
import { cuerpoDeCorreccionDeTarea } from './tare/tarea-correccion.ts';

function paginaDeLaCorreccionDeTarea({ aplicacion, parametros }: PeticionDePantalla): Resultado<Pagina> {
  const consulta = dominioYTarea(parametros);
  if (consulta === undefined) {
    return rechazar('Falta el dominio o la tarea.');
  }
  const correccion = aplicacion.consultarCorreccionDeTarea(consulta);
  if (!correccion.ok) {
    return correccion;
  }
  const presentada = aplicacion.consultarTarea(consulta);
  if (!presentada.ok) {
    return presentada;
  }
  // Sin criterios la IA no pudo corregir: no hay ficha que enseñar.
  if (correccion.valor.criterios.length === 0) {
    return rechazar('La IA no pudo corregir ese trabajo. Entrégalo otra vez.');
  }
  const entrega = entregaDe(consulta.dominio, consulta.tarea);
  const cuerpo = cuerpoDeCorreccionDeTarea({
    dominio: consulta.dominio,
    tarea: presentada.valor,
    ...(entrega === undefined ? {} : { trabajo: entrega.trabajo }),
    correccion: correccion.valor,
    criterio: criterioDeLaConsulta(parametros),
  });
  return aceptar({ titulo: 'Tarea de práctica', cuerpo });
}

// La corrección de una tarea, un criterio por ficha (ticket `tare-practica-pantallas`):
// `GET /tarea/correccion?dominio=<d>&tarea=<id>&criterio=<k>`. La vista es `./tare/tarea-correccion.ts`.

/**
 * La pantalla `/tarea/correccion`, sin acciones:
 * - `pagina`: sin `dominio` o sin `tarea`, rechaza. `consultarCorreccionDeTarea({ dominio, tarea })` y `consultarTarea({ dominio,
 *   tarea })` (rechaza con el motivo del primero que rechace); una corrección sin criterios (la IA no pudo) rechaza con «La IA no
 *   pudo corregir ese trabajo. Entrégalo otra vez.». `trabajo` sale de `entregaDe` (`./tare/entregas.ts`), si hay;
 *   `criterio` de `criterioDeLaConsulta` (`./tare/consulta.ts`). `cuerpoDeCorreccionDeTarea`; `titulo` «Tarea de práctica», sin pestaña.
 */
export const pantalla: PantallaWeb = {
  ruta: '/tarea/correccion',
  pagina: paginaDeLaCorreccionDeTarea,
};
