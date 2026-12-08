import type { FiltroRevision } from '../../../aplicacion/mate/revision.ts';
import type { Pendiente } from '../../../aplicacion/mate/mesa.ts';
import type { RejillaDeIconos } from '../../../aplicacion/mate/nombres-e-iconos-tipos.ts';
import type { ValoresDelFormulario } from './formulario-de-correccion.ts';

// Lo que comparten Corregir una pieza (`../mate-corregir.ts`) y su cuerpo (`cuerpo-de-corregir.ts`): la ruta y la vista ya
// reunida, sin la aplicación. Decisión 10 de `pant-pantallas-material`.

/** Corregir una pieza del borrador: `GET /material/corregir?dominio=&pieza=&filtro=`; el formulario envía a la misma ruta por `POST`. */
export const RUTA_DE_CORREGIR = '/material/corregir';

/** Por qué se rechazó la corrección: el motivo de la aplicación y el campo del formulario junto al que se enseña. */
export interface RechazoDeLaCorreccion {
  /** El `name` del control (`texto`, `feedback`, `valor`…); sin él, el motivo va arriba, sin campo. */
  readonly control?: string;
  readonly motivo: string;
}

/** Todo lo que hace falta para pintar el formulario de Corregir una pieza. */
export interface VistaDeCorregir {
  readonly dominio: string;
  /** El filtro de la Revisión de la que se viene: a él se vuelve al guardar o cancelar. */
  readonly filtro: FiltroRevision;
  /** La pieza que se corrige, tal como está en el borrador: de ella salen el tipo, el id y qué campos hay. */
  readonly pendiente: Pendiente;
  /** Lo que lleva cada campo: los de la pieza al abrir, o lo que escribió la persona si la corrección se rechazó. */
  readonly valores: ValoresDelFormulario;
  /**
   * Solo en un objetivo con icono (MATE-10.17): los sugeridos y el nombre de cada icono para su rejilla. Sin ella, el
   * formulario ofrece solo el icono que tiene.
   */
  readonly rejilla?: RejillaDeIconos;
  /** Solo si la corrección se rechazó. */
  readonly rechazo?: RechazoDeLaCorreccion;
}

/**
 * La dirección del formulario de corregir una pieza: `/material/corregir?dominio=&pieza=&filtro=`, con `encodeURIComponent` y
 * el `filtro` solo si no es `pendientes`. Sin escapar para HTML: el que la ponga en un atributo la escapa.
 */
export function enlaceDeCorregir(dominio: string, pieza: string, filtro: FiltroRevision): string {
  const aparte = filtro === 'pendientes' ? '' : `&filtro=${filtro}`;
  return `${RUTA_DE_CORREGIR}?dominio=${encodeURIComponent(dominio)}&pieza=${encodeURIComponent(pieza)}${aparte}`;
}
