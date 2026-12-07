import type { AjusteAyuda } from './bucle.ts';
import type { ClavePaso } from '../../dominio/bucl/pasos.ts';
import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';

/** Un bucle semanal tal como se guarda en `progreso.json`. */
export interface BucleGuardado {
  /** Cuándo empezó: de aquí cuenta la periodicidad hasta el siguiente. */
  readonly inicio: Date;
  /**
   * Cuándo empezó el bucle al que sustituyó; `undefined` en el primero. De aquí cuenta «el rango de entonces» del
   * paso 1 (BUCL-4), también si el bucle se retoma a medias. Es una fecha: el rango no se guarda.
   */
  readonly anterior?: Date;
  /** Su semana son los intentos de `respuestas.intentos` desde el índice `desde` (incluido) hasta `hasta` (excluido). */
  readonly desde: number;
  readonly hasta: number;
  /** El paso en que va; `undefined` si ya se terminó. */
  readonly paso: ClavePaso | undefined;
  /** Los cambios de ayuda del paso 3, para volver a presentarlos sin repetir el ajuste. */
  readonly ajustes: readonly AjusteAyuda[];
  /** El objetivo cuyas tarjetas de calibración enseña el paso 2 de este bucle (CALI-5.9); ninguno, si enseña siluetas. */
  readonly tarjetas?: string;
  /** Los objetivos cuyas tarjetas ya se enseñaron, este bucle incluido: cada objetivo sale una sola vez (CALI-5.9). */
  readonly tarjetasEnsenadas: readonly string[];
}

/** Lo que decide quien empieza un bucle: `tarjetasEnsenadas` lo acumula `empezar`. */
export type BucleNuevo = Omit<BucleGuardado, 'paso' | 'tarjetasEnsenadas' | 'anterior'>;

/** Un bucle sin terminar: tiene paso. */
export type BucleEnCurso = BucleGuardado & { readonly paso: ClavePaso };

/**
 * El bucle semanal del dominio (BUCL): el último que empezó, con el paso en que va, y la intención de
 * implementación que dejó la persona al terminar el último que terminó. Solo guarda: cuándo toca un bucle y
 * qué hace cada paso lo decide `casos-de-bucle.ts`.
 */
export class BucleDelDominio {
  private ultimoBucle: BucleGuardado | undefined = undefined;
  private ultimaIntencion: string | undefined = undefined;
  private guardados = 0;

  /**
   * Los cambios que se guardan en `progreso.json` (PANT-2): uno por `empezar`, `irAlPaso` y `terminar`.
   * `restaurar` no cuenta: es volver a cargar lo ya guardado.
   */
  get cambios(): number {
    return this.guardados;
  }

  /** El último bucle que empezó; `undefined` si nunca ha empezado ninguno. */
  get ultimo(): BucleGuardado | undefined {
    return this.ultimoBucle;
  }

  /** La intención del último bucle terminado; sigue ahí mientras el siguiente no se termina. */
  get intencion(): string | undefined {
    return this.ultimaIntencion;
  }

  /** El último bucle si está sin terminar; `undefined` si no hay ninguno o ya se terminó. */
  get enCurso(): BucleEnCurso | undefined {
    const ultimo = this.ultimoBucle;
    return ultimo?.paso === undefined ? undefined : { ...ultimo, paso: ultimo.paso };
  }

  /**
   * Empieza un bucle en el primer paso, que sustituye al anterior, terminado o no, y lo devuelve. La intención se
   * conserva, y también lo ya enseñado: `tarjetasEnsenadas` es el del bucle anterior más `bucle.tarjetas`, si lo hay.
   * `anterior` es el `inicio` del bucle que sustituye; el primer bucle no lo lleva.
   */
  empezar(bucle: BucleNuevo): BucleEnCurso {
    const previas = this.ultimoBucle?.tarjetasEnsenadas ?? [];
    // Copias de los ajustes y de la lista: quien llamó no puede cambiar después lo guardado.
    const empezado: BucleEnCurso = {
      ...bucle,
      ajustes: [...bucle.ajustes],
      tarjetasEnsenadas: bucle.tarjetas === undefined ? [...previas] : [...previas, bucle.tarjetas],
      paso: 'resultados',
      ...sinIndefinidos({ anterior: this.ultimoBucle?.inicio }),
    };
    this.ultimoBucle = empezado;
    this.guardados += 1;
    return empezado;
  }

  /** El bucle en curso pasa a `paso`. Quien llama ya ha comprobado que hay un bucle en curso. */
  irAlPaso(paso: ClavePaso): void {
    if (this.ultimoBucle === undefined) return;
    this.ultimoBucle = { ...this.ultimoBucle, paso };
    this.guardados += 1;
  }

  /** Termina el bucle en curso y deja `intencion` como la de la semana. Quien llama ya ha comprobado que hay uno en curso. */
  terminar(intencion: string): void {
    if (this.ultimoBucle !== undefined) this.ultimoBucle = { ...this.ultimoBucle, paso: undefined };
    this.ultimaIntencion = intencion;
    this.guardados += 1;
  }

  /** Vuelve a poner lo que `progreso.json` tenía guardado, sin contar un cambio. */
  restaurar(ultimo: BucleGuardado | undefined, intencion: string | undefined): void {
    this.ultimoBucle = ultimo;
    this.ultimaIntencion = intencion;
  }
}
