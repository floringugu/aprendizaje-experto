import type { Resultado } from '../comun/resultado.ts';
import type { Accion, Revision } from '../mate/revision.ts';

// Revisar en el móvil (MOVI-10): la misma lógica de MATE-4 y MATE-5 sobre el borrador que volvió con el resultado de redactar;
// cada decisión sale como una petición de tipo `revisar`, que el servicio aplica sin la IA. Los tipos son los de MATE
// (`Revision` y `Accion`): el móvil solo añade lo que la pantalla necesita enseñar.

/** Lo que la pantalla del móvil enseña de una pieza, además de lo que dice `Revision`: el texto y lo que ofrece hacer con ella. */
interface FichaEnElMovil {
  /** El id de la pieza de `Revision` a la que corresponde. */
  readonly id: string;
  readonly enunciado: string;
  readonly feedback: string;
  /** Lo que la app ofrece hacer con ella: `aprobar`, `corregir`, `descartar`. Tras decidir, ninguna. */
  readonly acciones: readonly Accion['tipo'][];
}

/** La revisión de MATE (grupos, marcas y avisos de reservados, MATE-3.6 y 3.7) con una ficha por cada pieza. */
export interface RevisionEnElMovil extends Revision {
  readonly fichas: readonly FichaEnElMovil[];
  readonly ofreceDeshacer: boolean;
}

/** Lo que decide la persona: una acción de MATE sobre una pieza, o deshacer la última (MATE-4.9). */
export type DecisionEnElMovil = Accion | { readonly tipo: 'deshacer' };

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
