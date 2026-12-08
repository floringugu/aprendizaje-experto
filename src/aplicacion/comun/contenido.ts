// Forma del contenido que aporta el autor: un fichero `contenido/<dominio>.json` por dominio
// (plan §0, «Formato del contenido»). La aplicación no genera contenido del dominio.

type TipoItem = 'hecho' | 'problema';

/**
 * De dónde sale una pieza redactada a partir del material (plan §0, campo `fuente`). Es opcional en
 * objetivos, categorías, ítems, ejemplos resueltos y tareas: el contenido escrito a mano no la lleva.
 */
export interface Fuente {
  readonly documento: string;
  /** La página, la diapositiva o el apartado, en texto libre («página 12»). */
  readonly lugar: string;
  /** El texto citado tal cual. */
  readonly fragmento: string;
}

interface RespuestaDeOpciones {
  readonly opciones: readonly string[];
  readonly correcta: string;
}

/**
 * Respuesta de un ítem numérico (RECU-5): la persona escribe un número y, si el ítem la tiene, su unidad.
 */
interface RespuestaNumerica {
  readonly valor: number;
  /** Todas las formas de escribir la unidad que valen, con la que se enseña en primer lugar. Sin ellas, sin unidad. */
  readonly unidades?: readonly string[];
  /**
   * Margen relativo (0,05 es el 5 %), entre 0 y 1. Sin él vale `tolerancia_numerica_relativa`, de
   * config/parametros/. Un valor 0 no la lleva: el margen es relativo y sobre 0 no deja nada.
   */
  readonly tolerancia?: number;
}

/**
 * Respuesta de un ítem: o se elige entre opciones, o se escribe una de las aceptadas, o se escribe un
 * número. Una respuesta con `valor` es numérica. Es un solo ítem con tres respuestas posibles, y no dos
 * tipos de ítem: quien descarta la numérica pregunta por la respuesta (`'valor' in item.respuesta`), y
 * así lo hace ya el soporte de aceptación.
 */
type RespuestaContenido = RespuestaDeOpciones | { readonly aceptadas: readonly string[] } | RespuestaNumerica;

export interface ItemContenido {
  readonly id: string;
  readonly objetivo: string;
  readonly categoria?: string;
  readonly tipo: TipoItem;
  /** Solo los ítems marcados se usan en el diagnóstico. */
  readonly diagnostico: boolean;
  /**
   * Un ítem reservado mide la transferencia: solo cuenta para pasar a la fase avanzada y en las pruebas
   * de retención, y se presenta una sola vez (plan §0, «Transferencia»; MAST-8). Sin el campo, no lo es.
   */
  readonly reservado?: boolean;
  readonly enunciado: string;
  readonly respuesta: RespuestaContenido;
  readonly feedback: string;
  readonly fuente?: Fuente;
}

/** Los ítems de un objetivo, en el orden del contenido. */
export function itemsDelObjetivo<T extends { readonly objetivo: string }>(
  items: readonly T[],
  objetivo: string,
): readonly T[] {
  return items.filter((item) => item.objetivo === objetivo);
}

export interface EjemploResueltoContenido {
  readonly id: string;
  readonly pasos: readonly string[];
  /** Un SVG que acompaña a los pasos (MATE-2.7); el formato del contenido solo deja entrar SVG. */
  readonly diagrama?: string;
  readonly fuente?: Fuente;
}

export interface ObjetivoContenido {
  readonly id: string;
  readonly instruccion: string;
  readonly ejemplos_resueltos: readonly EjemploResueltoContenido[];
  /** Un SVG que acompaña a la instrucción (MATE-2.7); el formato del contenido solo deja entrar SVG. */
  readonly diagrama?: string;
  /** En un objetivo, cita de dónde sale su instrucción. */
  readonly fuente?: Fuente;
  /**
   * Cómo se llama el objetivo para la persona, en el máximo de caracteres de `longitud_maxima_nombre_objetivo` y sin
   * espacios en los extremos (MATE-10). Opcional: un objetivo escrito a mano o aprobado antes de MATE-10 no lo lleva,
   * y se nombra por su instrucción hasta que se aprueba una propuesta. Quien lo enseña usa `nombreEIconoDelObjetivo`.
   */
  readonly nombre?: string;
  /** El id de un icono de `catalogo_iconos_objetivo` (MATE-10). Mismo caso que `nombre`: sin él, «tema-general». */
  readonly icono?: string;
  /**
   * Solo en el borrador: los 11 iconos que la IA sugiere además del elegido, ya completados por la aplicación. Sirven
   * para la revisión y no pasan al contenido aprobado (MATE-10.6).
   */
  readonly iconos_sugeridos?: readonly string[];
}

