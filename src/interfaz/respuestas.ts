import { constants } from 'node:http2';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { EstaticoServido } from './estaticos.ts';
import type { Recurso } from './render/pantalla-web.ts';

// Cómo contesta el servidor (PANT, «El servidor»): las cabeceras de toda respuesta y las respuestas fijas, que no
// llevan nada del progreso.

const {
  HTTP_STATUS_FORBIDDEN,
  HTTP_STATUS_INTERNAL_SERVER_ERROR,
  HTTP_STATUS_METHOD_NOT_ALLOWED,
  HTTP_STATUS_MISDIRECTED_REQUEST,
  HTTP_STATUS_MOVED_PERMANENTLY,
  HTTP_STATUS_NOT_FOUND,
  HTTP_STATUS_OK,
  HTTP_STATUS_SEE_OTHER,
} = constants;

const TEXTO = 'text/plain; charset=utf-8';
const HTML = 'text/html; charset=utf-8';
const MANIFIESTO = 'application/manifest+json';

/** Las cabeceras de seguridad de cada respuesta, también las de error. */
const CABECERAS_DE_SEGURIDAD: Readonly<Record<string, string>> = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'self'",
};

/** Un año en segundos (31 536 000), lo máximo que los navegadores respetan; `immutable` evita que revaliden. */
const CACHE_DE_UN_ANO = 'public, max-age=31536000, immutable';

/** Lo que dice el 403 sin emparejar: igual para toda página y acción, y sin datos. */
export const FRASE_SIN_EMPAREJAR = 'Este móvil no está emparejado: abre /emparejar en el PC y lee el QR.';

export const FRASE_CLAVE_QUE_NO_VALE = 'Esta clave no vale: abre otro QR en el PC';

/** `Max-Age` de la cookie del dispositivo: un año, en segundos. */
const SEGUNDOS_DE_UN_ANIO = '31536000';

/** El `Set-Cookie` del dispositivo emparejado; con `seguro` (hay origen HTTPS), también `Secure`. */
export function cookieDelDispositivo(token: string, seguro: boolean): string {
  return `dispositivo=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SEGUNDOS_DE_UN_ANIO}${seguro ? '; Secure' : ''}`;
}

/** El cookie `dispositivo` de la petición, o `undefined` si no lo trae. */
export function dispositivoDeLaPeticion(peticion: IncomingMessage): string | undefined {
  const cookies = (peticion.headers.cookie ?? '').split(';');
  for (const cookie of cookies) {
    const [nombre, ...resto] = cookie.trim().split('=');
    if (nombre === 'dispositivo' && resto.length > 0) {
      return resto.join('=');
    }
  }
  return undefined;
}

/** Pone las cabeceras de seguridad. Se llama una vez, al recibir la petición, antes de saber qué se contesta. */
export function ponerCabecerasDeSeguridad(respuesta: ServerResponse): void {
  for (const [nombre, valor] of Object.entries(CABECERAS_DE_SEGURIDAD)) {
    respuesta.setHeader(nombre, valor);
  }
}

interface Contenido {
  readonly estado: number;
  readonly tipo: string;
  readonly cuerpo: string | Buffer;
}

function enviar(respuesta: ServerResponse, contenido: Contenido): void {
  respuesta.statusCode = contenido.estado;
  respuesta.setHeader('Content-Type', contenido.tipo);
  respuesta.end(contenido.cuerpo);
}

export function enviarHtml(respuesta: ServerResponse, html: string): void {
  enviar(respuesta, { estado: HTTP_STATUS_OK, tipo: HTML, cuerpo: html });
}

/**
 * Un estático. Con `versionado` (pedido bajo `/v/<huella>/`), el navegador lo guarda un año y no lo vuelve a pedir:
 * `Cache-Control: public, max-age=31536000, immutable` en lugar del `no-store` de siempre. Sin él, `no-store`.
 */
export function enviarEstatico(respuesta: ServerResponse, { tipo, cuerpo, versionado }: EstaticoServido): void {
  if (versionado) {
    // Sustituye el `no-store` que `ponerCabecerasDeSeguridad` puso al recibir la petición.
    respuesta.setHeader('Cache-Control', CACHE_DE_UN_ANO);
  }
  enviar(respuesta, { estado: HTTP_STATUS_OK, tipo, cuerpo });
}

