import type { InicioSesionEnCurso } from '../../../aplicacion/mate/claude-code.ts';
import { escapar } from '../../render/documento.ts';

// El bloque «Claude Code» de Ajustes (decisión 6 de `pant-pantallas-material`, MATE-8). Maqueta:
// `docs/areas/PANT/maquetas/ajustes.html`. Solo dice si hay una sesión y lo que pide el inicio en marcha: nunca la cuenta
// ni un token (MATE-8.5, MATE-8.7).

/** Con qué tiene que empezar un enlace para pintarlo como enlace. */
const PREFIJO_DEL_ENLACE = 'https://';

export const RUTA_DE_INICIAR_SESION = '/ajustes/iniciar-sesion';
export const RUTA_DE_ENVIAR_CODIGO = '/ajustes/enviar-codigo';
export const RUTA_DE_CANCELAR_SESION = '/ajustes/cancelar-sesion';

/** Lo que pinta el bloque: lo que dice la aplicación y, si el último código se rechazó, su motivo. */
export interface VistaDeClaudeCode {
  readonly sesionIniciada: boolean;
  readonly inicio: InicioSesionEnCurso;
  /** El motivo con el que la aplicación rechazó el último código (el código no se guarda). Solo se pinta con la casilla. */
  readonly rechazoDelCodigo?: string;
}

/**
 * El bloque, como un solo `<section class="bloque" aria-labelledby="titulo-claude">` con dentro `<div id="claude-code"
 * role="status">` (con `data-sondear` solo si `inicio.enMarcha`: el cliente vuelve a pedir la página y lo sustituye
 * mientras lo lleve), que contiene, en este orden:
 * - `<div class="fila">` con `<h2 id="titulo-claude">Claude Code</h2>` y `<span class="marca">` con «Sesión iniciada» si
 *   `sesionIniciada` y, si no, «Sin sesión iniciada»;
 * - `<p class="texto-suave">Redacta los borradores a partir de tu material.</p>`;
 * - según el estado:
 *   - sin inicio en marcha y sin sesión: un `<form method="post" action="RUTA_DE_INICIAR_SESION">` con el botón
 *     `boton boton--ancho` «Iniciar sesión en Claude Code»; con sesión iniciada, nada más;
 *   - con el inicio en marcha: el enlace como `<p id="enlace-claude-code">` con «Abre este enlace para iniciar sesión:» y
 *     `<a href rel="noopener" target="_blank">` con el enlace escapado, solo si empieza por `https://` (si no hay enlace
 *     o no vale, `<p>Esperando el enlace del PC…</p>`);
 *   - con `inicio.pideCodigo`, además, un `<form method="post" action="RUTA_DE_ENVIAR_CODIGO">` con un `div.campo`
 *     (`campo campo--error` si hay `rechazoDelCodigo`) con `label for="codigo"` «Código» y `input id="codigo"
 *     name="codigo" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" required`; con rechazo, el
 *     input lleva `aria-invalid="true"` y `aria-describedby="error-codigo"` y detrás va `<p class="campo__error"
 *     id="error-codigo" role="alert" tabindex="-1">` con el motivo escapado; luego el botón `boton boton--ancho` «Enviar el
 *     código» (`type="submit"`). Nunca lleva `value`: el código no se vuelve a pintar;
 *   - con el inicio en marcha, un `<form method="post" action="RUTA_DE_CANCELAR_SESION">` con el botón `boton
 *     boton--secundario boton--ancho` «Cancelar» (`type="submit"`).
 * Los formularios no usan `action="/ajustes"`: el cliente guarda al cambiar cualquier control de ese. Todo texto de fuera
 * va escapado.
 */
export function cuerpoDelBloqueClaudeCode(vista: VistaDeClaudeCode): string {
  // `data-sondear` solo con el inicio en marcha: sin él, el cliente deja de pedir la página y no sustituye nada.
  const sondear = vista.inicio.enMarcha ? ' data-sondear' : '';
  return (
    '<section class="bloque" aria-labelledby="titulo-claude">' +
    `<div id="claude-code" role="status"${sondear}>` +
    cabecera(vista.sesionIniciada) +
    '<p class="texto-suave">Redacta los borradores a partir de tu material.</p>' +
    seccionDelEstado(vista) +
    '</div></section>'
  );
}

/** El título y la marca: solo dicen si hay una sesión, nunca de quién es (MATE-8.5). */
function cabecera(sesionIniciada: boolean): string {
  const marca = sesionIniciada ? 'Sesión iniciada' : 'Sin sesión iniciada';
  return `<div class="fila"><h2 id="titulo-claude">Claude Code</h2><span class="marca">${marca}</span></div>`;
}

/** Un formulario `POST` de un solo botón, sin campos: el botón es todo lo que hay que enviar. */
function formularioDeUnBoton(ruta: string, clases: string, texto: string): string {
  return `<form method="post" action="${ruta}"><button class="${clases}" type="submit">${texto}</button></form>`;
}

/**
 * Qué viene después del texto, según el estado: con el inicio en marcha, el enlace, la casilla del código si la pide y
 * «Cancelar»; sin él, el botón de iniciar solo si no hay sesión (con sesión iniciada no hay nada que hacer aquí).
 */
function seccionDelEstado({ sesionIniciada, inicio, rechazoDelCodigo }: VistaDeClaudeCode): string {
  if (!inicio.enMarcha) {
    return sesionIniciada
      ? ''
      : formularioDeUnBoton(RUTA_DE_INICIAR_SESION, 'boton boton--ancho', 'Iniciar sesión en Claude Code');
  }
  return (
    parrafoDelEnlace(inicio.enlace) +
    (inicio.pideCodigo ? formularioDelCodigo(rechazoDelCodigo) : '') +
    formularioDeUnBoton(RUTA_DE_CANCELAR_SESION, 'boton boton--secundario boton--ancho', 'Cancelar')
  );
}

/**
 * El enlace como enlace solo si es una URL `https://`: lo que llega del proceso del PC no es de fiar, y un `href` que
 * empezara por otra cosa (`javascript:`…) se ejecutaría al pulsarlo. Escapado, un `"` o un `<` no se salen del atributo.
 */
function parrafoDelEnlace(enlace: string | undefined): string {
  if (enlace?.startsWith(PREFIJO_DEL_ENLACE) !== true) {
    return '<p>Esperando el enlace del PC…</p>';
  }
  const seguro = escapar(enlace);
  return `<p id="enlace-claude-code">Abre este enlace para iniciar sesión: <a href="${seguro}" rel="noopener" target="_blank">${seguro}</a></p>`;
}

/**
 * La casilla del código y su botón. El `input` no lleva nunca `value`: el código no se guarda, así que tampoco se vuelve
 * a pintar tras un rechazo (MATE-8.6). Con rechazo, el motivo va detrás del `input` y este lo señala.
 */
function formularioDelCodigo(motivo: string | undefined): string {
  const conError = motivo !== undefined;
  const atributosDelError = conError ? ' aria-invalid="true" aria-describedby="error-codigo"' : '';
  const parrafoDelError = conError
    ? `<p class="campo__error" id="error-codigo" role="alert" tabindex="-1">${escapar(motivo)}</p>`
    : '';
  return (
    `<form method="post" action="${RUTA_DE_ENVIAR_CODIGO}">` +
    `<div class="${conError ? 'campo campo--error' : 'campo'}"><label for="codigo">Código</label>` +
    `<input id="codigo" name="codigo" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" required${atributosDelError}>` +
    `${parrafoDelError}</div>` +
    '<button class="boton boton--ancho" type="submit">Enviar el código</button></form>'
  );
}
