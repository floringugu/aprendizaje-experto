import type { NombresDeLosIconos } from '../../../aplicacion/mate/nombres-e-iconos-tipos.ts';
import { iconoDeObjetivo } from '../../iconos/icono.ts';
import { escapar } from '../../render/documento.ts';

// La rejilla de iconos que comparten la revisión del borrador, la revisión «Nombres e iconos» y «Ver todos» (MATE-10.17 y
// 10.18): un grupo de botones de radio, uno por icono, con el dibujo y el nombre solo para el lector de pantalla. El CSS es
// `.rejilla` y `.rejilla__opcion` de `src/interfaz/publico/estilo/componentes/revision-iconos.css`.

/** Lo que dibuja una rejilla. */
export interface DatosDeLaRejilla {
  /** El `name` de los botones de radio: los de una rejilla forman un grupo. */
  readonly campo: string;
  /** Los ids de los iconos, en su orden. */
  readonly iconos: readonly string[];
  /** El id marcado; si no está en `iconos`, no se marca ninguno. */
  readonly elegido: string;
  readonly nombresDeLosIconos: NombresDeLosIconos;
  /** El `id` del título que nombra el grupo, si la rejilla va sin `<fieldset>` (en «Ver todos», el `<h2>` del ámbito). */
  readonly etiquetadaPor?: string;
}

/**
 * `<div class="rejilla">` con un `<label class="rejilla__opcion">` por cada icono de `iconos`, en su orden:
 * `<input type="radio" name="<campo>" value="<id>"[ checked]>`, el `<svg>` de `iconoDeObjetivo(id)` y
 * `<span class="oculto"><nombre></span>`, con `nombresDeLosIconos[id]` o, si el icono no tiene nombre, el id. Solo el icono
 * `elegido` va `checked`. Con `etiquetadaPor`, el `div` lleva además `role="radiogroup" aria-labelledby="<etiquetadaPor>"`.
 * Todo texto de fuera va escapado.
 */
export function rejillaDeIconos(rejilla: DatosDeLaRejilla): string {
  const grupo =
    rejilla.etiquetadaPor === undefined ? '' : ` role="radiogroup" aria-labelledby="${escapar(rejilla.etiquetadaPor)}"`;
  const opciones = rejilla.iconos.map((id) => opcionDeLaRejilla(id, rejilla)).join('');
  return `<div class="rejilla"${grupo}>${opciones}</div>`;
}

function opcionDeLaRejilla(id: string, rejilla: DatosDeLaRejilla): string {
  const marcado = id === rejilla.elegido ? ' checked' : '';
  const nombre = rejilla.nombresDeLosIconos[id] ?? id;
  return (
    `<label class="rejilla__opcion"><input type="radio" name="${escapar(rejilla.campo)}" value="${escapar(id)}"${marcado}>` +
    `${iconoDeObjetivo(id)}<span class="oculto">${escapar(nombre)}</span></label>`
  );
}
