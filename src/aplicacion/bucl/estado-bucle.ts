import type { AjusteAyuda } from './bucle.ts';
import type { ClavePaso } from '../../dominio/bucl/pasos.ts';

/** Un bucle semanal tal como se guarda en `progreso.json`. */
export interface BucleGuardado {
  /** Cuándo empezó: de aquí cuenta la periodicidad hasta el siguiente. */
  readonly inicio: Date;
  /** Su semana son los intentos de `respuestas.intentos` desde el índice `desde` (incluido) hasta `hasta` (excluido). */
  readonly desde: number;
  readonly hasta: number;
  /** El paso en que va; `undefined` si ya se terminó. */
  readonly paso: ClavePaso | undefined;
  /** Los cambios de ayuda del paso 3, para volver a presentarlos sin repetir el ajuste. */
  readonly ajustes: readonly AjusteAyuda[];
}

/**
 * El bucle semanal del dominio (BUCL): el último que empezó, con el paso en que va, y la intención de
 * implementación que dejó la persona al terminar el último que terminó. Solo guarda: cuándo toca un bucle y
 * qué hace cada paso lo decide `casos-de-bucle.ts`.
 */
export class BucleDelDominio {
  /**
   * Los cambios que se guardan en `progreso.json` (PANT-2): uno por `empezar`, `irAlPaso` y `terminar`.
   * `restaurar` no cuenta: es volver a cargar lo ya guardado.
   */
  get cambios(): number {
    throw new Error('sin implementar');
  }

  /** El último bucle que empezó; `undefined` si nunca ha empezado ninguno. */
  get ultimo(): BucleGuardado | undefined {
    throw new Error('sin implementar');
  }

  /** La intención del último bucle terminado; sigue ahí mientras el siguiente no se termina. */
  get intencion(): string | undefined {
    throw new Error('sin implementar');
  }

  /** Si el último bucle está sin terminar. */
  get enCurso(): boolean {
    throw new Error('sin implementar');
  }

  /** Empieza un bucle en el primer paso, que sustituye al anterior, terminado o no. La intención se conserva. */
  empezar(bucle: Omit<BucleGuardado, 'paso'>): void {
    throw new Error('sin implementar');
  }

  /** El bucle en curso pasa a `paso`. Quien llama ya ha comprobado que hay un bucle en curso. */
  irAlPaso(paso: ClavePaso): void {
    throw new Error('sin implementar');
  }

  /** Termina el bucle en curso y deja `intencion` como la de la semana. Quien llama ya ha comprobado que hay uno en curso. */
  terminar(intencion: string): void {
    throw new Error('sin implementar');
  }

  /** Vuelve a poner lo que `progreso.json` tenía guardado, sin contar un cambio. */
  restaurar(ultimo: BucleGuardado | undefined, intencion: string | undefined): void {
    throw new Error('sin implementar');
  }
}
