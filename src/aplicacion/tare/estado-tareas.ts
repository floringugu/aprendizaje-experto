/**
 * Las tareas de práctica que la persona ya ha pedido en el dominio (TARE-1): sus ids, en el orden en que las practicó.
 * Solo guarda: qué tarea toca y si la fase lo permite lo deciden los casos de `practica.ts`. No toca la sesión: la
 * practicada no es un ítem ni cuenta para el dominio, la ayuda ni la fase.
 */
export class TareasDelDominio {
  // Un `Set` conserva el orden de inserción, que es el orden en que se practicaron, y no repite ids.
  private ids: ReadonlySet<string> = new Set();
  private hechos = 0;

  /**
   * Los cambios que se guardan en `progreso.json` (PANT-2): uno por cada `marcar` que añade una tarea nueva.
   * `restaurar` no cuenta.
   */
  get cambios(): number {
    return this.hechos;
  }

  /** Los ids practicados, en el orden en que se practicaron. Un conjunto nuevo en cada cambio: quien lo guardó no lo ve crecer. */
  get practicadas(): ReadonlySet<string> {
    return this.ids;
  }

  /** Marca la tarea como practicada. Marcar una ya practicada no cambia nada ni cuenta un cambio. */
  marcar(tarea: string): void {
    if (this.ids.has(tarea)) {
      return;
    }
    // Se sustituye el conjunto en vez de añadir al que ya había: quien guardó `practicadas` no lo ve crecer.
    this.ids = new Set([...this.ids, tarea]);
    this.hechos += 1;
  }

  /** Vuelve a poner lo que `progreso.json` tenía guardado, sin contar un cambio ni dejar que quien restaura lo cambie después. */
  restaurar(practicadas: readonly string[]): void {
    // `new Set` copia la lista: si quien restaura la cambia después, las practicadas no cambian.
    this.ids = new Set(practicadas);
  }
}
