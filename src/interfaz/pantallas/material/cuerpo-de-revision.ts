import type { AvisoDeReservados } from '../../../aplicacion/mate/avisos-de-reservados.ts';
import type { FiltroRevision } from '../../../aplicacion/mate/revision.ts';
import { iconoDeObjetivo } from '../../iconos/icono.ts';
import { escapar } from '../../render/documento.ts';
import { articuloDePieza } from './pieza-de-revision.ts';
import { RUTA_DE_DESHACER, RUTA_DE_REVISION } from './vista-revision.ts';
import type { GrupoDeRevision, VistaDeRevision } from './vista-revision.ts';

// El cuerpo de la Revisión del material (`maquetas/revision.html`), sin la aplicación: lo pinta `../mate-revision.ts`.

/**
 * El texto de un aviso de problemas reservados (@MATE-3.6, @MATE-3.7):
 * - `categoria_sin_reservado`: «<categoria> no tiene ningún problema reservado.» (sale en el apartado de su objetivo,
 *   así que el texto no lo nombra);
 * - `pocos_reservados`: «Hay <hay> problemas reservados en categorías con grupo; hacen falta <hacen_falta>.», y con
 *   `hay` 1, «Hay 1 problema reservado en categorías con grupo; …»; con `hacen_falta` 1, «hace falta 1».
 */
export function textoDelAviso(aviso: AvisoDeReservados): string {
  if (aviso.tipo === 'categoria_sin_reservado') {
    return `${aviso.categoria} no tiene ningún problema reservado.`;
  }
  const problemas = aviso.hay === 1 ? '1 problema reservado' : `${String(aviso.hay)} problemas reservados`;
  const hace = aviso.hacen_falta === 1 ? 'hace' : 'hacen';
  return `Hay ${problemas} en categorías con grupo; ${hace} falta ${String(aviso.hacen_falta)}.`;
}

/** Los tres filtros que se ofrecen, con su texto. `un_solo_paso` es un filtro válido, pero no tiene casilla. */
const FILTROS_OFRECIDOS = [
  { valor: 'pendientes', texto: 'Pendientes' },
  { valor: 'sin_fuente', texto: 'No está en tu material' },
  { valor: 'cita_no_encontrada', texto: 'Cita no encontrada' },
] as const;

export const FLECHA_DE_VOLVER =
  '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';

/** El campo oculto de un formulario: lo que no se ve pero tiene que llegar al servidor. */
export function campoOculto(nombre: string, valor: string): string {
  return `<input type="hidden" name="${nombre}" value="${escapar(valor)}">`;
}

function casillaDelFiltro(opcion: (typeof FILTROS_OFRECIDOS)[number], marcado: FiltroRevision): string {
  const checked = opcion.valor === marcado ? ' checked' : '';
  return `<label class="filtro"><input type="radio" name="filtro" value="${opcion.valor}"${checked}>${opcion.texto}</label>`;
}

/** El formulario `GET` de los filtros; sin JavaScript, el botón del `<noscript>` lo envía. */
function formularioDeFiltros(dominio: string, filtro: FiltroRevision): string {
  return (
    `<form method="get" action="${RUTA_DE_REVISION}" data-filtros>${campoOculto('dominio', dominio)}` +
    '<fieldset><legend class="etiqueta">Mostrar</legend><div class="filtros">' +
    FILTROS_OFRECIDOS.map((opcion) => casillaDelFiltro(opcion, filtro)).join('') +
    '</div></fieldset><noscript><button class="boton" type="submit">Mostrar</button></noscript></form>'
  );
}

type AvisoSinReservado = Extract<AvisoDeReservados, { tipo: 'categoria_sin_reservado' }>;
type AvisoPocos = Extract<AvisoDeReservados, { tipo: 'pocos_reservados' }>;

