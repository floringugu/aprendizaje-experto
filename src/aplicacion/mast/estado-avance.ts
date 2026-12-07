import type { Fase } from '../../dominio/mast/fases.ts';
import type { RecorridoDeRuta } from '../../dominio/mast/ruta.ts';
import { recorrerRuta } from '../../dominio/mast/ruta.ts';

/** Un objetivo que pasa a estar dominado o deja de estarlo, con el acierto que lo decide. */
interface CambioDominado {
  readonly fecha: Date;
  readonly objetivo: string;
  readonly dominado: boolean;
  readonly acierto: number;
}

interface CambioFase {
  readonly fecha: Date;
  readonly anterior: Fase;
  readonly nueva: Fase;
}

/**
 * La fase de la persona en el dominio y los objetivos que domina (MAST). No se guardan aparte: salen de
 * los cambios registrados, que son también lo que se exporta (INST). Así lo que ve la persona y lo que se
 * exporta no pueden contradecirse.
 */
export class AvanceDelDominio {
  private readonly historialDominado: CambioDominado[] = [];
  private readonly historialFase: CambioFase[] = [];

  /** Empieza en «diagnostico»: hasta terminarlo no se practica nada. */
  get fase(): Fase {
    return this.historialFase.at(-1)?.nueva ?? 'diagnostico';
  }

  get dominados(): ReadonlySet<string> {
    const ultimos = [...this.ultimoCambioDeCadaObjetivo().values()];
    return new Set(ultimos.filter((cambio) => cambio.dominado).map((cambio) => cambio.objetivo));
  }

  /**
   * Los cambios que se guardan en `progreso.json` (PANT-2): uno por cambio de dominio y uno por cambio de
   * fase registrados. Un `cambiarDominado` o un `cambiarFase` que no cambia nada no cuenta.
   */
  get cambios(): number {
    return this.historialDominado.length + this.historialFase.length;
  }

  /** Cada cambio de dominio, en el orden en que pasó (objetivos_dominados.csv). */
  get cambiosDominado(): readonly CambioDominado[] {
    return this.historialDominado;
  }

  /** Cada cambio de fase, en el orden en que pasó (cambios_fase.csv). */
  get cambiosFase(): readonly CambioFase[] {
    return this.historialFase;
  }

  /**
   * Desde cuándo está dominado el objetivo; `undefined` si ahora no lo está. Con `hasta`, lo mismo con solo los
   * cambios de esa fecha o anteriores (la misma sí cuenta): cómo estaba entonces (BUCL-4).
   */
  dominadoDesde(objetivo: string, hasta?: Date): Date | undefined {
    const ultimo = this.historialDominado
      .filter(
        (cambio) => cambio.objetivo === objetivo && (hasta === undefined || cambio.fecha.getTime() <= hasta.getTime()),
      )
      .at(-1);
    return ultimo?.dominado === true ? ultimo.fecha : undefined;
  }

  /** Estado de cada objetivo en la ruta y cuál es el actual. Durante el diagnóstico, todos están cerrados. */
  recorrerRuta(objetivos: readonly string[]): RecorridoDeRuta {
    if (this.fase === 'diagnostico') {
      return { estados: new Map(objetivos.map((objetivo) => [objetivo, 'cerrado'])) };
    }
    const dominadosAlgunaVez = this.historialDominado
      .filter((cambio) => cambio.dominado)
      .map((cambio) => cambio.objetivo);
    return recorrerRuta(objetivos, { dominados: this.dominados, dominadosAlgunaVez: new Set(dominadosAlgunaVez) });
  }

  /** Registra el cambio solo si el objetivo pasa de verdad a estar dominado o deja de estarlo. */
  cambiarDominado(cambio: CambioDominado): void {
    if (this.dominados.has(cambio.objetivo) !== cambio.dominado) {
      this.historialDominado.push(cambio);
    }
  }

  /** Registra el cambio solo si la fase es otra. */
  cambiarFase(fecha: Date, nueva: Fase): void {
    const anterior = this.fase;
    if (nueva !== anterior) {
      this.historialFase.push({ fecha, anterior, nueva });
    }
  }

  private ultimoCambioDeCadaObjetivo(): Map<string, CambioDominado> {
    return new Map(this.historialDominado.map((cambio) => [cambio.objetivo, cambio]));
  }
}
