import type { Resultado } from '../comun/resultado.ts';

// Redactar material desde el móvil (MOVI-9): el PDF se queda en el móvil y pasa por la nube en trozos de menos de 1 MiB
// con la petición de redactar. El servicio del PC lo añade al material del PC, redacta y devuelve el borrador.

export interface PdfDelMovil {
  readonly nombre: string;
  readonly bytes: Uint8Array;
}

/** Lo que pasa al pedir el borrador: sale de la app, o se queda en ella con el aviso de MATE-2.21 (máximo de páginas). */
export type ResultadoDePedirBorrador =
  { readonly pedido: true } | { readonly pedido: false; readonly aviso: 'maximo_de_paginas'; readonly maximo: number };

/** El borrador que volvió al móvil con el resultado de la petición: los objetivos y los ítems que trae. */
export interface BorradorEnElMovil {
  readonly objetivos: readonly { readonly id: string; readonly items: readonly string[] }[];
}

export interface CasosDeRedactarEnElMovil {
  /** La persona elige un PDF: se queda guardado en el móvil. */
  guardarPdfEnElMovil(pdf: PdfDelMovil): void;
  consultarPdfsDelMovil(): readonly string[];
  /**
   * Parte el PDF en trozos y los sube con la petición de redactar, o, si el PC ya tiene el documento, solo el documento y las
   * páginas (MOVI-9.6). Rechaza más de `maximo_paginas_por_borrador` páginas sin salir del móvil (MOVI-9.7).
   */
  pedirBorradorEnElMovil(peticion: {
    readonly dominio: string;
    readonly documento: string;
    readonly desde: number;
    readonly hasta: number;
  }): Promise<Resultado<ResultadoDePedirBorrador>>;
  /** El borrador que trajo el resultado de la petición de redactar, o `undefined` si aún no volvió. */
  consultarBorradorDelMovil(peticion: { readonly dominio: string }): BorradorEnElMovil | undefined;
}
