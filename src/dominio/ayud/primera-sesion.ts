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
   * El primer problema del objetivo, solo en las fases intermedia y avanzada y solo en la primera sesión
   * (AYUD-5.1, AYUD-5.2, AYUD-5.4). Ausente sin problemas (AYUD-5.7).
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

/**
 * Ordena la primera sesión de un objetivo. Fuera de la primera sesión no hay instrucción, exploración ni
 * prepreguntas, y `resto` son todos los ítems. En la primera sesión la instrucción va siempre; la
 * exploración solo en las fases intermedia y avanzada, y las prepreguntas solo en la intermedia. Ningún ítem
 * es a la vez exploración y prepregunta: la exploración es un problema y las prepreguntas son hechos. No
 * cambia la lista de ítems.
 */
export function ordenarPrimeraSesion<Item>(entrada: EntradaPrimeraSesion<Item>): PrimeraSesion<Item> {
  throw new Error(`Sin implementar: ${String(entrada.fase)}`);
}