/** La sección propia de los avisos que no son de ningún objetivo (@MATE-3.7). */
function seccionDeAvisosGlobales(avisos: readonly AvisoPocos[]): string {
  if (avisos.length === 0) {
    return '';
  }
  const parrafos = avisos.map((aviso) => `<p>${escapar(textoDelAviso(aviso))}</p>`).join('');
  return (
    '<section class="seccion" aria-labelledby="avisos-reservados">' +
    `<h2 id="avisos-reservados">Problemas reservados</h2>${parrafos}</section>`
  );
}

/**
 * El título de un grupo (PANT-14.1): el nombre del objetivo con su icono, `<h2 id="<id>" class="objetivo">`; el id del
 * objetivo queda en el `id` del `<h2>` (el ancla), no en el texto. Un grupo que llega sin nombre (la aplicación lo pone
 * siempre) se titula «Objetivo <id>», como antes de PANT-14.
 */
function tituloDelGrupo(id: string, { objetivo, nombre, icono }: GrupoDeRevision): string {
  if (objetivo === undefined) {
    return `<h2 id="${id}">Tareas</h2>`;
  }
  if (nombre === undefined || icono === undefined) {
    return `<h2 id="${id}">Objetivo ${escapar(objetivo)}</h2>`;
  }
  return `<h2 id="${id}" class="objetivo">${iconoDeObjetivo(icono)}<span class="objetivo__nombre">${escapar(nombre)}</span></h2>`;
}

/** Una sección por grupo: el objetivo con sus avisos (@MATE-3.6) y sus piezas o, sin él, las tareas. */
function seccionDelGrupo(grupo: GrupoDeRevision, avisos: readonly AvisoSinReservado[], vista: VistaDeRevision): string {
  const { objetivo } = grupo;
  const id = objetivo === undefined ? 'tareas' : `objetivo-${escapar(objetivo)}`;
  const parrafos = avisos.map((aviso) => `<p>${escapar(textoDelAviso(aviso))}</p>`).join('');
  const piezas = grupo.piezas.map((pieza) => articuloDePieza(pieza, vista.dominio, vista.filtro)).join('');
  return `<section class="seccion" aria-labelledby="${id}">${tituloDelGrupo(id, grupo)}${parrafos}${piezas}</section>`;
}

/**
 * Los grupos con piezas o con aviso, en su orden; detrás los objetivos que solo tienen aviso (sin grupo), y al final las
 * tareas. Si no hay ninguno, el aviso de que no hay nada que mostrar.
 */
function seccionesDeLosGrupos(vista: VistaDeRevision, avisos: readonly AvisoSinReservado[]): string {
  const avisosDe = (objetivo: string | undefined): AvisoSinReservado[] =>
    objetivo === undefined ? [] : avisos.filter((aviso) => aviso.objetivo === objetivo);
  const grupos = vista.grupos.filter((grupo) => grupo.piezas.length > 0 || avisosDe(grupo.objetivo).length > 0);
  const sinGrupo = [...new Set(avisos.map(({ objetivo }) => objetivo))]
    .filter((objetivo) => !vista.grupos.some((grupo) => grupo.objetivo === objetivo))
    .map((objetivo): GrupoDeRevision => ({ objetivo, ...vista.nombresDeAvisos?.[objetivo], piezas: [] }));
  const todos = [
    ...grupos.filter(({ objetivo }) => objetivo !== undefined),
    ...sinGrupo,
    ...grupos.filter(({ objetivo }) => objetivo === undefined),
  ];
  if (todos.length === 0) {
    return '<p>No hay piezas que mostrar.</p>';
  }
  return todos.map((grupo) => seccionDelGrupo(grupo, avisosDe(grupo.objetivo), vista)).join('');
}

/** El aviso de lo que acaba de pasar, con «Deshacer» solo si la acción se hizo. */
function avisoDeLaAccion({ accion, dominio, filtro }: VistaDeRevision): string {
  if (accion === undefined) {
    return '';
  }
  const deshacer = accion.sePuedeDeshacer
    ? `<form method="post" action="${RUTA_DE_DESHACER}">${campoOculto('dominio', dominio)}${campoOculto('filtro', filtro)}` +
      '<button class="boton" type="submit">Deshacer</button></form>'
    : '';
  return `<div class="aviso" role="status"><span>${escapar(accion.texto)}</span>${deshacer}</div>`;
}

