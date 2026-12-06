/** Una autoexplicación tal como se escribió y se exporta (INST, autoexplicaciones.csv). */
export interface AutoexplicacionEscrita {
  readonly fecha: Date;
  readonly objetivo: string;
  /** El texto tal cual lo escribió la persona: no se recorta ni se corrige (AYUD-6.4). */
  readonly texto: string;
}

/** Las autoexplicaciones de la instrucción que la persona ha escrito en un dominio (AYUD-6). */
export class AutoexplicacionesDelDominio {
  private readonly escritas: AutoexplicacionEscrita[] = [];

  /** Los cambios que se guardan en `progreso.json` (PANT-2): uno por autoexplicación escrita. */
  get cambios(): number {
    return this.escritas.length;
  }

  /** Todas, en el orden en que se escribieron: es lo que se exporta. */
  get todas(): readonly AutoexplicacionEscrita[] {
    return this.escritas;
  }

  registrar(autoexplicacion: AutoexplicacionEscrita): void {
    this.escritas.push(autoexplicacion);
  }
}
