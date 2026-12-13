// El contrato de la nube (Firebase Firestore) entre la app del móvil, el servicio del PC y las reglas de seguridad de
// `firebase/firestore.rules` (MOVI-1). Todo vive bajo `usuarios/{uid}`: las reglas solo dejan pasar al dueño.

/** El estado de una petición: la app la deja `pendiente`; el servicio la reclama con una transacción (`en_curso`). */
export const ESTADO_PENDIENTE = 'pendiente';
export const ESTADO_EN_CURSO = 'en_curso';
export const ESTADO_HECHA = 'hecha';
export const ESTADO_CON_ERROR = 'error';

/** Un documento de la cola de peticiones (`usuarios/{uid}/peticiones/{id}`); el `id` lo genera la app una sola vez. */
export interface PeticionDeLaNube {
  readonly id: string;
  readonly tipo: string;
  readonly estado: string;
  /** Milisegundos desde 1970 en que la app la creó: el servicio las hace de la más antigua a la más nueva. */
  readonly creada: number;
  /**
   * Lo que pide: en corregir, `dominio`, `item`, `respuesta`, `confianza` y `respondida` (`AAAA-MM-DD`); en redactar, `dominio`,
   * `documento`, `desde` y `hasta` (los trozos del PDF van en `…/peticiones/{id}/trozos/{n}`); en revisar, `dominio`, `item` y
   * `decision`.
   */
  readonly campos: Readonly<Record<string, unknown>>;
  /**
   * Lo que el servicio dejó; solo lo escribe el servicio del PC. Si no pudo hacerla, `motivo` (uno de los códigos de abajo) y
   * `texto`, la frase que ve la persona, la misma que la web (MOVI-9.5, MOVI-10.9). En redactar lleva también si el PC ya
   * tiene el documento, el borrador con sus marcas y avisos, y las páginas sin texto (MOVI-9); en revisar, el rechazo de
   * `aplicar` si lo hubo (MOVI-10).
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
export const MOTIVO_PIEZA_YA_NO_ESTA = 'pieza_no_encontrada';

export const UID_DEL_DUENO = 'dueno-de-prueba';

/**
 * La copia del progreso: el manifiesto `{version: 1, trozos: n}` y el `progreso.json` entero partido en los trozos
 * `usuarios/{uid}/copia/trozo-{n}` con `{texto}`, de 0 a n - 1.
 */
export const rutaDeLaCopia = (uid: string): string => `usuarios/${uid}/copia/manifiesto`;
export const rutaDeUnTrozoDeLaCopia = (uid: string, n: number): string => `usuarios/${uid}/copia/trozo-${String(n)}`;
export const rutaDelMaterial = (uid: string, dominio: string): string => `usuarios/${uid}/material/${dominio}`;
export const coleccionDePeticiones = (uid: string): string => `usuarios/${uid}/peticiones`;
export const rutaDeUnaPeticion = (uid: string, id: string): string => `${coleccionDePeticiones(uid)}/${id}`;
export const coleccionDeTrozos = (uid: string, id: string): string => `${rutaDeUnaPeticion(uid, id)}/trozos`;

/** Lo que cabe en un documento de la nube; los trozos de un PDF miden menos (MOVI-9). */
export { BYTES_POR_MIB } from '../../dominio/comun/unidades.ts';
