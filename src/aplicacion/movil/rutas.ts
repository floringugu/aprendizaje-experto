// El contrato de la nube (Firebase Firestore) entre la app del móvil, el servicio del PC y las reglas de seguridad de
// `firebase/firestore.rules` (MOVI-1). Todo vive bajo `usuarios/{uid}`: las reglas solo dejan pasar al dueño.

import type { ContenidoDominio } from '../comun/contenido.ts';
import {
  BASE_HEXADECIMAL,
  CIFRAS_POR_CANAL,
  DESPLAZAMIENTO_CORTO,
  DESPLAZAMIENTO_LARGO,
  MASCARA_DE_21_BITS,
  MULTIPLICADOR_CRUZADO,
  MULTIPLICADOR_DE_MEZCLA,
  MULTIPLICADOR_DOS,
  MULTIPLICADOR_UNO,
  PALABRA_DE_32_BITS,
  SEMILLA_DOS,
  SEMILLA_UNO,
} from '../../dominio/comun/unidades.ts';

/** El estado de una petición: la app la deja `pendiente`; el servicio la reclama con una transacción (`en_curso`). */
export const ESTADO_PENDIENTE = 'pendiente';
export const ESTADO_EN_CURSO = 'en_curso';
export const ESTADO_HECHA = 'hecha';
export const ESTADO_CON_ERROR = 'error';

/** Los estados que puede tener una petición. */
type EstadoDePeticion =
  typeof ESTADO_PENDIENTE | typeof ESTADO_EN_CURSO | typeof ESTADO_HECHA | typeof ESTADO_CON_ERROR;

/** Un documento de la cola de peticiones (`usuarios/{uid}/peticiones/{id}`); el `id` lo genera la app una sola vez. */
export interface PeticionDeLaNube {
  readonly id: string;
  readonly tipo: string;
  readonly estado: EstadoDePeticion;
  /** Milisegundos desde 1970 en que la app la creó: el servicio las hace de la más antigua a la más nueva. */
  readonly creada: number;
  /**
   * Lo que pide: en corregir, `dominio`, `item`, `respuesta`, `confianza` y `respondida` (`AAAA-MM-DD`); en redactar, `dominio`,
   * `documento`, `desde`, `hasta`, `trozos` (cuántos trozos del PDF subió la app, `0` o ausente si el PC ya tiene el documento) y
   * `huella` (el SHA-256 en hexadecimal de los bytes del PDF entero, `huellaDelPdf`); los trozos van en
   * `…/peticiones/{id}/trozos/{n}`, de `0` a `trozos - 1`, cada uno con el campo `bytes`; en revisar, `dominio`, `item` (la pieza),
   * `decision` (`aprobar`, `descartar`, `corregir` o `deshacer`) y, si corrige, `corregida`.
   */
  readonly campos: Readonly<Record<string, unknown>>;
  /**
   * Lo que el servicio dejó; solo lo escribe el servicio del PC. Si no pudo hacerla, `motivo` (uno de los códigos de abajo) y
   * `texto`, la frase que ve la persona, la misma que la web (MOVI-9.5, MOVI-10.9). Los tipos de cada resultado están en
   * `resultados.ts`. Un rechazo de MATE-2.21 (pedir más páginas de las que caben) llega con `motivo` `hasta` o `desde`, el `campo`
   * que rechazó.
   */
  readonly resultado?: Readonly<Record<string, unknown>>;
}

/** Los tipos de petición que la app deja en la cola. */
export const TIPO_CORREGIR = 'corregir';
export const TIPO_REDACTAR = 'redactar';
export const TIPO_REVISAR = 'revisar';

/** Los motivos con los que el resultado de una petición dice que no pudo hacerse. */
export const MOTIVO_LA_IA_NO_PUDO = 'ia_no_pudo';
export const MOTIVO_TIPO_DESCONOCIDO = 'tipo_desconocido';
export const MOTIVO_SIN_TEXTO = 'sin_texto';
export const MOTIVO_SIN_DOCUMENTO = 'sin_documento';
export const MOTIVO_PIEZA_YA_NO_ESTA = 'pieza_no_encontrada';
/** Una respuesta abierta en blanco: se rechaza sin llamar a la IA (RECU-7.2). */
export const MOTIVO_RESPUESTA_EN_BLANCO = 'respuesta_en_blanco';
/** Una decisión de revisar que no es una de las cuatro, o que no dice sobre qué pieza. */
export const MOTIVO_DECISION = 'decision';
/** El de un rechazo que no trae ni `causa` ni `campo`. */
export const MOTIVO_POR_DEFECTO = 'rechazada';

export const UID_DEL_DUENO = 'dueno-de-prueba';

/** La colección raíz: todo lo del dueño cuelga de `usuarios/{uid}`. */
export const COLECCION_DE_USUARIOS = 'usuarios';
/** El nombre de la subcolección de los trozos de PDF de una petición: `usuarios/{uid}/peticiones/{id}/trozos/{n}`. */
export const SUBCOLECCION_DE_TROZOS = 'trozos';
/** La `version` que lleva el manifiesto de la copia del progreso. */
export const VERSION_DE_LA_COPIA = 1;

/**
 * La copia del progreso: el manifiesto `{version: VERSION_DE_LA_COPIA, trozos: n}` y el `progreso.json` entero partido en los
 * trozos `usuarios/{uid}/copia/trozo-{n}` con `{texto}`, de 0 a n - 1.
 */
export const rutaDelManifiestoDeLaCopia = (uid: string): string => `${COLECCION_DE_USUARIOS}/${uid}/copia/manifiesto`;
export const rutaDeUnTrozoDeLaCopia = (uid: string, n: number): string =>
  `${COLECCION_DE_USUARIOS}/${uid}/copia/trozo-${String(n)}`;
