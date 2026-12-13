// El puerto de la nube: lo mínimo de Firestore que usan la app del móvil y el servicio del PC. La app lo recibe ya con la
// cuenta del dueño dentro (el inicio de sesión de Google es de la capa del móvil); el servicio, con la cuenta de servicio.

/** Un documento: su ruta completa y sus campos. */
export interface DocumentoDeLaNube {
  readonly ruta: string;
  readonly campos: Readonly<Record<string, unknown>>;
}

/** Un cambio de un lote: poner los campos en la ruta o, sin campos, borrar el documento. */
export interface CambioEnLaNube {
  readonly ruta: string;
  readonly campos?: Readonly<Record<string, unknown>>;
}

/**
 * `confirmado`: la nube lo recibió. `en cola`: no había conexión y el lote espera en el cliente; sale una sola vez al
 * volver la conexión (MOVI-2.4, MOVI-5.7).
 */
export type ResultadoDeEscribir = 'confirmado' | 'en cola';

export interface Nube {
  conectada(): boolean;
  leer(ruta: string): Promise<DocumentoDeLaNube | undefined>;
  /** Los documentos de la colección, en cualquier orden: quien necesite uno lo ordena (las peticiones, por `creada`). */
  listar(coleccion: string): Promise<readonly DocumentoDeLaNube[]>;
  /** El lote entero o nada: un corte a mitad no deja nada a medias (MOVI-5.5). */
  escribir(cambios: readonly CambioEnLaNube[]): Promise<ResultadoDeEscribir>;
  /** Transacción: si el campo `estado` del documento es `de`, lo pone en `a` y devuelve `true` (el servicio reclama una petición). */
  reclamar(ruta: string, estado: { readonly de: string; readonly a: string }): Promise<boolean>;
  /** Avisa de cada cambio en la colección, también de lo que ya había, en cualquier orden; devuelve la función que deja de oír. */
  oir(coleccion: string, oyente: (documentos: readonly DocumentoDeLaNube[]) => void): () => void;
}