/** El manifiesto de la app instalable: 200 con `application/manifest+json` y el `no-store` de siempre (la huella va dentro). */
export function enviarManifiesto(respuesta: ServerResponse, json: string): void {
  enviar(respuesta, { estado: HTTP_STATUS_OK, tipo: MANIFIESTO, cuerpo: json });
}

/**
 * Un recurso de pantalla que no es nuestro HTML (el SVG de un diagrama, escrito por la IA a partir de material de fuera,
 * o el fichero de Anki, que lleva texto de esa misma IA): la política de contenido lo deja sin nada (ni scripts, ni cargas
 * de fuera, ni formularios) y en una caja aparte. Con `adjunto`, el navegador lo guarda con ese nombre en vez de abrirlo.
 */
export function enviarRecurso(respuesta: ServerResponse, recurso: Recurso): void {
  respuesta.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
  if (recurso.adjunto !== undefined) {
    respuesta.setHeader('Content-Disposition', `attachment; filename="${recurso.adjunto}"`);
  }
  enviar(respuesta, { estado: HTTP_STATUS_OK, tipo: recurso.tipo, cuerpo: recurso.cuerpo });
}

/** 403 con una frase que no dice nada del progreso. */
export function enviarProhibido(respuesta: ServerResponse, frase: string): void {
  enviar(respuesta, { estado: HTTP_STATUS_FORBIDDEN, tipo: TEXTO, cuerpo: frase });
}

/** 403 con la página de los pasos para emparejar: la que ve el móvil sin emparejar al abrir una pantalla. Sin datos. */
export function enviarProhibidoConPagina(respuesta: ServerResponse, html: string): void {
  enviar(respuesta, { estado: HTTP_STATUS_FORBIDDEN, tipo: HTML, cuerpo: html });
}

/** 421: el `Host` no es de este servidor (*DNS rebinding*). */
export function enviarHostNoPermitido(respuesta: ServerResponse): void {
  enviar(respuesta, { estado: HTTP_STATUS_MISDIRECTED_REQUEST, tipo: TEXTO, cuerpo: 'Host no permitido.' });
}

export function enviarNoEncontrado(respuesta: ServerResponse): void {
  enviar(respuesta, { estado: HTTP_STATUS_NOT_FOUND, tipo: TEXTO, cuerpo: 'No hay nada aquí.' });
}

/** 500 sin detalle: un error no previsto no cuenta nada de dentro. */
export function enviarFallo(respuesta: ServerResponse): void {
  if (respuesta.headersSent) {
    respuesta.destroy();
    return;
  }
  enviar(respuesta, { estado: HTTP_STATUS_INTERNAL_SERVER_ERROR, tipo: TEXTO, cuerpo: 'Ha fallado el servidor.' });
}

export function enviarMetodoNoPermitido(respuesta: ServerResponse): void {
  enviar(respuesta, { estado: HTTP_STATUS_METHOD_NOT_ALLOWED, tipo: TEXTO, cuerpo: 'Método no permitido.' });
}

/** Una redirección sin cuerpo: el `estado` (303 o 301) y la cabecera `Location`. */
function enviarRedireccion(respuesta: ServerResponse, estado: number, destino: string): void {
  respuesta.setHeader('Location', destino);
  enviar(respuesta, { estado, tipo: TEXTO, cuerpo: '' });
}

/** 303 a `destino`, con las cabeceras que se pasen (la cookie del dispositivo). */
export function redirigir(
  respuesta: ServerResponse,
  destino: string,
  cabeceras: Readonly<Record<string, string>> = {},
): void {
  for (const [nombre, valor] of Object.entries(cabeceras)) {
    respuesta.setHeader(nombre, valor);
  }
  enviarRedireccion(respuesta, HTTP_STATUS_SEE_OTHER, destino);
}

/**
 * 301 a `destino`, sin cuerpo: la dirección vieja lleva a la del origen HTTPS (`pant-pantalla-completa`). Va con el
 * `no-store` de siempre, así que el navegador no recuerda el salto y, si `ORIGEN` se quita, la dirección vieja vuelve a servir.
 */
export function redirigirParaSiempre(respuesta: ServerResponse, destino: string): void {
  enviarRedireccion(respuesta, HTTP_STATUS_MOVED_PERMANENTLY, destino);
}