/**
 * El contenido aprobado de un dominio que el servicio publica: el documento es un `MaterialPublicado`.
 */
export const rutaDelMaterial = (uid: string, dominio: string): string =>
  `${COLECCION_DE_USUARIOS}/${uid}/material/${dominio}`;
export const coleccionDePeticiones = (uid: string): string => `${COLECCION_DE_USUARIOS}/${uid}/peticiones`;
export const rutaDeUnaPeticion = (uid: string, id: string): string => `${coleccionDePeticiones(uid)}/${id}`;
/** La colección de los trozos de PDF de una petición de redactar. */
export const coleccionDeTrozos = (uid: string, id: string): string =>
  `${rutaDeUnaPeticion(uid, id)}/${SUBCOLECCION_DE_TROZOS}`;
export const rutaDeUnTrozoDeUnaPeticion = (uid: string, id: string, n: number): string =>
  `${coleccionDeTrozos(uid, id)}/${String(n)}`;
/** Si el documento de esa ruta es un trozo de PDF de una petición. */
export const esUnTrozoDeUnaPeticion = (ruta: string): boolean => ruta.includes(`/${SUBCOLECCION_DE_TROZOS}/`);

/**
 * El documento de `rutaDelMaterial`: el contenido aprobado de un dominio, entero, y su `huella`, que identifica la versión
 * publicada: el servicio solo vuelve a publicar un dominio si la suya no es la publicada. Es la de `huellaDelMaterial`, y no la
 * del PDF de una petición de redactar (esa es un SHA-256 del documento, campo `huella` de la petición).
 */
export interface MaterialPublicado {
  readonly huella: number;
  readonly contenido: ContenidoDominio;
}

/** Un paso de la mezcla final de cyrb53: `propio` se revuelve y se cruza con `otro`. */
function mezclar(propio: number, otro: number): number {
  const revuelto = Math.imul(propio ^ (propio >>> DESPLAZAMIENTO_LARGO), MULTIPLICADOR_DE_MEZCLA);
  return revuelto ^ Math.imul(otro ^ (otro >>> DESPLAZAMIENTO_CORTO), MULTIPLICADOR_CRUZADO);
}

/**
 * La huella de la versión publicada de un contenido: un entero de 53 bits sacado de su JSON, `JSON.stringify(contenido)`, que
 * cambia si cambia cualquier carácter del contenido, aunque su largo no cambie. Es una función pura y no usa `node:`, porque
 * la app del móvil la importa para comparar con la que ya tiene. El mismo contenido da siempre la misma huella.
 */
export function huellaDelMaterial(contenido: ContenidoDominio): number {
  const texto = JSON.stringify(contenido);
  let h1 = SEMILLA_UNO;
  let h2 = SEMILLA_DOS;
  // Por unidades de código UTF-16 (`charCodeAt`), no por caracteres: así la app del móvil y el PC cuentan igual.
  for (let posicion = 0; posicion < texto.length; posicion += 1) {
    const unidad = texto.charCodeAt(posicion);
    h1 = Math.imul(h1 ^ unidad, MULTIPLICADOR_UNO);
    h2 = Math.imul(h2 ^ unidad, MULTIPLICADOR_DOS);
  }
  // La mezcla final reparte cada carácter por todos los bits; `h2` se mezcla ya con el `h1` final.
  h1 = mezclar(h1, h2);
  h2 = mezclar(h2, h1);
  // 21 bits de `h2` y 32 de `h1`: 53 bits, el entero más grande que un número de JavaScript guarda sin perder nada.
  return PALABRA_DE_32_BITS * (MASCARA_DE_21_BITS & h2) + (h1 >>> 0);
}

/**
 * El orden de la cola de la IA (MOVI-2.2): de la más antigua a la más nueva por `creada` y, si empatan, por `id`, porque
 * `Nube.listar` y `Nube.oir` no prometen ningún orden y el empate no puede salir en otro según la nube. Se pasa a `Array.sort`.
 */
export function compararPeticiones(una: PeticionDeLaNube, otra: PeticionDeLaNube): number {
  if (una.creada !== otra.creada) {
    return una.creada - otra.creada;
  }
  // Los `id` se comparan por unidades de código, sin `localeCompare`: el orden no puede cambiar con el idioma del equipo.
  if (una.id === otra.id) {
    return 0;
  }
  return una.id < otra.id ? -1 : 1;
}

/**
 * El SHA-256 de los bytes de un PDF, en hexadecimal: el campo `huella` de la petición de redactar. La app lo calcula al partir el
 * PDF y el servicio lo comprueba contra los trozos juntos, para no redactar de un PDF incompleto. Usa `crypto.subtle`, el global:
 * no importa `node:`, porque la app del móvil importa este fichero.
 */
export async function huellaDelPdf(bytes: Uint8Array): Promise<string> {
  // `slice` copia los bytes a un `ArrayBuffer` propio: `digest` no admite uno compartido (`SharedArrayBuffer`).
  const resumen = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes.slice()));
  // Cada byte son dos cifras hexadecimales, con el cero de la izquierda: `0a`, no `a`.
  return Array.from(resumen, (byte) => byte.toString(BASE_HEXADECIMAL).padStart(CIFRAS_POR_CANAL, '0')).join('');
}

/** 1 MiB: los trozos de un PDF que pasan por la nube miden menos que esto (MOVI-9). */
export { BYTES_POR_MIB } from '../../dominio/comun/unidades.ts';
