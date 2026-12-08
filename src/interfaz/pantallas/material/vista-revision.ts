import type { AvisoDeReservados } from '../../../aplicacion/mate/avisos-de-reservados.ts';
import type { FuenteAbierta } from '../../../aplicacion/mate/revision-del-material.ts';
import type { FiltroRevision, Marca } from '../../../aplicacion/mate/revision.ts';
import type { FichaDePieza } from '../../../aplicacion/pant/fichas-del-borrador.ts';

// Lo que comparten la Revisión del material (`../mate-revision.ts`) y sus partes en esta carpeta: las rutas y la vista ya
// reunida, sin la aplicación. Maquetas: `docs/areas/PANT/maquetas/revision.html` y `revision-fuente.html`.

/** La Revisión de un dominio: `GET /material/revision?dominio=<dominio>&filtro=<filtro>`. */
export const RUTA_DE_REVISION = '/material/revision';

/** Las acciones `POST` de la Revisión; los formularios las llevan en su `action`. */
export const RUTA_DE_APROBAR = '/material/revision/aprobar';
export const RUTA_DE_DESCARTAR = '/material/revision/descartar';
export const RUTA_DE_DESHACER = '/material/revision/deshacer';

/** El recurso `GET /material/diagrama?dominio=<dominio>&pieza=<id>`: el SVG del diagrama de una pieza. */
export const RUTA_DEL_DIAGRAMA = '/material/diagrama';

/** Lo que enseña la hoja de «Ver fuente»: la fuente abierta o, si la aplicación la rechaza, su motivo. */
export type FuenteDeLaPieza = ({ readonly ok: true } & FuenteAbierta) | { readonly ok: false; readonly motivo: string };

/** Una pieza pendiente tal como se pinta: su ficha (el texto), sus marcas y, si tiene fuente, lo que dice su hoja. */
export interface PiezaDeRevision {
  readonly ficha: FichaDePieza;
  readonly marcas: readonly Marca[];
  readonly reservado: boolean;
  /** Solo en un objetivo del borrador que ya trae nombre o icono (MATE-10.4): los de un borrador viejo no están. */
  readonly nombre?: string;
  readonly icono?: string;
  /** Solo si la ficha tiene fuente (`tieneFuente`). */
  readonly fuente?: FuenteDeLaPieza;
}

export interface GrupoDeRevision {
  /** El objetivo del que cuelgan las piezas; sin él, es la sección «Tareas». */
  readonly objetivo?: string;
  /** El nombre y el icono de ese objetivo (PANT-14.1): los lleva todo grupo con `objetivo`, y el de tareas no. */
  readonly nombre?: string;
  readonly icono?: string;
  readonly piezas: readonly PiezaDeRevision[];
}

export interface AvisoDeAccion {
  readonly texto: string;
  /** Si el aviso lleva el botón «Deshacer»: solo el de una acción que se hizo. */
  readonly sePuedeDeshacer: boolean;
}

/** Todo lo que hace falta para pintar la Revisión de un dominio. */
export interface VistaDeRevision {
  readonly dominio: string;
  readonly filtro: FiltroRevision;
  readonly grupos: readonly GrupoDeRevision[];
  readonly avisos: readonly AvisoDeReservados[];
  /** El nombre y el icono de los objetivos que solo salen por un aviso, sin grupo (`Revision.nombresDeAvisos`). */
  readonly nombresDeAvisos?: Readonly<Record<string, { readonly nombre: string; readonly icono: string }>>;
  /**
   * Lo que acaba de pasar: «Ítem I7 aprobado.» con «Deshacer» o, si la aplicación rechazó, su motivo sin «Deshacer»; sin
   * él, no hay aviso.
   */
  readonly accion?: AvisoDeAccion;
}
