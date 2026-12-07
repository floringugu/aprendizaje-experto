import { escapar } from '../../render/documento.ts';
import { RUTA_DE_DESCARGAR, RUTA_DEL_FICHERO_DE_ANKI, TEXTO_TRAS_EL_DIAGNOSTICO } from './vista-descarga.ts';
import { botonDeAnadir, hojaDeAnadir } from './hoja-de-anadir.ts';
import { RUTA_DE_MATERIAL } from './vista.ts';
import type { VistaDeMaterial } from './vista.ts';

/**
 * El `<main class="pantalla">` de Material sin dominio (decisión 9 de `pant-pantallas-material`): `<h1>Material</h1>`,
 * con `vista.avisoDeSubida` el aviso `<div class="bloque bloque--limon" id="aviso-de-subida" role="status"
 * tabindex="-1"><p>…</p></div>` con el texto escapado (`escapar`) y, si no, nada; después, `botonDeAnadir()` («Añadir
 * archivos», que abre la hoja `#hoja-anadir`), un solo bloque `<section class="bloque" aria-labelledby="titulo-dominio">`
 * con `<h2 id="titulo-dominio">Dominio</h2>` y, tras el bloque y al final del `<main>`, `hojaDeAnadir(vista.dominios)`.
 * La hoja es lo único que sube ficheros desde esta página (`POST` a `RUTA_DE_SUBIR`, con `fichero` y `dominio`); sus ids
 * (`hoja-anadir`, `titulo-hoja-anadir`, `archivos-de-la-hoja`, `dominio-de-la-hoja`, `dominios-de-la-hoja`,
 * `pista-de-la-hoja`, `pista-del-dominio`) no chocan con `dominio` ni `titulo-dominio` del bloque. El bloque lleva, en este orden:
 * - los dominios de `vista.dominios` como una `ul.lista` de `<li><a href="/material?dominio=<encodeURIComponent>">`
 *   con el nombre escapado (`escapar`) dentro del enlace y, detrás, lo que dice `descargasDe` (MATE-9); sin dominios, `<p>Aún no hay ningún dominio con contenido
 *   aprobado.</p>` en su lugar;
 * - un `<form method="get" action="/material">` con un `div.campo` (`campo campo--error` si hay `errorDelDominio`) con el
 *   `label for="dominio"` «Nombre del dominio» y el `input id="dominio" name="dominio" type="text" autocomplete="off"
 *   autocapitalize="none" spellcheck="false" required`. Con `errorDelDominio`, el input lleva además `aria-invalid="true"` y
 *   `aria-describedby="error-dominio"`, y detrás va `<p class="campo__error" id="error-dominio">` con el motivo
 *   escapado. Después, el botón `boton boton--ancho` «Abrir el dominio» (`type="submit"`).
 * Sirve también para abrir un dominio con material pero sin nada aprobado, que no sale en el índice. Lo único de CSS nuevo
 * son las `.descargas` de `hoja-dialogo.css`.
 * Todo texto de fuera va escapado.
 */
export function cuerpoDeElegirDominio(vista: VistaDeMaterial): string {
  return (
    '<main class="pantalla"><h1>Material</h1>' +
    avisoDeSubida(vista.avisoDeSubida) +
    botonDeAnadir() +
    '<section class="bloque" aria-labelledby="titulo-dominio"><h2 id="titulo-dominio">Dominio</h2>' +
    listaDeDominios(vista) +
    formularioDelDominio(vista.errorDelDominio) +
    '</section>' +
    hojaDeAnadir(vista.dominios) +
    '</main>'
  );
}

/** El aviso de una subida que no ha añadido nada; recibe el foco al redirigir a `#aviso-de-subida`. */
function avisoDeSubida(texto: string | undefined): string {
  return texto === undefined
    ? ''
    : `<div class="bloque bloque--limon" id="aviso-de-subida" role="status" tabindex="-1"><p>${escapar(texto)}</p></div>`;
}

/**
 * Lo que sigue al nombre de un dominio (MATE-9): con la descarga disponible, `div.descargas` con dos enlaces
 * `boton boton--secundario`, «Descargar para leer» (la página, `RUTA_DE_DESCARGAR`) y «Descargar para Anki» (el fichero,
 * `RUTA_DEL_FICHERO_DE_ANKI`, con `download`); si el diagnóstico no está terminado, `<p class="descargas">` con
 * `TEXTO_TRAS_EL_DIAGNOSTICO`; y si la vista no dice nada del dominio, nada.
 */
function descargasDe(dominio: string, descarga: VistaDeMaterial['descargas']): string {
  const estado = descarga?.get(dominio);
  if (estado === 'tras_el_diagnostico') {
    return `<p class="descargas">${TEXTO_TRAS_EL_DIAGNOSTICO}</p>`;
  }
  if (estado === undefined) {
    return '';
  }
  const consulta = `?dominio=${encodeURIComponent(dominio)}`;
  return (
    '<div class="descargas">' +
    `<a class="boton boton--secundario" href="${RUTA_DE_DESCARGAR}${consulta}">Descargar para leer</a>` +
    `<a class="boton boton--secundario" href="${RUTA_DEL_FICHERO_DE_ANKI}${consulta}" download>Descargar para Anki</a></div>`
  );
}

/** Los dominios del índice como enlaces; el nombre va por `encodeURIComponent` en la URL y escapado en el texto. */
function listaDeDominios({ dominios, descargas }: VistaDeMaterial): string {
  if (dominios.length === 0) {
    return '<p>Aún no hay ningún dominio con contenido aprobado.</p>';
  }
  const enlaces = dominios.map(
    (dominio) =>
      `<li><a href="${RUTA_DE_MATERIAL}?dominio=${encodeURIComponent(dominio)}">${escapar(dominio)}</a>` +
      `${descargasDe(dominio, descargas)}</li>`,
  );
  return `<ul class="lista">${enlaces.join('')}</ul>`;
}

/** El formulario `GET` para escribir el nombre; con un motivo, marca el campo como erróneo y lo enlaza para lectores de pantalla. */
function formularioDelDominio(error: string | undefined): string {
  const conError = error !== undefined;
  const atributosDeError = conError ? ' aria-invalid="true" aria-describedby="error-dominio"' : '';
  const motivo = conError ? `<p class="campo__error" id="error-dominio">${escapar(error)}</p>` : '';
  return (
    `<form method="get" action="${RUTA_DE_MATERIAL}">` +
    `<div class="${conError ? 'campo campo--error' : 'campo'}">` +
    '<label for="dominio">Nombre del dominio</label>' +
    '<input id="dominio" name="dominio" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" required' +
    `${atributosDeError}>` +
    `${motivo}</div>` +
    '<button class="boton boton--ancho" type="submit">Abrir el dominio</button></form>'
  );
}
