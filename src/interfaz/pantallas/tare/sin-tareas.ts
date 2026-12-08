import { escapar } from '../../render/documento.ts';
import { marcoDelExamen, rutaDelDominio } from './marco.ts';

// La vista «No quedan tareas por practicar» (`docs/areas/TARE/maquetas/practica/sin-tareas.html`, TARE-1.6). La elige
// `tare-tarea-sin-tareas.ts` cuando `pedirTarea` rechaza con `CAUSA_SIN_TAREAS_POR_PRACTICAR`.

/**
 * `marcoDelExamen('Tarea de práctica', { href: '/', etiqueta: 'Volver a Hoy' }, …)` (`./marco.ts`) con `<section class="bloque
 * bloque--cielo" role="status" aria-labelledby="titulo-sin-tareas">`: `<h2 id="titulo-sin-tareas">No quedan tareas por practicar</h2>`,
 * `<p>Has practicado las <total> tareas de <dominio>. Puedes volver a ver la corrección de las que entregaste.</p>` (con `total` 1:
 * «Has practicado la única tarea de <dominio>.»), `<a class="boton boton--ancho" href="/tareas?dominio=<d>">Ver las tareas
 * practicadas</a>` y `<a class="boton boton--secundario boton--ancho" href="/">Volver a Hoy</a>`. Texto y `href` escapados.
 */
export function cuerpoDeSinTareas(vista: { readonly dominio: string; readonly total: number }): string {
  const dominio = escapar(vista.dominio);
  // Con una sola tarea, «las 1 tareas» sonaría mal: el texto cambia.
  const aviso =
    vista.total === 1
      ? `Has practicado la única tarea de ${dominio}.`
      : `Has practicado las ${String(vista.total)} tareas de ${dominio}. Puedes volver a ver la corrección de las que entregaste.`;
  const contenido =
    '<section class="bloque bloque--cielo" role="status" aria-labelledby="titulo-sin-tareas">' +
    '<h2 id="titulo-sin-tareas">No quedan tareas por practicar</h2>' +
    `<p>${aviso}</p>` +
    // `rutaDelDominio` codifica el dominio para la dirección; `escapar` lo prepara para el atributo HTML.
    `<a class="boton boton--ancho" href="${escapar(rutaDelDominio('/tareas', vista.dominio))}">Ver las tareas practicadas</a>` +
    '<a class="boton boton--secundario boton--ancho" href="/">Volver a Hoy</a>' +
    '</section>';
  return marcoDelExamen('Tarea de práctica', { href: '/', etiqueta: 'Volver a Hoy' }, contenido);
}
