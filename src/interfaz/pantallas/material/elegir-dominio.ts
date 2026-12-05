import { escapar } from '../../render/documento.ts';
import { RUTA_DE_MATERIAL } from './vista.ts';
import type { VistaDeMaterial } from './vista.ts';

/**
 * El `<main class="pantalla">` de Material sin dominio (decisión 9 de `pant-pantallas-material`): `<h1>Material</h1>` y
 * un solo bloque `<section class="bloque" aria-labelledby="titulo-dominio">` con `<h2 id="titulo-dominio">Dominio</h2>`
 * y, en este orden:
 * - los dominios de `vista.dominios` como una `ul.lista` de `<li><a href="/material?dominio=<encodeURIComponent>">`
 *   con el nombre escapado (`escapar`) dentro del enlace; sin dominios, `<p>Aún no hay ningún dominio con contenido
 *   aprobado.</p>` en su lugar;
 * - un `<form method="get" action="/material">` con un `div.campo` (`campo campo--error` si hay `errorDelDominio`) con el
 *   `label for="dominio"` «Nombre del dominio» y el `input id="dominio" name="dominio" type="text" autocomplete="off"
 *   autocapitalize="none" spellcheck="false" required`. Con `errorDelDominio`, el input lleva además `aria-invalid="true"` y
 *   `aria-describedby="error-dominio"`, y detrás va `<p class="campo__error" id="error-dominio">` con el motivo
 *   escapado. Después, el botón `boton boton--ancho` «Abrir el dominio» (`type="submit"`).
 * Sirve también para abrir un dominio con material pero sin nada aprobado, que no sale en el índice. Sin CSS nuevo.
 * Todo texto de fuera va escapado.
 */
export function cuerpoDeElegirDominio(vista: VistaDeMaterial): string {
  return (
    '<main class="pantalla"><h1>Material</h1>' +
    '<section class="bloque" aria-labelledby="titulo-dominio"><h2 id="titulo-dominio">Dominio</h2>' +
    listaDeDominios(vista.dominios) +
    formularioDelDominio(vista.errorDelDominio) +
    '</section></main>'
  );
}

/** Los dominios del índice como enlaces; el nombre va por `encodeURIComponent` en la URL y escapado en el texto. */
function listaDeDominios(dominios: readonly string[]): string {
  if (dominios.length === 0) {
    return '<p>Aún no hay ningún dominio con contenido aprobado.</p>';
  }
  const enlaces = dominios.map(
    (dominio) =>
      `<li><a href="${RUTA_DE_MATERIAL}?dominio=${encodeURIComponent(dominio)}">${escapar(dominio)}</a></li>`,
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