/**
 * Lo que va en el `<body>` de la Revisión de `vista.dominio`, como `maquetas/revision.html` (todo escapado con `escapar`):
 * 1. `<main class="pantalla">` (`pantalla pantalla--con-aviso` si hay `vista.accion`), con:
 *    - `<a class="boton boton--secundario boton--volver" href="/material?dominio=<dominio>">` con el icono de la flecha de
 *      la maqueta (`<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`) y
 *      «Volver a Material»;
 *    - `<h1>Revisión del material</h1>` y `<p class="texto-suave">Borrador de <dominio>. Cada pieza se aprueba una a una.</p>`;
 *    - el formulario de los filtros: `<form method="get" action="<RUTA_DE_REVISION>" data-filtros>` con el `dominio` oculto
 *      y `<fieldset><legend class="etiqueta">Mostrar</legend><div class="filtros">` con tres
 *      `<label class="filtro"><input type="radio" name="filtro" value="…">texto</label>`: `pendientes` «Pendientes»,
 *      `sin_fuente` «No está en tu material», `cita_no_encontrada` «Cita no encontrada», con `checked` el de `vista.filtro`;
 *      y, al final del formulario, `<noscript><button class="boton" type="submit">Mostrar</button></noscript>`;
 *    - si hay avisos `pocos_reservados` (@MATE-3.7): `<section class="seccion" aria-labelledby="avisos-reservados"><h2
 *      id="avisos-reservados">Problemas reservados</h2>` con un `<p>` por aviso (`textoDelAviso`);
 *    - una `<section class="seccion" aria-labelledby="<id>">` por grupo con piezas y por objetivo con aviso
 *      `categoria_sin_reservado` (@MATE-3.6), aunque no tenga piezas: con `objetivo`, `<h2 id="objetivo-<objetivo>"
 *      class="objetivo">` con su icono y su nombre (`tituloDelGrupo`; los de un objetivo sin grupo, de `vista.nombresDeAvisos`); sin él, `<h2 id="tareas">Tareas</h2>`; y dentro, tras el `<h2>`, un `<p>` por aviso de ese
 *      objetivo (`textoDelAviso`) y un `articuloDePieza` por pieza. Primero los objetivos de los grupos (en su orden), luego
 *      los que solo tienen aviso (en el orden de los avisos) y al final las tareas;
 *    - sin ninguna sección de grupo: `<p>No hay piezas que mostrar.</p>`.
 * 2. Detrás del `<main>`, si hay `vista.accion`: `<div class="aviso" role="status"><span><accion.texto></span>` y, solo con
 *    `sePuedeDeshacer`, `<form method="post" action="<RUTA_DE_DESHACER>">` con `dominio` y `filtro` ocultos y
 *    `<button class="boton" type="submit">Deshacer</button></form>`; y `</div>`.
 */
export function cuerpoDeRevision(vista: VistaDeRevision): string {
  const { dominio } = vista;
  const clase = vista.accion === undefined ? 'pantalla' : 'pantalla pantalla--con-aviso';
  return (
    `<main class="${clase}">` +
    `<a class="boton boton--secundario boton--volver" href="/material?dominio=${escapar(dominio)}">${FLECHA_DE_VOLVER}Volver a Material</a>` +
    '<h1>Revisión del material</h1>' +
    `<p class="texto-suave">Borrador de ${escapar(dominio)}. Cada pieza se aprueba una a una.</p>` +
    formularioDeFiltros(dominio, vista.filtro) +
    seccionDeAvisosGlobales(vista.avisos.filter((aviso): aviso is AvisoPocos => aviso.tipo === 'pocos_reservados')) +
    seccionesDeLosGrupos(
      vista,
      vista.avisos.filter((aviso): aviso is AvisoSinReservado => aviso.tipo === 'categoria_sin_reservado'),
    ) +
    `</main>${avisoDeLaAccion(vista)}`
  );
}
