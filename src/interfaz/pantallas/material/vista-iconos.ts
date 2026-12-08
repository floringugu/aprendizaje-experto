import type { FiltroRevision } from '../../../aplicacion/mate/revision.ts';

// Lo que comparten las pantallas del nombre y el icono de los objetivos (MATE-10): la ruta de «Ver todos» y su enlace.
// Maquetas: `docs/areas/PANT/maquetas/revision-icono.html` y `revision-icono-todos.html`.

/** «Ver todos»: `GET /material/iconos?dominio=&objetivo=&desde=`; el formulario envía a la misma ruta por `POST`. */
export const RUTA_DE_VER_TODOS = '/material/iconos';

/** La revisión «Nombres e iconos»: `GET /material/nombres?dominio=&objetivo=` (el objetivo abre su fila); el `POST` de la misma ruta guarda una fila. */
export const RUTA_DE_NOMBRES = '/material/nombres';
/** «Aprobar los nombres y los iconos»: `POST /material/nombres/aprobar` con el `dominio`. */
export const RUTA_DE_APROBAR_NOMBRES = '/material/nombres/aprobar';

/**
 * La dirección de la revisión «Nombres e iconos» de un dominio: `/material/nombres?dominio=` con `encodeURIComponent` y, si
 * se da `objetivo`, `&objetivo=<objetivo>` para abrir su fila. Sin escapar para HTML.
 */
export function enlaceDeNombres(dominio: string, objetivo?: string): string {
  const aparte = objetivo === undefined ? '' : `&objetivo=${encodeURIComponent(objetivo)}`;
  return `${RUTA_DE_NOMBRES}?dominio=${encodeURIComponent(dominio)}${aparte}`;
}

/** De qué pantalla se viene a «Ver todos», y a cuál se vuelve y qué caso de uso guarda el icono. */
export type DesdeDondeSeVienen = 'corregir' | 'nombres';

/** De dónde se viene: la pantalla y, si es «Corregir», el filtro de la Revisión a la que se vuelve. */
export interface OrigenDeVerTodos {
  readonly desde: DesdeDondeSeVienen;
  readonly filtro?: FiltroRevision;
}

/**
 * La dirección de «Ver todos» de un objetivo: `/material/iconos?dominio=&objetivo=&desde=` con `encodeURIComponent` y, solo
 * si el origen trae un filtro que no es `pendientes`, `&filtro=<filtro>`. Sin escapar para HTML: el que la ponga en un
 * atributo la escapa.
 */
export function enlaceDeVerTodos(dominio: string, objetivo: string, origen: OrigenDeVerTodos): string {
  const aparte = origen.filtro === undefined || origen.filtro === 'pendientes' ? '' : `&filtro=${origen.filtro}`;
  const base = `${RUTA_DE_VER_TODOS}?dominio=${encodeURIComponent(dominio)}&objetivo=${encodeURIComponent(objetivo)}`;
  return `${base}&desde=${origen.desde}${aparte}`;
}
