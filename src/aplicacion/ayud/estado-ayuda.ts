/** Un cambio de pasos retirados que hizo el bucle semanal y se exporta (INST, cambios_ayuda.csv; @AYUD-2.1). */
export interface CambioRegistrado {
  /** Cuándo empezó el bucle que lo hizo. */
  readonly fecha: Date;
  readonly objetivo: string;
  readonly pasosRetiradosAntes: number;
  readonly pasosRetiradosDespues: number;
  /** El acierto en problemas de la semana, de 0 a 1, que decidió el cambio. */
  readonly aciertoSemana: number;
}

/** Los pasos retirados de los ejemplos resueltos de cada objetivo (AYUD; los fija el diagnóstico, @DIAG-2.5). */
export class PasosRetirados {
  private readonly ajustes: CambioRegistrado[] = [];

  private readonly porObjetivo = new Map<string, number>();
  private fijados = 0;

  /**
   * Los cambios que se guardan en `progreso.json` (PANT-2): uno por cada `fijar`, aunque deje los pasos
   * como estaban.
   */
  get cambios(): number {
    return this.fijados;
  }

  /**
   * Los cambios del bucle semanal, en el orden en que se hicieron: es lo que se exporta y se guarda en
   * `progreso.json`. Los pasos que fija el diagnóstico no están aquí.
   */
  get cambiosDeAyuda(): readonly CambioRegistrado[] {
    return this.ajustes;
  }

  /** Apunta los cambios que acaba de hacer el bucle semanal; quien llama los ha fijado ya con `fijar`. */
  registrarCambios(cambios: readonly CambioRegistrado[]): void {
    this.ajustes.push(...cambios);
  }

  /** Los pasos retirados de cada objetivo que se ha fijado alguna vez, en el orden en que se fijó por primera vez. */
  get todos(): ReadonlyMap<string, number> {
    return this.porObjetivo;
  }

  /** Mientras dura el diagnóstico no se ha retirado ningún paso. */
  pasosRetiradosDe(objetivo: string): number {
    return this.porObjetivo.get(objetivo) ?? 0;
  }

  /** Fija los pasos retirados de cada objetivo del mapa; los demás objetivos no cambian. */
  fijar(pasos: ReadonlyMap<string, number>): void {
    this.fijados += 1;
    this.escribir(pasos);
  }

  /** Carga los pasos guardados; no cuenta como cambio, porque no hay nada nuevo que guardar. */
  restaurar(pasos: ReadonlyMap<string, number>): void {
    this.escribir(pasos);
  }

  private escribir(pasos: ReadonlyMap<string, number>): void {
    pasos.forEach((retirados, objetivo) => this.porObjetivo.set(objetivo, retirados));
  }
}
