// El orden de la primera sesión de un objetivo no dominado (AYUD-4, AYUD-5, AYUD-8): primero lo que se intenta
// antes de la instrucción, después la instrucción y al final lo que queda para alternar con los ejemplos. Es
// una regla pura: no sabe qué es un ítem de contenido ni un elemento de sesión, y los parámetros le llegan
// como argumentos.
import type { Fase } from '../mast/fases.ts';

/** Lo que necesita la regla para ordenar la primera sesión de un objetivo. */
export interface EntradaPrimeraSesion<Item> {
  readonly fase: Fase;
  /**
   * Si es la primera sesión del objetivo: no está dominado y la persona aún no lo ha practicado (AYUD-4.3,
   * AYUD-4.5, AYUD-5.4, AYUD-8.10). Lo calcula quien llama; la regla no mira el estado.
   */
  readonly esPrimeraSesion: boolean;
  /** `numero_prepreguntas`, ya leído por quien llama. */
  readonly numeroPrepreguntas: number;
  /** Los ítems del objetivo, en su orden y sin los reservados (MAST-8.1). */
  readonly items: readonly Item[];
  /** Si el ítem es de tipo «problema». */
  readonly esProblema: (item: Item) => boolean;
  /** Si el ítem es de tipo «hecho» y tiene opciones. */
  readonly esHechoConOpciones: (item: Item) => boolean;
}

/** El orden de la sesión: lo que se hace antes de la instrucción, ella, y lo que queda. */
export interface PrimeraSesion<Item> {
  /**
   * El primer problema del objetivo, solo en las fases intermedia y avanzada, solo en la primera sesión y solo
   * si el objetivo tiene al menos dos problemas (AYUD-5.1, AYUD-5.2, AYUD-5.4). Ausente sin problemas y con uno
   * solo (AYUD-5.7, AYUD-5.9): ese problema hace falta para el ejemplo y la práctica.
   */
  readonly exploracion?: Item;
  /**
   * Los primeros hechos con opciones, hasta `numeroPrepreguntas`, solo en la fase intermedia y solo en la
   * primera sesión (AYUD-8.1 a 8.6, AYUD-8.10); vacío si no hay ninguno.
   */
  readonly prepreguntas: readonly Item[];
  /** Si la sesión muestra la instrucción del objetivo: en toda primera sesión, en cualquier fase (AYUD-4.1, AYUD-4.2). */
  readonly instruccion: boolean;
  /**
   * Los ítems que quedan para alternar con los ejemplos, en su orden: todos menos la exploración y las
   * prepreguntas, que no se repiten en la misma sesión. Si no es la primera sesión, todos.
   */
  readonly resto: readonly Item[];
}

/** Lo que devuelve `findIndex` cuando ningún ítem cumple la condición. */
const sinPosicion = -1;

/** Fases en las que la primera sesión empieza por un problema de exploración (AYUD-5.1, AYUD-5.2). */
const fasesConExploracion: ReadonlySet<Fase> = new Set<Fase>(['intermedio', 'avanzado_experto']);

/** Fases en las que tras la instrucción se pide una autoexplicación (AYUD-6.1, AYUD-6.2). */
const fasesConAutoexplicacion: ReadonlySet<Fase> = new Set<Fase>(['intermedio', 'avanzado_experto']);

/**
 * Si, tras la instrucción de un objetivo nuevo, se le pide a la persona que la explique con sus palabras: en las
 * fases intermedia y avanzada y no en la novato (AYUD-6.1, AYUD-6.2). Solo tiene sentido donde hay instrucción,
 * que es la primera sesión del objetivo: quien llama lo combina con `ordenarPrimeraSesion(...).instruccion`.
 */
export function pideAutoexplicacion(fase: Fase): boolean {
  return fasesConAutoexplicacion.has(fase);
}

/**
 * Las posiciones de las prepreguntas: los primeros hechos con opciones, en su orden y sin contar la
 * exploración, solo en la fase intermedia (AYUD-8.1 a 8.6). Con un número negativo no hay ninguna: `slice`
 * con un negativo contaría desde el final.
 */
function elegirPosicionesDePrepreguntas<Item>(
  entrada: EntradaPrimeraSesion<Item>,
  posicionExploracion: number,
): number[] {
  if (entrada.fase !== 'intermedio') return [];
  const candidatas: number[] = [];
  entrada.items.forEach((item, posicion) => {
    if (posicion !== posicionExploracion && entrada.esHechoConOpciones(item)) candidatas.push(posicion);
  });
  return candidatas.slice(0, Math.max(0, entrada.numeroPrepreguntas));
}

/**
 * La posición del problema de exploración: el primero, en las fases que exploran y si el objetivo tiene al menos
 * dos problemas (AYUD-5.1, AYUD-5.2, AYUD-5.9). `sinPosicion` si no hay exploración.
 */
function elegirPosicionDeExploracion<Item>(entrada: EntradaPrimeraSesion<Item>): number {
  if (!fasesConExploracion.has(entrada.fase)) return sinPosicion;
  const primero = entrada.items.findIndex((item) => entrada.esProblema(item));
  // Con un solo problema (o ninguno) no se explora: el único problema se queda para el ejemplo y la práctica.
  const hayOtroDespues = entrada.items.some((item, posicion) => posicion > primero && entrada.esProblema(item));
  return primero !== sinPosicion && hayOtroDespues ? primero : sinPosicion;
}

/**
 * Ordena la primera sesión de un objetivo. Fuera de la primera sesión no hay instrucción, exploración ni
 * prepreguntas, y `resto` son todos los ítems. En la primera sesión la instrucción va siempre; la
 * exploración solo en las fases intermedia y avanzada, y las prepreguntas solo en la intermedia. Ningún ítem
 * es a la vez exploración y prepregunta: la exploración es un problema y las prepreguntas son hechos. No
 * cambia la lista de ítems.
 */
export function ordenarPrimeraSesion<Item>(entrada: EntradaPrimeraSesion<Item>): PrimeraSesion<Item> {
  if (!entrada.esPrimeraSesion) {
    return { instruccion: false, prepreguntas: [], resto: [...entrada.items] };
  }
  // Se trabaja con posiciones y no con los ítems: así dos ítems iguales (o primitivos repetidos) no se
  // confunden al quitarlos del resto.
  const posicionExploracion = elegirPosicionDeExploracion(entrada);
  const posicionesPrepreguntas = elegirPosicionesDePrepreguntas(entrada, posicionExploracion);
  const usadas = new Set([posicionExploracion, ...posicionesPrepreguntas]);
  const resto = entrada.items.filter((_, posicion) => !usadas.has(posicion));
  const prepreguntas = posicionesPrepreguntas.map((posicion) => entrada.items[posicion] as Item);
  if (posicionExploracion === sinPosicion) {
    return { instruccion: true, prepreguntas, resto };
  }
  return { exploracion: entrada.items[posicionExploracion] as Item, instruccion: true, prepreguntas, resto };
}
