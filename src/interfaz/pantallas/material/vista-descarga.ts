// Lo que comparten la descarga de lo aprobado (`../mate-descarga.ts`, MATE-9) y Material, que enlaza a ella: las rutas
// y el texto fijo. Está aparte porque ninguno de los dos ficheros puede importar al otro.

/** La página para leer o imprimir: `GET /material/descargar?dominio=<dominio>`. */
export const RUTA_DE_DESCARGAR = '/material/descargar';

/** El fichero de Anki: `GET /material/descargar/anki?dominio=<dominio>`, que el navegador guarda en vez de abrir. */
export const RUTA_DEL_FICHERO_DE_ANKI = '/material/descargar/anki';

/**
 * El SVG de un diagrama del documento: `GET /material/descargar/diagrama?dominio=<dominio>&objetivo=<id>` para el de una
 * instrucción y, con `&ejemplo=<id>` además, el de ese ejemplo resuelto de ese objetivo.
 */
export const RUTA_DEL_DIAGRAMA_DE_DESCARGA = '/material/descargar/diagrama';

/** Lo que dice Material de un dominio cuyo diagnóstico no está terminado, en el sitio de los dos enlaces de descarga. */
export const TEXTO_TRAS_EL_DIAGNOSTICO = 'Se puede descargar después del diagnóstico';

/** Si se puede descargar lo aprobado de un dominio del índice de Material, o por qué no todavía. */
export type DescargaDeUnDominio = 'disponible' | 'tras_el_diagnostico';
