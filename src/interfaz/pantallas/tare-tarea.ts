import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import { CAUSA_SIN_TAREAS_POR_PRACTICAR } from '../../aplicacion/tare/practica.ts';
import { estaEnBlanco } from '../../dominio/recu/abiertas.ts';
import type { Pagina, PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import { dominioYTarea, rutaDeLaTarea } from './tare/consulta.ts';
import { empezarLaEntrega, entregaDe } from './tare/entregas.ts';
import { cuerpoDeTarea } from './tare/tarea.ts';

const RUTA_DE_HOY = '/';
const RUTA_DE_LA_TAREA = '/tarea';
const ERROR_EN_BLANCO = 'en_blanco';

function paginaDeLaTarea({ aplicacion, parametros }: PeticionDePantalla): Resultado<Pagina> {
  const consulta = dominioYTarea(parametros);
  if (consulta === undefined) {
    return rechazar('Falta el dominio o la tarea.');
  }
  const { dominio, tarea } = consulta;
  const presentada = aplicacion.consultarTarea(consulta);
  if (!presentada.ok) {
    return presentada;
  }
  const listadas = aplicacion.consultarTareas({ dominio });
  if (!listadas.ok) {
    return listadas;
  }
  const indice = listadas.valor.findIndex((listada) => listada.tarea === tarea);
  if (indice < 0) {
    return rechazar('Esa tarea no es del dominio.');
  }
  // El trabajo que la persona ya entregó, si el servidor lo recuerda, vuelve al campo; el campo `trabajo` no existe sin él.
  const entrega = entregaDe(dominio, tarea);
  const cuerpo = cuerpoDeTarea({
    dominio,
    tarea: presentada.valor,
    posicion: indice + 1,
    total: listadas.valor.length,
    ...(entrega === undefined ? {} : { trabajo: entrega.trabajo }),
    enBlanco: parametros.get('error') === ERROR_EN_BLANCO,
  });
  return aceptar({ titulo: 'Tarea de práctica', cuerpo });
}

/** `/tarea/pedir`: presenta la siguiente tarea por practicar; si no queda ninguna, la pantalla que lo dice. */
function pedirLaTarea({ aplicacion, parametros }: PeticionDePantalla): string {
  const dominio = parametros.get('dominio');
  if (dominio === null) {
    return RUTA_DE_HOY;
  }
  const pedida = aplicacion.pedirTarea({ dominio });
  if (pedida.ok) {
    return rutaDeLaTarea(RUTA_DE_LA_TAREA, { dominio, tarea: pedida.valor.tarea });
  }
  if (pedida.causa === CAUSA_SIN_TAREAS_POR_PRACTICAR) {
    return `/tarea/sin-tareas?dominio=${encodeURIComponent(dominio)}`;
  }
  // Cualquier otro rechazo (la fase, un dominio que no existe) no tiene pantalla propia: se vuelve a Hoy.
  return RUTA_DE_HOY;
}

/** `/tarea/entregar`: lanza la corrección de la IA sin esperarla y lleva a «Corrigiendo»; un trabajo vacío vuelve al campo con el error. */
function entregarElTrabajo({ aplicacion, parametros }: PeticionDePantalla): string {
  const consulta = dominioYTarea(parametros);
  if (consulta === undefined) {
    return RUTA_DE_HOY;
  }
  // «Entregar otra vez» no manda el campo: se usa el trabajo que el servidor recuerda de la entrega anterior.
  const trabajo = parametros.get('trabajo') ?? entregaDe(consulta.dominio, consulta.tarea)?.trabajo ?? '';
  if (estaEnBlanco(trabajo)) {
    return rutaDeLaTarea(RUTA_DE_LA_TAREA, consulta, { error: ERROR_EN_BLANCO });
  }
  empezarLaEntrega(aplicacion, { ...consulta, trabajo });
  return rutaDeLaTarea('/tarea/corrigiendo', consulta);
}

// Una tarea de práctica (TARE-1.1 a 1.6, ticket `tare-practica-pantallas`): `GET /tarea?dominio=<d>&tarea=<id>[&error=en_blanco]`, y las
// acciones que la piden y la entregan. La vista es `./tare/tarea.ts`; lo que recuerda del trabajo entregado, `./tare/entregas.ts`;
// la consulta y las rutas, `./tare/consulta.ts`.

/**
 * La pantalla `/tarea`, con las acciones `/tarea/pedir` y `/tarea/entregar`:
 * - `pagina`: sin `dominio` o sin `tarea`, rechaza. `aplicacion.consultarTarea({ dominio, tarea })` (rechaza con su motivo si
 *   rechaza), `consultarTareas({ dominio })` para la posición (el lugar de la tarea en la lista, de 1) y el total (rechaza con
 *   «Esa tarea no es del dominio.» si no está), y `entregaDe(dominio, tarea)` (`./tare/entregas.ts`) para el `trabajo` previo;
 *   `enBlanco` si `error` es `en_blanco`. `cuerpoDeTarea` (`./tare/tarea.ts`); `titulo` «Tarea de práctica», sin pestaña.
 * - `acciones['/tarea/pedir']`: sin `dominio`, `/`. `aplicacion.pedirTarea({ dominio })`: si acepta, `/tarea?dominio=<d>&tarea=<id>`;
 *   si rechaza con la causa `CAUSA_SIN_TAREAS_POR_PRACTICAR` (`src/aplicacion/tare/practica.ts`), `/tarea/sin-tareas?dominio=<d>`; con
 *   cualquier otro rechazo, `/`.
 * - `acciones['/tarea/entregar']`: sin `dominio` o sin `tarea`, `/`. El trabajo es el campo `trabajo` del formulario; sin él (el
 *   botón «Entregar otra vez» no lo manda), el de `entregaDe`. Si es vacío tras `trim`, `/tarea?dominio=<d>&tarea=<id>&error=en_blanco`.
 *   Si no, `empezarLaEntrega(aplicacion, { dominio, tarea, trabajo })` y `/tarea/corrigiendo?dominio=<d>&tarea=<id>`. La IA corrige
 *   sin que la acción la espere.
 */
export const pantalla: PantallaWeb = {
  ruta: '/tarea',
  pagina: paginaDeLaTarea,
  acciones: {
    '/tarea/pedir': pedirLaTarea,
    '/tarea/entregar': entregarElTrabajo,
  },
};
