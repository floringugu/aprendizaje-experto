import { APARTADO_DEL_AVISO } from '../../aplicacion/pant/aviso.ts';
import { escapar } from './documento.ts';

// El bloque «Qué es esta aplicación» (PANT-9): el mismo en el aviso de Hoy y en el apartado de Ajustes, para que el texto salga
// de un solo sitio. Maqueta: `docs/areas/PANT/maquetas/hoy.html` y `ajustes.html`.

/**
 * `<section class="bloque" aria-labelledby="titulo-aviso">` con `<h2 id="titulo-aviso">` y `APARTADO_DEL_AVISO`, y `<p>`
 * con `texto` escapado (`escapar`, de `documento.ts`). Sin botón: no hay nada que aceptar. Un solo bloque por página, así que
 * el `id` no se repite.
 */
export function cuerpoDelBloqueDelAviso(texto: string): string {
  return (
    '<section class="bloque" aria-labelledby="titulo-aviso">' +
    `<h2 id="titulo-aviso">${APARTADO_DEL_AVISO}</h2><p>${escapar(texto)}</p></section>`
  );
}
