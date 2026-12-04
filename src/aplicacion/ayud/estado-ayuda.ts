/** Los pasos retirados de los ejemplos resueltos de cada objetivo (AYUD; los fija el diagnóstico, @DIAG-2.5). */
export class PasosRetirados {
  private readonly porObjetivo = new Map<string, number>();

  /** Mientras dura el diagnóstico no se ha retirado ningún paso. */
  pasosRetiradosDe(objetivo: string): number {
    return this.porObjetivo.get(objetivo) ?? 0;
  }

  /** Fija los pasos retirados de cada objetivo del mapa; los demás objetivos no cambian. */
  fijar(pasos: ReadonlyMap<string, number>): void {
    pasos.forEach((retirados, objetivo) => this.porObjetivo.set(objetivo, retirados));
  }
}
