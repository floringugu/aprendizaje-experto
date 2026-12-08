import type { CatalogoParaElegir } from '../../../aplicacion/mate/nombres-e-iconos-tipos.ts';
import type { FiltroRevision } from '../../../aplicacion/mate/revision.ts';
import { escapar } from '../../render/documento.ts';
import { rejillaDeIconos } from './rejilla-de-iconos.ts';
import { RUTA_DE_VER_TODOS } from './vista-iconos.ts';
import type { DesdeDondeSeVienen } from './vista-iconos.ts';

// El cuerpo de «Ver todos» (MATE-10.18 y 10.19), sin la aplicación: lo pinta `../mate-iconos.ts`. Maqueta:
// `docs/areas/PANT/maquetas/revision-icono-todos.html`. Sin CSS nuevo: `.rejilla` y `.rejilla__opcion` de `revision-iconos.css`.

/** Todo lo que hace falta para pintar «Ver todos»: el catálogo y de dónde se viene. */
export interface VistaDeVerTodos {
  readonly dominio: string;
  readonly objetivo: string;
  readonly desde: DesdeDondeSeVienen;
  /** El filtro de la Revisión de la que se viene; solo importa si `desde` es `corregir`. */
  readonly filtro: FiltroRevision;
  /** El nombre del objetivo, o su instrucción si aún no tiene nombre, para «Para «…».»; sin él, la frase no sale. */
  readonly nombreDelObjetivo?: string;
  readonly catalogo: CatalogoParaElegir;
  /** A dónde lleva el enlace de volver (sin escapar para HTML). */
  readonly volver: string;
}

const FLECHA = '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';

/** Lo que dice el enlace de volver, según la pantalla de la que se viene. */
const TEXTO_DE_VOLVER: Readonly<Record<DesdeDondeSeVienen, string>> = {
  corregir: 'Volver a la corrección',
  nombres: 'Volver a la revisión',
};

/** El enlace de volver: la flecha y el texto de la pantalla de origen. */
function enlaceDeVolver(vista: VistaDeVerTodos): string {
  return `<a class="boton boton--secundario boton--volver" href="${escapar(vista.volver)}">${FLECHA}${TEXTO_DE_VOLVER[vista.desde]}</a>`;
}

/** La frase «Para «nombre».»; sin nombre del objetivo no hay frase. */
function fraseDelObjetivo(nombre: string | undefined): string {
  return nombre === undefined ? '' : `<p class="texto-suave">Para «${escapar(nombre)}».</p>`;
}

/** Un campo oculto: lo que no se ve pero tiene que llegar al servidor con el icono. */
function campoOculto(nombre: string, valor: string): string {
  return `<input type="hidden" name="${nombre}" value="${escapar(valor)}">`;
}

/**
 * Los campos ocultos del formulario. El filtro solo importa al volver a Corregir, y solo si no es el de por defecto
 * (`pendientes`): sin él, el servidor lo lee como `pendientes`.
 */
function camposOcultos(vista: VistaDeVerTodos): string {
  const llevaFiltro = vista.desde === 'corregir' && vista.filtro !== 'pendientes';
  return (
    campoOculto('dominio', vista.dominio) +
    campoOculto('objetivo', vista.objetivo) +
    campoOculto('desde', vista.desde) +
    (llevaFiltro ? campoOculto('filtro', vista.filtro) : '')
  );
}

/** Un ámbito del catálogo: su título y su rejilla, que el título nombra para el lector de pantalla. */
function bloqueDelAmbito(
  vista: VistaDeVerTodos,
  ambito: CatalogoParaElegir['ambitos'][number],
  posicion: number,
): string {
  const id = `ambito-${String(posicion)}`;
  const rejilla = rejillaDeIconos({
    campo: 'icono',
    iconos: ambito.iconos,
    elegido: vista.catalogo.elegido,
    nombresDeLosIconos: vista.catalogo.nombresDeLosIconos,
    etiquetadaPor: id,
  });
  return `<section class="bloque" aria-labelledby="${id}"><h2 id="${id}">${escapar(ambito.ambito)}</h2>${rejilla}</section>`;
}

/**
 * `<main class="pantalla">` como la maqueta, con, en este orden:
 * - el enlace `<a class="boton boton--secundario boton--volver" href="<volver>">` con la flecha `<svg class="icono" …
 *   aria-hidden="true">` de la maqueta y el texto «Volver a la corrección» si `desde` es `corregir` y «Volver a la
 *   revisión» si es `nombres`;
 * - `<h1>Todos los iconos</h1>` y, si hay `nombreDelObjetivo`, `<p class="texto-suave">Para «<nombre>».</p>` (escapado);
 * - un `<form method="post" action="/material/iconos">` (`RUTA_DE_VER_TODOS`) con los campos ocultos `dominio`,
 *   `objetivo`, `desde` y, solo si `desde` es `corregir` y el filtro no es `pendientes`, `filtro`; después, por cada ámbito de
 *   `catalogo.ambitos` y en su orden, `<section class="bloque" aria-labelledby="ambito-<n>"><h2 id="ambito-<n>"><ámbito></h2>`
 *   con `rejillaDeIconos({ campo: 'icono', iconos, elegido: catalogo.elegido, nombresDeLosIconos, etiquetadaPor: 'ambito-<n>' })`
 *   (`<n>` es la posición del ámbito, desde 0), y al final `<button class="boton boton--ancho" type="submit">Usar este icono</button>`.
 * Todo texto que viene de fuera, escapado con `escapar`.
 */
export function cuerpoDeVerTodos(vista: VistaDeVerTodos): string {
  const ambitos = vista.catalogo.ambitos.map((ambito, posicion) => bloqueDelAmbito(vista, ambito, posicion)).join('');
  return (
    '<main class="pantalla">' +
    enlaceDeVolver(vista) +
    '<h1>Todos los iconos</h1>' +
    fraseDelObjetivo(vista.nombreDelObjetivo) +
    `<form method="post" action="${RUTA_DE_VER_TODOS}">` +
    camposOcultos(vista) +
    ambitos +
    '<button class="boton boton--ancho" type="submit">Usar este icono</button></form></main>'
  );
}