/** Las categorías del mismo `grupo_parecidas` son las que se pueden intercalar entre sí. */
export interface CategoriaContenido {
  readonly id: string;
  /**
   * Qué rasgos de un problema indican que se aplica la regla o el procedimiento de la categoría y, si
   * tiene grupo, cómo distinguirla de las demás del grupo. La lee la persona al revisar el borrador y la
   * IA al clasificar ítems en categorías ya aprobadas (MATE-2.3).
   */
  readonly descripcion: string;
  readonly grupo_parecidas?: string;
  /** La IA redacta las categorías como una pieza más del borrador (plan §0, «Categorías en el borrador»). */
  readonly fuente?: Fuente;
}

export interface NivelRubrica {
  readonly nivel: number;
  readonly descriptor: string;
}

export interface CriterioRubrica {
  readonly criterio: string;
  readonly niveles: readonly NivelRubrica[];
}

export interface TareaContenido {
  readonly id: string;
  readonly enunciado: string;
  readonly rubrica: readonly CriterioRubrica[];
  readonly fuente?: Fuente;
  /** El trabajo que entregaría quien domina el objetivo (T6): la IA lo recibe al corregir el trabajo de la persona. */
  readonly referencia?: string;
  /** Un trabajo de ejemplo por nivel de cada criterio (T6), que la IA recibe para anclar la nota. */
  readonly ejemplos?: readonly EjemploDeAbierta[];
}

/** Un criterio de la rúbrica de una pregunta abierta, con el nivel desde el que se da por logrado (RECU-7.5). */
interface CriterioDeAbierta extends CriterioRubrica {
  readonly nivel_que_basta: number;
}

/** Una respuesta de ejemplo de un nivel de un criterio, que la IA recibe para anclar la nota (I12). */
interface EjemploDeAbierta {
  readonly criterio: string;
  readonly nivel: number;
  readonly ejemplo: string;
}

/**
 * Respuesta de una pregunta abierta (RECU-7): la persona escribe un texto y lo corrige la IA con la rúbrica, la
 * respuesta de referencia y los ejemplos. No lleva `opciones`, `aceptadas` ni `valor`.
 */
export interface RespuestaAbierta {
  readonly rubrica: readonly CriterioDeAbierta[];
  readonly referencia: string;
  readonly ejemplos: readonly EjemploDeAbierta[];
}

/**
 * Un ítem de pregunta abierta. Está fuera de `ItemContenido`, que es también el del borrador de MATE, y quien lo
 * distingue pregunta con `esAbierto`.
 */
export interface ItemAbierto extends Omit<ItemContenido, 'respuesta'> {
  readonly respuesta: RespuestaAbierta;
}

/** Si el ítem es una pregunta abierta (RECU-7). */
export function esAbierto<T extends { readonly respuesta: object }>(
  item: T,
): item is Extract<T, { readonly respuesta: RespuestaAbierta }> {
  return 'rubrica' in item.respuesta;
}

/**
 * Un contenido de dominio. Sus ítems son, por omisión, los del borrador de MATE, que aún no lleva preguntas
 * abiertas; el contenido aprobado y el validado sí las admiten.
 */
export interface ContenidoDominio<Item = ItemContenido> {
  readonly dominio: string;
  readonly objetivos: readonly ObjetivoContenido[];
  readonly categorias: readonly CategoriaContenido[];
  readonly items: readonly Item[];
  readonly tareas: readonly TareaContenido[];
}

/**
 * Un ítem cerrado del contenido ya validado. Si es de respuesta escrita, tiene al menos una aceptada: así el
 * feedback siempre tiene una respuesta correcta que enseñar (@RECU-2.1). Si es numérico y trae
 * `unidades`, trae al menos una: así se sabe cuál enseñar y si la respuesta tiene que llevar unidad.
 */
export interface ItemCerrado extends ItemContenido {
  readonly respuesta:
    | RespuestaDeOpciones
    | { readonly aceptadas: readonly [string, ...string[]] }
    | (RespuestaNumerica & { readonly unidades?: readonly [string, ...string[]] });
}

/** Un ítem del contenido ya validado: uno cerrado o una pregunta abierta. */
export type ItemValidado = ItemCerrado | ItemAbierto;

/**
 * Contenido que ha pasado `validarContenido` (formato-contenido.ts). Es el único que ven los casos de
 * uso: lo que el fichero tenga mal se dice al leerlo, no cuando una sesión llega a la pieza (D16).
 */
export type ContenidoValidado = ContenidoDominio<ItemValidado>;
