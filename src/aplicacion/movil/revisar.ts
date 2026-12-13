import type { Resultado } from '../comun/resultado.ts';

// Revisar en el móvil (MOVI-10): la misma lógica de MATE-4 y MATE-5 sobre el borrador que volvió con el resultado de redactar;
// cada decisión sale como una petición de tipo `revisar`, que el servicio aplica sin la IA.

/** Una pieza del borrador tal como la ve la persona en el móvil. */
export interface PiezaEnElMovil {
  readonly id: string;
  readonly objetivo: string;
  readonly enunciado: string;
  readonly feedback: string;
  readonly marcas: readonly string[];
  /** Lo que la app ofrece hacer con ella: `aprobar`, `corregir`, `descartar`. Tras decidir, ninguna. */
  readonly acciones: readonly string[];
}

export interface RevisionEnElMovil {
  readonly piezas: readonly PiezaEnElMovil[];
  /** Los avisos por objetivo de los problemas reservados (MATE-3.6, 3.7). */
  readonly avisos: readonly { readonly objetivo: string; readonly texto: string }[];
  readonly ofreceDeshacer: boolean;
  readonly ofreceAprobarEnBloque: boolean;
}

export type DecisionEnElMovil =
  | { readonly decision: 'aprobar' | 'descartar'; readonly item: string }
  | {
      readonly decision: 'corregir';
      readonly item: string;
      readonly enunciado?: string;
      readonly feedback?: string;
      readonly fragmento?: string;
    }
  | { readonly decision: 'deshacer' };

export interface CasosDeRevisarEnElMovil {
  /** La revisión del borrador, con filtros como en MATE-4.2 (`filtro`: «Pendientes» o el nombre de una marca). */
  abrirRevisionEnElMovil(peticion: {
    readonly dominio: string;
    readonly filtro?: string;
  }): Resultado<RevisionEnElMovil>;
  /** «Ver fuente»: el fragmento citado dentro del texto de la página, con lo que trajo el resultado de redactar, sin el PC. */
  verFuenteEnElMovil(peticion: { readonly dominio: string; readonly item: string }): Resultado<{
    readonly documento: string;
    readonly pagina: number;
    readonly fragmento: string;
    readonly textoDeLaPagina: string;
  }>;
  /** Manda la decisión a la cola; una corrección sin el formato del contenido no sale del móvil (MOVI-10.7, MATE-4.8). */
  decidirEnElMovil(peticion: { readonly dominio: string } & DecisionEnElMovil): Promise<Resultado<void>>;
}
