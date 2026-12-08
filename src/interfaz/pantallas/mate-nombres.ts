import type { Aplicacion } from '../../aplicacion/comun/aplicacion.ts';
import { dominioValido } from '../../aplicacion/comun/dominio-valido.ts';
import { aceptar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import type { PropuestaDeNombre } from '../../aplicacion/mate/nombres-e-iconos-tipos.ts';
import { pedirNombresAlAbrir } from '../render/pedir-nombres.ts';
import type { Pagina, PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import type { FilaAbierta, VistaDeNombres } from './material/cuerpo-de-nombres.ts';
import { cuerpoDeNombres } from './material/cuerpo-de-nombres.ts';
import { motivoParaLaPersona } from './material/motivo-de-correccion.ts';
import { apuntarRechazo, gastarElRechazo } from './material/rechazos-de-correccion.ts';
import { RUTA_DE_MATERIAL } from './material/vista.ts';
import { enlaceDeNombres, RUTA_DE_NOMBRES, RUTA_DE_APROBAR_NOMBRES } from './material/vista-iconos.ts';

// La revisión «Nombres e iconos» (MATE-10.11, 10.13, 10.14, 10.17), en `/material/nombres`: una fila por objetivo con la
// propuesta de la IA o, sin IA, lo que escribe la persona; se corrigen de una en una y se aprueban todas a la vez. El cuerpo
// lo pinta `material/cuerpo-de-nombres.ts`.

const TITULO = 'Nombres e iconos';

/** La clave de pieza del rechazo de una fila: no se mezcla con la de una pieza del borrador que tenga el mismo id. */
const piezaDeLaFila = (objetivo: string): string => `nombres/${objetivo}`;

/** La posición de la fila que se abre: la del `objetivo` pedido o, si no se pide o no está, la primera (-1 sin filas). */
function filaQueSeAbre(propuestas: readonly PropuestaDeNombre[], objetivo: string): number {
  const pedida = propuestas.findIndex((fila) => fila.objetivo === objetivo);
  return pedida === -1 ? Math.min(propuestas.length, 1) - 1 : pedida;
}

/**
 * La rejilla de la fila y, si no tiene sugeridos, el catálogo entero (MATE-10.14). Un rechazo de la aplicación (el objetivo
 * ya no está) es el de la página.
 */
function iconosDeLaFila(
  aplicacion: Aplicacion,
  dominio: string,
  objetivo: string,
): Resultado<Pick<FilaAbierta, 'rejilla' | 'catalogo'>> {
  const rejilla = aplicacion.verRejillaDeIconos({ dominio, objetivo });
  if (!rejilla.ok) {
    return rejilla;
  }
  if (rejilla.valor.iconos.length > 0) {
    return aceptar({ rejilla: rejilla.valor });
  }
  const catalogo = aplicacion.verTodosLosIconos({ dominio, objetivo });
  return catalogo.ok ? aceptar({ rejilla: rejilla.valor, catalogo: catalogo.valor }) : catalogo;
}

/**
 * La fila abierta: lo que lleva la propuesta o, si el último guardado se rechazó, lo que escribió la persona y el motivo.
 * El rechazo se gasta al leerlo, así que no reaparece al recargar.
 */
function filaAbierta(aplicacion: Aplicacion, dominio: string, propuesta: PropuestaDeNombre): Resultado<FilaAbierta> {
  const iconos = iconosDeLaFila(aplicacion, dominio, propuesta.objetivo);
  if (!iconos.ok) {
    return iconos;
  }
  const rechazada = gastarElRechazo(dominio, piezaDeLaFila(propuesta.objetivo));
  return aceptar({
    nombre: rechazada?.valores['nombre'] ?? propuesta.nombre,
    icono: rechazada?.valores['icono'] ?? propuesta.icono,
    ...iconos.valor,
    ...(rechazada === undefined ? {} : { rechazo: rechazada.rechazo }),
  });
}

/** Sin filas no hay fila abierta: una vacía, que el cuerpo no pinta. */
const FILA_VACIA = (longitudMaximaDelNombre: number): FilaAbierta => ({
  nombre: '',
  icono: '',
  rejilla: { iconos: [], elegido: '', verTodos: false, nombresDeLosIconos: {}, longitudMaximaDelNombre },
});

function paginaDeNombres({ aplicacion, parametros }: PeticionDePantalla): Resultado<Pagina> {
  const dominio = parametros.get('dominio') ?? '';
  const revision = aplicacion.abrirRevisionDeNombres({ dominio });
  if (!revision.ok) {
    return revision;
  }
  // MATE-10.7: abrir la revisión pide a la IA los nombres que faltan, sin esperarla; se verán en la siguiente apertura.
  pedirNombresAlAbrir(aplicacion, dominio);
  const { propuestas, longitudMaximaDelNombre } = revision.valor;
  const abierta = filaQueSeAbre(propuestas, parametros.get('objetivo') ?? '');
  const propuesta = propuestas[abierta];
  const fila =
    propuesta === undefined
      ? aceptar(FILA_VACIA(longitudMaximaDelNombre))
      : filaAbierta(aplicacion, dominio, propuesta);
  if (!fila.ok) {
    return fila;
  }
  const vista: VistaDeNombres = {
    dominio,
    propuestas,
    abierta,
    fila: fila.valor,
    nombresDeLosIconos: fila.valor.rejilla.nombresDeLosIconos,
  };
  return aceptar({ titulo: TITULO, cuerpo: cuerpoDeNombres(vista), pestana: 'material' });
}

/** El control del rechazo: el campo de la persona si es uno de los dos del formulario; si no, ninguno (va arriba). */
const controlDelRechazo = (campo: string | undefined): string | undefined =>
  campo === 'nombre' || campo === 'icono' ? campo : undefined;

/** Lo que la persona escribió en el formulario: solo los campos que llegan (un campo que no llega no se cambia). */
function camposDelFormulario(parametros: URLSearchParams): { nombre?: string; icono?: string } {
  const nombre = parametros.get('nombre');
  const icono = parametros.get('icono');
  return { ...(nombre === null ? {} : { nombre }), ...(icono === null ? {} : { icono }) };
}

/**
 * Guardar una fila: `corregirNombreEIcono` con los campos que llegan. Aceptado, de vuelta a su fila; rechazado, se apunta lo
 * escrito y el motivo y se vuelve a ella, al campo que dice el rechazo.
 */
function guardarLaFila({ aplicacion, parametros }: PeticionDePantalla): string {
  const dominio = parametros.get('dominio') ?? '';
  if (!dominioValido(dominio).ok) {
    return RUTA_DE_MATERIAL;
  }
  const objetivo = parametros.get('objetivo') ?? '';
  const valores = camposDelFormulario(parametros);
  const resultado = aplicacion.corregirNombreEIcono({ dominio, objetivo, ...valores });
  if (resultado.ok) {
    return enlaceDeNombres(dominio, objetivo);
  }
  const control = controlDelRechazo(resultado.campo);
  apuntarRechazo(dominio, piezaDeLaFila(objetivo), {
    valores,
    rechazo: {
      ...(control === undefined ? {} : { control }),
      motivo: motivoParaLaPersona(resultado.campo, resultado.motivo),
    },
  });
  return `${enlaceDeNombres(dominio, objetivo)}#error-${control ?? 'general'}`;
}

/** Aprobar todas las filas a la vez: a Material si se aprueba y, si la aplicación lo rechaza, otra vez a la revisión. */
function aprobarTodo({ aplicacion, parametros }: PeticionDePantalla): string {
  const dominio = parametros.get('dominio') ?? '';
  if (!dominioValido(dominio).ok) {
    return RUTA_DE_MATERIAL;
  }
  return aplicacion.aprobarNombresEIconos({ dominio }).ok
    ? `${RUTA_DE_MATERIAL}?dominio=${encodeURIComponent(dominio)}`
    : enlaceDeNombres(dominio);
}

/**
 * `GET /material/nombres?dominio=&objetivo=`, con la pestaña Material marcada y el título «Nombres e iconos». Lee
 * `abrirRevisionDeNombres({ dominio })`; si la aplicación lo rechaza (dominio que no vale), 404 con el rechazo. La fila abierta
 * es la del `objetivo` pedido o, si no se pide o no está, la primera. Su rejilla sale de `verRejillaDeIconos` y, si no tiene
 * sugeridos, `verTodosLosIconos` da el catálogo entero. Si el último guardado de esa fila se rechazó, el formulario lleva lo
 * que escribió la persona y el motivo, que se gasta al leerlo (con `apuntarRechazo` y `gastarElRechazo` de
 * `material/rechazos-de-correccion.ts`, con la clave de pieza `nombres/<objetivo>`). Sin filas, la página lo dice y no hay fila
 * abierta (la vista lleva `abierta` -1 y una fila vacía no se pinta).
 *
 * `POST /material/nombres` (`dominio`, `objetivo`, `nombre`, `icono`): `corregirNombreEIcono` con esos campos; aceptado,
 * redirige a `enlaceDeNombres(dominio, objetivo)`; rechazado, apunta lo escrito y el motivo (`motivoParaLaPersona`
 * de `material/motivo-de-correccion.ts` con el `campo` y el `motivo` del rechazo; el control es `nombre` o `icono`) y redirige
 * a `enlaceDeNombres(dominio, objetivo)` con `#error-<control>` (`#error-general` si el rechazo no es de un campo). Un dominio que no
 * vale redirige a `/material`.
 *
 * `POST /material/nombres/aprobar` (`dominio`): `aprobarNombresEIconos({ dominio })` y redirige a `/material?dominio=<dominio>`;
 * si lo rechaza, a `enlaceDeNombres(dominio)`. Un dominio que no vale redirige a `/material`.
 */
export const pantalla: PantallaWeb = {
  ruta: RUTA_DE_NOMBRES,
  pagina: paginaDeNombres,
  acciones: {
    [RUTA_DE_NOMBRES]: guardarLaFila,
    [RUTA_DE_APROBAR_NOMBRES]: aprobarTodo,
  },
};
