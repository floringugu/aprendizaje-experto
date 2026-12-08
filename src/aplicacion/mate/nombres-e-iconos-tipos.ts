import type { NombresDeLosIconos } from '../../dominio/mate/nombre-e-icono.ts';
import type { Resultado } from '../comun/resultado.ts';

// El nombre y el icono de los objetivos (MATE-10) tal como los ve la aplicación. Están aparte de `nombres-e-iconos.ts`
// para que `propuestas-de-nombre.ts` pueda usarlos sin un ciclo con quien los reúne.

/** Un objetivo y lo que dice la revisión «Nombres e iconos» de él (MATE-10.11). */
export interface PropuestaDeNombre {
  /** El id: viaja para las acciones (`corregirNombreEIcono`), pero la pantalla no lo enseña (MATE-10.11). */
  readonly objetivo: string;
  /** La instrucción del objetivo, con la que la persona lo reconoce mientras no tiene nombre (MATE-10.14). */
  readonly instruccion: string;
  /** «Propuesto por la IA» si la propuesta es de la IA y la persona no la ha cambiado (MATE-10.11). */
  readonly marca: string;
  readonly nombre: string;
  readonly icono: string;
  /** La rejilla de 12 iconos: el elegido y después los 11 sugeridos (MATE-10.17). */
  readonly rejilla: readonly string[];
}

// El tipo vive en el dominio, que no puede importar de la aplicación; aquí se reexporta para quien lo busque.
export type { NombresDeLosIconos };

/** El catálogo entero, por ámbitos y en su orden, con el elegido marcado (MATE-10.18). */
export interface CatalogoParaElegir {
  readonly elegido: string;
  readonly ambitos: readonly { readonly ambito: string; readonly iconos: readonly string[] }[];
  /** El nombre de cada icono de `ambitos`, para escribirlo al lado del dibujo. */
  readonly nombresDeLosIconos: NombresDeLosIconos;
}

/** La rejilla de un objetivo del borrador o de una propuesta (MATE-10.17). */
export interface RejillaDeIconos {
  /**
   * El elegido y después los 11 sugeridos, en su orden. Vacía si el objetivo no tiene sugeridos (sin propuesta de la
   * IA): entonces la pantalla enseña el catálogo entero, como en la revisión «Nombres e iconos» (MATE-10.14).
   */
  readonly iconos: readonly string[];
  readonly elegido: string;
  /** El botón «Ver todos» va siempre debajo de la rejilla. */
  readonly verTodos: boolean;
  readonly nombresDeLosIconos: NombresDeLosIconos;
  /** Los caracteres que admite el nombre (`longitud_maxima_nombre_objetivo`), para el campo que va junto a la rejilla. */
  readonly longitudMaximaDelNombre: number;
}

/**
 * El nombre y el icono de los objetivos (MATE-10). Las firmas las escribió `mate-pasos-iconos` para los pasos de
 * aceptación; `mate-iconos-datos` y `mate-iconos-revision` las implementan y pueden cambiarlas.
 */
export interface CasosDeNombresEIconos {
  /**
   * Lo que hace la aplicación al abrir una pantalla del dominio: pide a la IA configurada, sin ningún documento, el
   * nombre, el icono y los sugeridos de los objetivos aprobados que no los tienen y no tienen propuesta ni petición en
   * curso (O3, MATE-10.7 y 10.8). Las propuestas válidas van a `contenido/borradores/<dominio>.json`; la que no vale se
   * aparta y se devuelve en `apartadas` con su `motivo` (MATE-10.9, 10.10 y 10.20). Sin IA configurada no pide nada
   * (MATE-10.14).
   */
  pedirNombresEIconos(peticion: {
    readonly dominio: string;
  }): Promise<Resultado<{ readonly apartadas: readonly { readonly objetivo: string; readonly motivo: string }[] }>>;
  /** La revisión «Nombres e iconos»: una propuesta por objetivo, sin su id a la vista (MATE-10.11, 10.14, 10.17). */
  abrirRevisionDeNombres(peticion: { readonly dominio: string }): Resultado<{
    readonly propuestas: readonly PropuestaDeNombre[];
    /** Sin propuesta de la IA no hay sugeridos y se enseña el catálogo entero (MATE-10.14). */
    readonly catalogoEntero: boolean;
    /** Los caracteres que admite el nombre (`longitud_maxima_nombre_objetivo`), para el campo de cada fila. */
    readonly longitudMaximaDelNombre: number;
  }>;
  /** Cambia el nombre o el icono de una propuesta, o los escribe la persona si no hay IA (MATE-10.12, 10.14). */
  corregirNombreEIcono(peticion: {
    readonly dominio: string;
    readonly objetivo: string;
    readonly nombre?: string;
    readonly icono?: string;
  }): Resultado<null>;
  /** «Aprobar los nombres y los iconos»: los pasa al contenido aprobado, todos a la vez (MATE-10.13). */
  aprobarNombresEIconos(peticion: { readonly dominio: string }): Resultado<null>;
  /**
   * La rejilla de un objetivo del borrador o de una propuesta, y el botón «Ver todos» (MATE-10.17). El objetivo es
   * una pieza pendiente del borrador o, si no, un objetivo con propuesta en `propuestas_de_nombre`; la propuesta
   * manda si el objetivo está en las dos. Si no es ninguna, rechaza con `causa` `objetivo_no_encontrado`.
   */
  verRejillaDeIconos(peticion: { readonly dominio: string; readonly objetivo: string }): Resultado<RejillaDeIconos>;
  /**
   * «Ver todos»: el catálogo entero, en el orden del catálogo configurado, con el elegido de ese objetivo (el
   * mismo que en `verRejillaDeIconos`, MATE-10.18). Rechaza igual que `verRejillaDeIconos`.
   */
  verTodosLosIconos(peticion: { readonly dominio: string; readonly objetivo: string }): Resultado<CatalogoParaElegir>;
  /**
   * Con qué nombre y con qué icono se enseña cada objetivo aprobado del dominio, en su orden: el de la propuesta o el
   * cambio sin aprobar si lo hay, si no el aprobado, y si no el nombre de respaldo con «tema-general» (MATE-10.12,
   * PANT-14.2). Es la única respuesta a esa pregunta: la usan todas las pantallas, los cambios de rango del bucle y
   * la calibración.
   */
  nombresDeLosObjetivos(peticion: {
    readonly dominio: string;
  }): Resultado<readonly { readonly objetivo: string; readonly nombre: string; readonly icono: string }[]>;
  /**
   * Los apartados de la pantalla «Material» (MATE-10.9, 10.13, 10.14): hoy, uno solo, «Nombres e iconos de los
   * objetivos». Con alguna propuesta en el borrador lleva la marca «Por revisar»; sin propuesta sale con la marca
   * vacía solo si no hay IA configurada y algún objetivo aprobado no tiene nombre o icono; en los demás casos, la lista
   * va vacía.
   */
  apartadosDeMaterial(peticion: {
    readonly dominio: string;
  }): Resultado<readonly { readonly titulo: string; readonly marca: string }[]>;
}
