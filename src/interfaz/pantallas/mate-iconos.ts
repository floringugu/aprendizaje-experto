import type { Aplicacion } from '../../aplicacion/comun/aplicacion.ts';
import { dominioValido } from '../../aplicacion/comun/dominio-valido.ts';
import { aceptar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import type { FiltroRevision } from '../../aplicacion/mate/revision.ts';
import type { Pagina, PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import { filtroDe } from './material/avisos-de-revision.ts';
import { cuerpoDeVerTodos } from './material/cuerpo-de-ver-todos.ts';
import { piezaCorregida, valoresDeLaPieza } from './material/formulario-de-correccion.ts';
import { RUTA_DE_MATERIAL } from './material/vista.ts';
import { enlaceDeCorregir } from './material/vista-corregir.ts';
import { enlaceDeNombres, enlaceDeVerTodos, RUTA_DE_VER_TODOS } from './material/vista-iconos.ts';
import type { DesdeDondeSeVienen } from './material/vista-iconos.ts';

// «Ver todos» (MATE-10.18 y 10.19), en `/material/iconos`: el catálogo entero de iconos, por ámbitos y con el nombre de cada uno,
// al que se llega desde la rejilla de «Corregir una pieza» o de la revisión «Nombres e iconos». El icono que se escoge pasa a
// ser el del objetivo. El cuerpo lo pinta `material/cuerpo-de-ver-todos.ts`.

const TITULO = 'Todos los iconos';

/** De dónde se viene: `nombres` solo si lo dice la consulta o el formulario; cualquier otra cosa vale `corregir`. */
const desdeDe = (parametros: URLSearchParams): DesdeDondeSeVienen =>
  parametros.get('desde') === 'nombres' ? 'nombres' : 'corregir';

/** Los datos de la petición que comparten el `GET` y el `POST`: de dónde se lee todo, ya con su valor por defecto. */
interface Consulta {
  readonly dominio: string;
  readonly objetivo: string;
  readonly desde: DesdeDondeSeVienen;
  readonly filtro: FiltroRevision;
}

function consultaDe(parametros: URLSearchParams): Consulta {
  return {
    dominio: parametros.get('dominio') ?? '',
    objetivo: parametros.get('objetivo') ?? '',
    desde: desdeDe(parametros),
    filtro: filtroDe(parametros),
  };
}

/**
 * El texto del objetivo para «Para «…».»: desde la revisión de nombres, el nombre de su propuesta o, si no lo tiene, su
 * instrucción; desde Corregir, el nombre de la pieza. Si el objetivo no se encuentra (o no tiene nombre), `undefined`.
 */
function nombreDelObjetivo(aplicacion: Aplicacion, { dominio, objetivo, desde }: Consulta): string | undefined {
  if (desde === 'nombres') {
    const revision = aplicacion.abrirRevisionDeNombres({ dominio });
    const propuesta = revision.ok ? revision.valor.propuestas.find((fila) => fila.objetivo === objetivo) : undefined;
    return propuesta === undefined ? undefined : propuesta.nombre || propuesta.instruccion;
  }
  const lectura = aplicacion.piezaDelBorrador({ dominio, pieza: objetivo });
  if (!lectura.ok || lectura.valor.tipo !== 'objetivo') {
    return undefined;
  }
  return lectura.valor.pieza.nombre;
}

/** A dónde lleva el enlace de volver: la revisión de nombres o Corregir (con su filtro). */
const volverA = ({ dominio, objetivo, desde, filtro }: Consulta): string =>
  desde === 'nombres' ? enlaceDeNombres(dominio, objetivo) : enlaceDeCorregir(dominio, objetivo, filtro);

function paginaDeVerTodos({ aplicacion, parametros }: PeticionDePantalla): Resultado<Pagina> {
  const consulta = consultaDe(parametros);
  const catalogo = aplicacion.verTodosLosIconos({ dominio: consulta.dominio, objetivo: consulta.objetivo });
  if (!catalogo.ok) {
    return catalogo;
  }
  const nombre = nombreDelObjetivo(aplicacion, consulta);
  const cuerpo = cuerpoDeVerTodos({
    ...consulta,
    ...(nombre === undefined ? {} : { nombreDelObjetivo: nombre }),
    catalogo: catalogo.valor,
    volver: volverA(consulta),
  });
  return aceptar({ titulo: TITULO, cuerpo, pestana: 'material' });
}

/**
 * Guarda el icono sobre la pieza del borrador: la misma corrección que hace Corregir, con solo el icono cambiado. Si la
 * pieza no está, el rechazo es el de `piezaDelBorrador`.
 */
function guardarEnLaPieza(aplicacion: Aplicacion, { dominio, objetivo }: Consulta, icono: string): boolean {
  const lectura = aplicacion.piezaDelBorrador({ dominio, pieza: objetivo });
  if (!lectura.ok) {
    return false;
  }
  const valores = { ...valoresDeLaPieza(lectura.valor), icono };
  return aplicacion.corregirPieza({ dominio, pieza: objetivo, corregida: piezaCorregida(lectura.valor, valores) }).ok;
}

/** Guarda el icono que llega (`icono`) y dice si la aplicación lo aceptó. */
function guardarElIcono(aplicacion: Aplicacion, consulta: Consulta, icono: string): boolean {
  if (consulta.desde === 'nombres') {
    return aplicacion.corregirNombreEIcono({ dominio: consulta.dominio, objetivo: consulta.objetivo, icono }).ok;
  }
  return guardarEnLaPieza(aplicacion, consulta, icono);
}

/**
 * El `POST`: con el icono guardado, a la pantalla de origen; si no, otra vez a «Ver todos» con el mismo origen. Un dominio
 * que no vale va a `/material`.
 */
function usarElIcono({ aplicacion, parametros }: PeticionDePantalla): string {
  const consulta = consultaDe(parametros);
  if (!dominioValido(consulta.dominio).ok) {
    return RUTA_DE_MATERIAL;
  }
  if (!guardarElIcono(aplicacion, consulta, parametros.get('icono') ?? '')) {
    const { dominio, objetivo, desde, filtro } = consulta;
    return enlaceDeVerTodos(dominio, objetivo, { desde, filtro });
  }
  return volverA(consulta);
}

/**
 * `GET /material/iconos?dominio=&objetivo=&desde=&filtro=`, con la pestaña Material marcada y el título «Todos los iconos».
 * `desde` es `nombres` o `corregir` (cualquier otro valor o ninguno vale `corregir`) y `filtro` se lee con `filtroDe`.
 * Pinta `cuerpoDeVerTodos` con `verTodosLosIconos({ dominio, objetivo })`; si la aplicación lo rechaza (dominio que no vale,
 * `objetivo_no_encontrado`), la página es un 404 (devuelve el rechazo tal cual). El nombre del objetivo para el texto «Para
 * «…».» sale de la propuesta de `abrirRevisionDeNombres` si viene de `nombres` (su `nombre`, o su `instruccion` si no tiene) y de
 * `piezaDelBorrador` si viene de `corregir` (su `nombre`); si no se encuentra, la frase no sale. Se vuelve a la revisión
 * (`enlaceDeNombres(dominio, objetivo)`) o a Corregir (`enlaceDeCorregir(dominio, objetivo, filtro)`).
 *
 * El `POST` de la misma ruta (`dominio`, `objetivo`, `desde`, `filtro`, `icono`) guarda el icono que llega:
 * - `desde=nombres`: `corregirNombreEIcono({ dominio, objetivo, icono })` y redirige a `enlaceDeNombres(dominio, objetivo)`;
 * - si no, sobre la pieza de `piezaDelBorrador({ dominio, pieza: objetivo })`: `corregirPieza` con `piezaCorregida(pendiente,
 *   { ...valoresDeLaPieza(pendiente), icono })`, sin aviso de acción, y redirige a `enlaceDeCorregir(dominio, objetivo, filtro)`.
 * Si la aplicación rechaza, no se cambia nada y redirige a `enlaceDeVerTodos(dominio, objetivo, { desde, filtro })`. Un dominio
 * que no vale (`dominioValido`) redirige a `/material` (`RUTA_DE_MATERIAL`).
 */
export const pantalla: PantallaWeb = {
  ruta: RUTA_DE_VER_TODOS,
  pagina: paginaDeVerTodos,
  acciones: { [RUTA_DE_VER_TODOS]: usarElIcono },
};
