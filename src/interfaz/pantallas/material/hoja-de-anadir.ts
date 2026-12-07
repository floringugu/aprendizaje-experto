import { escapar } from '../../render/documento.ts';
import { RUTA_DE_SUBIR } from './vista.ts';

// El botón «Añadir archivos» de Material sin dominio y la hoja `<dialog>` que abre (PANT, `pant-anadir-archivos`). Imita la
// hoja de «Ver fuente» (`hoja-de-fuente.ts`): sin JS, con `closedby="any"`, `command` y `commandfor`.

/** El `id` de la hoja `<dialog>`: el `commandfor` del botón que la abre y del que la cierra apuntan a él. */
export const ID_DE_LA_HOJA_DE_ANADIR = 'hoja-anadir';

/**
 * El botón que abre la hoja:
 * `<button class="boton boton--ancho" type="button" command="show-modal" commandfor="hoja-anadir">Añadir archivos</button>`.
 */
export function botonDeAnadir(): string {
  return `<button class="boton boton--ancho" type="button" command="show-modal" commandfor="${ID_DE_LA_HOJA_DE_ANADIR}">Añadir archivos</button>`;
}

/** El campo de ficheros: varios a la vez (`multiple`), solo los tipos que admite la aplicación y con la pista de los topes. */
function campoDeArchivos(): string {
  return (
    '<div class="campo"><label for="archivos-de-la-hoja">Archivos</label>' +
    '<input id="archivos-de-la-hoja" name="fichero" type="file" accept=".pdf,.pptx,.docx" multiple required ' +
    'aria-describedby="pista-de-la-hoja">' +
    '<p class="texto-suave" id="pista-de-la-hoja">PDF, PPTX o DOCX. Hasta 50 MB cada uno y 200 MB en total.</p></div>'
  );
}

/** El campo del dominio: texto libre con la `<datalist>` de los dominios del índice (cada nombre, escapado). */
function campoDelDominio(dominios: readonly string[]): string {
  const opciones = dominios.map((dominio) => `<option value="${escapar(dominio)}">`).join('');
  return (
    '<div class="campo"><label for="dominio-de-la-hoja">Dominio</label>' +
    '<input id="dominio-de-la-hoja" name="dominio" type="text" list="dominios-de-la-hoja" autocomplete="off" ' +
    'autocapitalize="none" spellcheck="false" required aria-describedby="pista-del-dominio">' +
    `<datalist id="dominios-de-la-hoja">${opciones}</datalist>` +
    '<p class="texto-suave" id="pista-del-dominio">Elige uno o escribe uno nuevo.</p></div>'
  );
}

/**
 * La hoja de añadir, `<dialog class="hoja" id="hoja-anadir" closedby="any" aria-labelledby="titulo-hoja-anadir">`, con,
 * por este orden:
 * 1. `<div class="hoja__asa" aria-hidden="true"></div>` y `<h2 id="titulo-hoja-anadir">Añadir archivos</h2>`;
 * 2. `<form method="post" action="/material/subir" enctype="multipart/form-data">` (`RUTA_DE_SUBIR`) con
 *    - `div.campo` con `label for="archivos-de-la-hoja"` «Archivos», el `input id="archivos-de-la-hoja" name="fichero"
 *      type="file" accept=".pdf,.pptx,.docx" multiple required` (enlazado con `aria-describedby="pista-de-la-hoja"`) y
 *      `<p class="texto-suave" id="pista-de-la-hoja">` con los tipos y los topes (50 MB cada uno y 200 MB en total);
 *    - `div.campo` con `label for="dominio-de-la-hoja"` «Dominio», el `input id="dominio-de-la-hoja" name="dominio"
 *      type="text" list="dominios-de-la-hoja" autocomplete="off" autocapitalize="none" spellcheck="false" required`
 *      (`aria-describedby="pista-del-dominio"`), la `<datalist id="dominios-de-la-hoja">` con una
 *      `<option value="<dominio>">` por cada uno de `dominios` (vacía si no hay ninguno) y
 *      `<p class="texto-suave" id="pista-del-dominio">`;
 *    - `<button class="boton boton--ancho" type="submit">Añadir</button>`;
 * 3. fuera del formulario, hijo directo del `<dialog>`: `<button class="boton boton--secundario boton--ancho"
 *    type="button" command="close" commandfor="hoja-anadir">Cancelar</button>`.
 * Los nombres de dominio van escapados con `escapar`.
 */
export function hojaDeAnadir(dominios: readonly string[]): string {
  const titulo = `titulo-${ID_DE_LA_HOJA_DE_ANADIR}`;
  return (
    `<dialog class="hoja" id="${ID_DE_LA_HOJA_DE_ANADIR}" closedby="any" aria-labelledby="${titulo}">` +
    `<div class="hoja__asa" aria-hidden="true"></div><h2 id="${titulo}">Añadir archivos</h2>` +
    `<form method="post" action="${RUTA_DE_SUBIR}" enctype="multipart/form-data">` +
    campoDeArchivos() +
    campoDelDominio(dominios) +
    '<button class="boton boton--ancho" type="submit">Añadir</button></form>' +
    `<button class="boton boton--secundario boton--ancho" type="button" command="close" commandfor="${ID_DE_LA_HOJA_DE_ANADIR}">Cancelar</button>` +
    '</dialog>'
  );
}
