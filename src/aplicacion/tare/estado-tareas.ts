/**
 * Las tareas de práctica que la persona ya ha pedido en el dominio (TARE-1): sus ids, en el orden en que las practicó.
 * Solo guarda: qué tarea toca y si la fase lo permite lo deciden los casos de `practica.ts`. No toca la sesión: la
 * practicada no es un ítem ni cuenta para el dominio, la ayuda ni la fase.
 */
export class TareasDelDominio {
  // Un `Set` conserva el orden de inserción, que es el orden en que se practicaron, y no repite ids.
  private readonly ids = new Set<string>();
  private cambiosHechos = 0;

  /**
   * Los cambios que se guardan en `progreso.json` (PANT-2): uno por cada `marcar` que añade una tarea nueva.
   * `restaurar` no cuenta.
   */
  get cambios(): number {
    return this.cambiosHechos;
  }

  /** Los ids practicados, en el orden en que se practicaron. */
  get practicadas(): ReadonlySet<string> {
    return this.ids;
  }

  /** Marca la tarea como practicada. Marcar una ya practicada no cambia nada ni cuenta un cambio. */
  marcar(tarea: string): void {
    if (this.ids.has(tarea)) {
      return;
    }
    this.ids.add(tarea);
    this.cambiosHechos += 1;
  }

  /** Vuelve a poner lo que `progreso.json` tenía guardado, sin contar un cambio. */
  restaurar(practicadas: readonly string[]): void {
    this.ids.clear();
    practicadas.forEach((tarea) => this.ids.add(tarea));
  }
}
