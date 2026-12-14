import type {
  CalificacionFsrs,
  EntradaFsrs,
  OptimizadorFsrs,
  ParametroAjustable,
  PeticionDeSorteo,
  PlanificadorFsrs,
  RecalculoFsrs,
  RepasoParaOptimizar,
  SalidaFsrs,
  SorteoDeValores,
} from '../../../src/aplicacion/comun/puertos.ts';
import { esCasiIgual } from './comprobar.ts';
import { MS_POR_DIA } from './reloj.ts';

/**
 * Intervalo, en días, que calcula el FSRS de prueba. No imita a FSRS: solo es una función conocida
 * de la calificación y la retención objetivo, para que los escenarios comprueben que la aplicación
 * se la pide al planificador y usa lo que devuelve (PLAN-1).
 */
export function fechaDeRepasoDePrueba(calificacion: CalificacionFsrs, retencion: number, ahora: Date): Date {
  const diasBase = calificacion === 'Again' ? 1 : 10;
  return new Date(ahora.getTime() + diasBase * retencion * MS_POR_DIA);
}

/** Lo que la tarjeta de prueba guarda del último repaso: su momento, en texto para sobrevivir a JSON, y la calificación. */
interface TarjetaDePrueba {
  readonly repasos?: number;
  readonly last_review?: string;
  readonly calificacion?: CalificacionFsrs;
}

/** FSRS de prueba que además anota todo lo que recibe. */
export class PlanificadorFsrsDePrueba implements PlanificadorFsrs {
  readonly programaciones: EntradaFsrs[] = [];
  readonly recalculos: RecalculoFsrs[] = [];
  /** Si un escenario lo fija, el próximo repaso cae en ese instante exacto (MOVI-7). */
  proximoRepasoForzado: Date | undefined;

  programar(entrada: EntradaFsrs): SalidaFsrs {
    this.programaciones.push(entrada);
    return {
      // `last_review` es como el de ts-fsrs; `calificacion` hace de estabilidad: de ella sale el intervalo al recalcular.
      tarjeta: {
        repasos: this.programaciones.length,
        last_review: entrada.ahora.toISOString(),
        calificacion: entrada.calificacion,
      },
      proximoRepaso:
        this.proximoRepasoForzado ??
        fechaDeRepasoDePrueba(entrada.calificacion, entrada.retencionObjetivo, entrada.ahora),
    };
  }

  /**
   * Cuenta desde el último repaso de la tarjeta, o desde `ahora` si no lo tiene, y con la calificación con que se
   * programó, o «Good» si no la tiene: recalcular con la misma retención devuelve la fecha ya programada, salvo si un
   * escenario fijó `proximoRepasoForzado`, que `recalcular` no mira.
   */
  recalcular(entrada: RecalculoFsrs): SalidaFsrs {
    this.recalculos.push(entrada);
    const guardada = (entrada.tarjeta ?? {}) as TarjetaDePrueba;
    const base = guardada.last_review === undefined ? entrada.ahora : new Date(guardada.last_review);
    return {
      tarjeta: entrada.tarjeta,
      proximoRepaso: fechaDeRepasoDePrueba(guardada.calificacion ?? 'Good', entrada.retencionObjetivo, base),
    };
  }
}

/** Una petición al sorteo de prueba y el valor que eligió. */
export interface SorteoAnotado extends PeticionDeSorteo {
  readonly elegido: number;
}

const SEMILLA_POR_DEFECTO = 1;
// Mulberry32: un generador con semilla, para que el mismo escenario sortee siempre igual (PLAN-6.4, PLAN-6.5).
const MULTIPLICADOR_1 = 0x6d2b79f5;
const DESPLAZAMIENTO_1 = 15;
const DESPLAZAMIENTO_2 = 7;
const DESPLAZAMIENTO_3 = 14;
const MODULO = 2 ** 32;

/**
 * Sorteo de prueba: elige con un azar de semilla fija y anota cada petición con lo que eligió. Un escenario puede forzar el
 * valor de un objetivo (`forzar`) para dar a cada valor sus pruebas; si la aplicación no ofrece ese valor, falla el paso.
 */
export class SorteoDePrueba implements SorteoDeValores {
  readonly sorteos: SorteoAnotado[] = [];
  private readonly forzados = new Map<string, number>();
  private estado = SEMILLA_POR_DEFECTO;

  /** Fija el azar: con la misma semilla, los mismos sorteos. */
  fijarSemilla(semilla: number): void {
    this.estado = semilla;
  }

  forzar(peticion: { dominio: string; objetivo: string; parametro: ParametroAjustable; valor: number }): void {
    this.forzados.set(claveDeSorteo(peticion), peticion.valor);
  }

  elegir(peticion: PeticionDeSorteo): number {
    const forzado = this.forzados.get(claveDeSorteo(peticion));
    // El valor forzado se busca con tolerancia (0,9 + 0,02 no es exactamente 0,92) y se devuelve el que ofrece la aplicación.
    const ofrecido = forzado === undefined ? undefined : peticion.valores.find((valor) => esCasiIgual(valor, forzado));
    if (forzado !== undefined && ofrecido === undefined) {
      throw new Error(
        `El sorteo de ${peticion.parametro} para ${peticion.objetivo} no ofrece ${String(forzado)}: ${peticion.valores.join(', ')}`,
      );
    }
    const elegido = ofrecido ?? peticion.valores[Math.floor(this.siguiente() * peticion.valores.length)];
    if (elegido === undefined) {
      throw new Error(`El sorteo de ${peticion.parametro} para ${peticion.objetivo} no tiene ningún valor`);
    }
    this.sorteos.push({ ...peticion, elegido });
    return elegido;
  }

  private siguiente(): number {
    this.estado = (this.estado + MULTIPLICADOR_1) % MODULO;
    let mezcla = this.estado;
    mezcla = Math.imul(mezcla ^ (mezcla >>> DESPLAZAMIENTO_1), mezcla | 1);
    mezcla ^= mezcla + Math.imul(mezcla ^ (mezcla >>> DESPLAZAMIENTO_2), mezcla | 61);
    return ((mezcla ^ (mezcla >>> DESPLAZAMIENTO_3)) >>> 0) / MODULO;
  }
}

function claveDeSorteo(peticion: { dominio: string; objetivo: string; parametro: ParametroAjustable }): string {
  return `${peticion.dominio}/${peticion.objetivo}/${peticion.parametro}`;
}

/** Los pesos de FSRS tienen 21 números (PLAN-8). */
export const PESOS_DE_FSRS = 21;

/** Optimizador de prueba: anota los repasos que recibe y devuelve unos pesos conocidos, o unos no válidos (PLAN-8.6). */
export class OptimizadorFsrsDePrueba implements OptimizadorFsrs {
  readonly ejecuciones: (readonly RepasoParaOptimizar[])[] = [];
  readonly porDefecto: readonly number[] = Array.from({ length: PESOS_DE_FSRS }, (_, posicion) => (posicion + 1) / 20);
  /** Lo que devuelve la siguiente ejecución: 21 pesos distintos de los de la librería. */
  respuesta: readonly number[] = Array.from({ length: PESOS_DE_FSRS }, (_, posicion) => (posicion + 1) / 10);

  optimizar(repasos: readonly RepasoParaOptimizar[]): readonly number[] {
    this.ejecuciones.push(repasos);
    return this.respuesta;
  }

  pesosPorDefecto(): readonly number[] {
    return this.porDefecto;
  }
}
