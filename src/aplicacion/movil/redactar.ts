import type { Resultado } from '../comun/resultado.ts';
import type { ObjetivoConItems } from './movil.ts';

// Redactar material desde el móvil (MOVI-9): el PDF se queda en el móvil y pasa por la nube en trozos de menos de 1 MiB
// con la petición de redactar. El servicio del PC lo añade al material del PC, redacta y devuelve el borrador.

interface PdfDelMovil {
  readonly nombre: string;
  readonly bytes: Uint8Array;
}

/** El borrador que volvió al móvil con el resultado de la petición: los objetivos y los ítems que trae. */
interface BorradorEnElMovil {
  readonly objetivos: readonly ObjetivoConItems[];
}

export interface CasosDeRedactarEnElMovil {
  /** La persona elige un PDF: se queda guardado en el móvil. */
  guardarPdfEnElMovil(pdf: PdfDelMovil): void;
  consultarPdfsDelMovil(): readonly string[];
  /**
   * Parte el PDF en trozos y los sube con la petición de redactar, o, si el PC ya tiene el documento, solo el documento y las
   * páginas (MOVI-9.6). La petición lleva `dominio`, `documento`, `desde`, `hasta`, `trozos` (cuántos subió, ninguno si el PC ya
   * tiene el documento) y `huella` (`huellaDelPdf` del PDF entero); cada trozo es un documento con el campo `bytes`. Si pide más de
   * `maximo_paginas_por_borrador` páginas, rechaza sin salir del móvil (MOVI-9.7), con el mismo rechazo que MATE-2.21: `campo`
   * `hasta` y un `motivo` que dice el máximo. Es el único canal de rechazo de esa petición: un rechazo de MATE-2.21 que el servicio
   * encuentre después vuelve en el resultado de la petición, con `motivo` `hasta` o `desde` (`PeticionDeLaNube`).
   */
  pedirBorradorEnElMovil(peticion: {
    readonly dominio: string;
    readonly documento: string;
    readonly desde: number;
    readonly hasta: number;
  }): Promise<Resultado<null>>;
  /** El borrador que trajo el resultado de la petición de redactar, o `undefined` si aún no volvió. */
  consultarBorradorDelMovil(peticion: { readonly dominio: string }): BorradorEnElMovil | undefined;
}
