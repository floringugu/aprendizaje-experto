import type { Aplicacion } from '../../aplicacion/comun/aplicacion.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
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
   * Los ficheros de un formulario `multipart/form-data`, por el nombre de su campo (`<input type="file" name="fichero">`).
   * Solo lo trae un `POST` de ese tipo; un campo de fichero sin fichero elegido no aparece (ticket
   * `pant-pantallas-material`, «Material y lo que tarda en el PC» de `docs/areas/PANT.md`).
   */
  readonly archivos?: ReadonlyMap<string, ArchivoSubido>;
}

/** Un fichero que sube la persona: su nombre tal como lo manda el navegador (sin validar) y sus bytes. */
export interface ArchivoSubido {
  readonly nombre: string;
  readonly bytes: Uint8Array;
}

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

export interface PantallaWeb {
  /** La ruta `GET`, como `/` o `/ajustes`; no la comparte con ninguna otra pantalla ni acción. */
  readonly ruta: string;
  /** La página; si la aplicación rechaza, el servidor contesta 404 sin datos. */
  pagina(peticion: PeticionDePantalla): Resultado<Pagina>;
  /** Las acciones `POST`, por ruta. */
  readonly acciones?: Readonly<Record<string, AccionDePantalla>>;
}
