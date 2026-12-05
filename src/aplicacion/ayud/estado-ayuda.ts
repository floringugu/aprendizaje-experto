import { sinImplementar } from '../comun/sin-implementar.ts';

/** Los pasos retirados de los ejemplos resueltos de cada objetivo (AYUD; los fija el diagnóstico, @DIAG-2.5). */
export class PasosRetirados {
  private readonly porObjetivo = new Map<string, number>();

  /**
   * Los cambios que se guardan en `progreso.json` (PANT-2): uno por cada `fijar`, aunque deje los pasos
   * como estaban.
   */
  get cambios(): number {
    return sinImplementar();
  }

  /** Los pasos retirados de cada objetivo que se ha fijado alguna vez, en el orden en que se fijó por primera vez. */
  get todos(): ReadonlyMap<string, number> {
    return sinImplementar();
  }

  /** Mientras dura el diagnóstico no se ha retirado ningún paso. */
  pasosRetiradosDe(objetivo: string): number {
    return this.porObjetivo.get(objetivo) ?? 0;
  }

  /** Fija los pasos retirados de cada objetivo del mapa; los demás objetivos no cambian. */
  fijar(pasos: ReadonlyMap<string, number>): void {
    pasos.forEach((retirados, objetivo) => this.porObjetivo.set(objetivo, retirados));
  }
}
