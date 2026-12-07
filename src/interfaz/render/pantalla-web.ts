import type { Aplicacion } from '../../aplicacion/comun/aplicacion.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import { BYTES_MAXIMOS_DESCARGA_WEB } from '../../dominio/comun/unidades.ts';
import type { Pestana } from './documento.ts';

// Lo que exporta cada fichero de `src/interfaz/pantallas/` como `pantalla` (PANT, «Una pantalla por fichero»).
// El servidor no sabe de qué va cada pantalla: comprueba el dispositivo, pide la página y la envuelve en el
// documento con el tema de las preferencias.

/** Lo que recibe una pantalla, con el dispositivo ya comprobado: está emparejado. */
export interface PeticionDePantalla {
  readonly aplicacion: Aplicacion;
  readonly dispositivo: string;
  /** La consulta de la URL (`?dominio=…`) en un `GET`, o el cuerpo del formulario en un `POST`. */
  readonly parametros: URLSearchParams;
  /**
   * Los ficheros de un formulario `multipart/form-data`, por el nombre de su campo (`<input type="file" name="fichero"
   * multiple>`): todos los de ese campo, en el orden en que llegaron. Solo lo trae un `POST` de ese tipo; un campo de
   * fichero sin fichero elegido no aparece (ticket `pant-pantallas-material`, «Material y lo que tarda en el PC» de
   * `docs/areas/PANT.md`; varios por campo, ticket `pant-anadir-archivos`).
   */
  readonly archivos?: ReadonlyMap<string, readonly ArchivoSubido[]>;
  /**
   * `true` si el `POST` era un multipart que pasa de `BYTES_MAXIMOS_DE_UNA_SUBIDA` (más el margen del envoltorio): el
   * servidor lo ha leído entero para poder contestar, pero no lo guarda, y la acción recibe `parametros` y `archivos`
   * vacíos. Solo lo trae ese caso (en los demás, el campo no existe). Una acción que no sabe qué decir de él trata la
   * petición como un formulario vacío.
   */
  readonly subidaDemasiadoGrande?: true;
}

/** Un fichero que sube la persona: su nombre tal como lo manda el navegador (sin validar) y sus bytes. */
export interface ArchivoSubido {
  readonly nombre: string;
  readonly bytes: Uint8Array;
}

/** Las descargas que caben en una subida entera. */
const DESCARGAS_POR_SUBIDA = Number('4');

/** Lo más que admite una subida entera (todos los ficheros de un `POST` multipart): 200 MiB, cuatro descargas. */
export const BYTES_MAXIMOS_DE_UNA_SUBIDA = DESCARGAS_POR_SUBIDA * BYTES_MAXIMOS_DESCARGA_WEB;

/** Una página ya convertida en HTML, sin el documento: lo pone `documento`. */
export interface Pagina {
  /** El `<title>`, sin escapar. */
  readonly titulo: string;
  /** El HTML del `<body>`: el `<main>` y lo que vaya fuera de él (la banda de feedback). */
  readonly cuerpo: string;
  /** La pestaña marcada en la barra Hoy · Material · Ajustes; sin ella, la página no lleva barra. */
  readonly pestana?: Pestana;
  /**
   * Si la página precarga la siguiente: el servidor le añade la cabecera `Speculation-Rules` con la regla de
   * `/reglas/precarga.json`, que prerenderiza los enlaces con `data-precarga` (decisión 4 de `pant-pantallas`).
   */
  readonly precarga?: true;
}

/**
 * Una acción `POST` de la pantalla: hace lo que pide el formulario con la aplicación y devuelve la ruta a la
 * que se redirige después (303). Puede ser asíncrona (añadir material lo es); el servidor espera su ruta, pero no
 * lo que la acción deje en marcha sin esperarlo (la redacción del borrador, decisión 6 de
 * `pant-pantallas-material`).
 */
export type AccionDePantalla = (peticion: PeticionDePantalla) => string | Promise<string>;

/**
 * Un recurso que la página pide aparte y que no es HTML: el SVG de un diagrama (decisión 8 de
 * `pant-pantallas-material`) y el fichero de Anki de la descarga (MATE-9). `tipo` es el `Content-Type` y `cuerpo` lo que
 * se envía tal cual. El servidor lo sirve con `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline';
 * sandbox` y `nosniff`: pintado como `<img>` el navegador no ejecuta nada de él y, abierto directamente, tampoco.
 */
export interface Recurso {
  readonly tipo: string;
  readonly cuerpo: string;
  /**
   * El nombre con el que el navegador guarda el recurso en lugar de abrirlo (`Content-Disposition: attachment`). Sin
   * comillas, barras ni saltos de línea: va tal cual en la cabecera.
   */
  readonly adjunto?: string;
}

/** Cómo se saca un recurso de la petición; si la aplicación rechaza, el servidor contesta 404 sin datos. */
export type RecursoDePantalla = (peticion: PeticionDePantalla) => Resultado<Recurso>;

export interface PantallaWeb {
  /** La ruta `GET`, como `/` o `/ajustes`; no la comparte con ninguna otra pantalla ni acción. */
  readonly ruta: string;
  /**
   * La página; si la aplicación rechaza, el servidor contesta 404 sin datos. Puede esperar a la aplicación (Ajustes
   * sondea el inicio de sesión de Claude Code): el servidor la espera con `await`, y una pantalla que no espera
   * devuelve el resultado sin más.
   */
  pagina(peticion: PeticionDePantalla): Resultado<Pagina> | Promise<Resultado<Pagina>>;
  /** Las acciones `POST`, por ruta. */
  readonly acciones?: Readonly<Record<string, AccionDePantalla>>;
  /**
   * Los recursos `GET` de la pantalla, por ruta (`/material/diagrama`): con el mismo filtro de dispositivo que la
   * página. No los comparte con ninguna otra pantalla, acción ni ruta estática.
   */
  readonly recursos?: Readonly<Record<string, RecursoDePantalla>>;
}
