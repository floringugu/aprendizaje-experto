import { escapar } from '../../render/documento.ts';
import type { FuenteDeLaPieza } from './vista-revision.ts';

// La hoja de «Ver fuente» de una pieza (`maquetas/revision-fuente.html`), como `<dialog>` (decisión 5 de
// `pant-pantallas-material`; su CSS está en `src/interfaz/publico/hoja-dialogo.css`).

/** El `id` de la hoja de la pieza `id`: `fuente-<id>`, con el id de la pieza escapado con `escapar`. */
export function idDeLaHoja(id: string): string {
  return `fuente-${escapar(id)}`;
}

/**
 * La cita con el fragmento marcado. Se parte por la primera aparición del fragmento; si no está en el texto (el
 * marcador de la aplicación ya lo avisa con «Cita no encontrada»), se enseña el texto entero y el fragmento aparte.
 * Cada trozo se escapa por separado: escapar el conjunto movería las posiciones de la búsqueda.
 */
function citaConMarca(texto: string, fragmento: string): string {
  const posicion = texto.indexOf(fragmento);
  if (posicion === -1) {
    return `${escapar(texto)}<mark>${escapar(fragmento)}</mark>`;
  }
  const antes = texto.slice(0, posicion);
  const despues = texto.slice(posicion + fragmento.length);
  return `${escapar(antes)}<mark>${escapar(fragmento)}</mark>${escapar(despues)}`;
}

/** Lo que va entre el título y el botón: la fuente abierta o, si la aplicación la rechazó, solo su motivo. */
function contenidoDeLaHoja(fuente: FuenteDeLaPieza): string {
  if (!fuente.ok) {
    return `<p>${escapar(fuente.motivo)}</p>`;
  }
  return (
    `<p class="texto-suave">«${escapar(fuente.documento)}», ${escapar(fuente.lugar)}</p>` +
    `<blockquote class="cita"><p>${citaConMarca(fuente.texto, fuente.fragmento)}</p></blockquote>`
  );
}

/**
 * La hoja de la pieza `id`, `<dialog class="hoja" id="<idDeLaHoja>" closedby="any" aria-labelledby="titulo-<idDeLaHoja>">`,
 * con, por este orden:
 * 1. `<div class="hoja__asa" aria-hidden="true"></div>` y `<h2 id="titulo-<idDeLaHoja>">Fuente de <id></h2>`;
 * 2. con la fuente abierta (`ok`): `<p class="texto-suave">«<documento>», <lugar></p>` y
 *    `<blockquote class="cita"><p>…</p></blockquote>`, con el `texto` partido por la PRIMERA aparición del `fragmento`
 *    (`antes<mark>fragmento</mark>después`; si el fragmento no está en el texto, el texto entero y luego el fragmento
 *    en `<mark>`). Todo escapado con `escapar`;
 * 3. con un rechazo: `<p>` con el `motivo`, escapado, y nada más;
 * 4. `<button class="boton boton--ancho" type="button" command="close" commandfor="<idDeLaHoja>">Cerrar</button>`.
 */
export function hojaDeFuente(id: string, fuente: FuenteDeLaPieza): string {
  const hoja = idDeLaHoja(id);
  return (
    `<dialog class="hoja" id="${hoja}" closedby="any" aria-labelledby="titulo-${hoja}">` +
    `<div class="hoja__asa" aria-hidden="true"></div><h2 id="titulo-${hoja}">Fuente de ${escapar(id)}</h2>` +
    contenidoDeLaHoja(fuente) +
    `<button class="boton boton--ancho" type="button" command="close" commandfor="${hoja}">Cerrar</button></dialog>`
  );
}
