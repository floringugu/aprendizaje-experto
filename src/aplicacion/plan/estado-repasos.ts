import type { MemoriaSm2 } from '../../dominio/plan/planificador.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/**
 * Lo que el planificador sabe de un ítem: su próximo repaso y la memoria de cada algoritmo, por separado.
 * Si la configuración cambia de algoritmo, el siguiente intento usa la memoria del nuevo y la del otro se
 * conserva por si se vuelve a él. `fecha` es la del último que programó.
 */
export interface RepasoDeItem {
  readonly fecha: Date;
  /** La tarjeta de FSRS, tal como la devuelve el puerto: la aplicación no la interpreta. */
  readonly fsrs?: unknown;
  readonly sm2?: MemoriaSm2;
}

/**
 * Los repasos programados de los ítems del dominio y el horizonte de retención elegido (PLAN). Solo guarda:
 * qué intento programa y cómo lo decide `repasoTrasElIntento`, en planificador.ts.
 */
export class RepasosDelDominio {
  private elegido: string | undefined = undefined;
  private readonly porItem = new Map<string, RepasoDeItem>();

  /**
   * Los cambios que se guardan en `progreso.json` (PANT-2): uno por cada `elegirHorizonte` y uno por cada
   * `programar`, aunque dejen lo que había.
   */
  get cambios(): number {
    return sinImplementar();
  }

  /** El horizonte que eligió la persona para los problemas del dominio; `undefined` si no ha elegido. */
  get horizonte(): string | undefined {
    return this.elegido;
  }

  /** Sustituye el horizonte elegido. Quien llama ya ha comprobado que está en la configuración. */
  elegirHorizonte(horizonte: string): void {
    this.elegido = horizonte;
  }

  /** Lo que se sabe del ítem; `undefined` si nunca se ha programado. */
  de(item: string): RepasoDeItem | undefined {
    return this.porItem.get(item);
  }

  /** Sustituye entero lo que se sabe del ítem. */
  programar(item: string, repaso: RepasoDeItem): void {
    this.porItem.set(item, repaso);
  }

  /** Cada ítem programado, en el orden en que se programó por primera vez. */
  get todos(): ReadonlyMap<string, RepasoDeItem> {
    return this.porItem;
  }
}
