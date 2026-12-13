import type { ParametroAjustable } from '../comun/puertos.ts';
import type { Resultado } from '../comun/resultado.ts';

// Los parámetros de eficiencia que se ajustan a la persona (PLAN-5 a PLAN-9). El valor actual de cada uno empieza en el de
// `config/parametros/` y se mueve en el bucle semanal, un salto cada vez, con el acierto de las pruebas de retención diferida
// de los objetivos a los que se asignó cada variación (PLAN-7). Los pesos de FSRS no se sortean: los calcula el optimizador
// con los repasos de la persona (PLAN-8). La configuración no cambia nunca (PLAN-5.3), y el ajuste vale para todos los
// dominios de la persona (PLAN-5.4). Lo que se asigna y se mueve queda en las exportaciones de INST-5.

export type { ParametroAjustable };

/** Las pruebas de retención diferida que cuentan para un valor de un parámetro, y su acierto (PLAN-7). */
export interface PruebasDeUnValor {
  readonly valor: number;
  /** Las pruebas de los objetivos con ese valor que tienen ítems del tipo que lo mide (PLAN-7.9). */
  readonly pruebas: number;
  /** El acierto de esos ítems, de 0 a 1, o `undefined` sin ninguna prueba. */
  readonly acierto: number | undefined;
}

/** Un movimiento del valor actual en un bucle semanal, con los datos que lo movieron. */
export interface MovimientoDeParametro {
  readonly fecha: Date;
  readonly desde: number;
  readonly hasta: number;
  /** Los valores que se compararon, de menor a mayor: dos o tres (PLAN-7). */
  readonly comparados: readonly PruebasDeUnValor[];
}

/** Cómo está ahora un parámetro ajustable para la persona. */
export interface EstadoDeParametro {
  /** El que usan los objetivos que aún no tienen uno asignado y los que se practiquen por primera vez, como centro del sorteo. */
  readonly actual: number;
  /** El de la configuración, que no cambia (PLAN-5.3). */
  readonly dePartida: number;
  /** Lo que se aparta cada variación del actual, y lo que se mueve el actual en un bucle (PLAN-7.12). */
  readonly salto: number;
  readonly rango: readonly [minimo: number, maximo: number];
  /** Los valores que se comparan ahora (el actual y los de su alrededor que caben en el rango), de menor a mayor. */
  readonly comparados: readonly PruebasDeUnValor[];
  /** Del más antiguo al más reciente; vacío si nunca se ha movido. */
  readonly movimientos: readonly MovimientoDeParametro[];
}

/** Una ejecución del optimizador de los pesos de FSRS (PLAN-8). */
export interface OptimizacionDePesos {
  readonly fecha: Date;
  /** Cuántos repasos recibió el optimizador: los primeros intentos de cada sesión (PLAN-8.4). */
  readonly repasos: number;
  /** Los 21 pesos que usaba FSRS antes (los de la librería en la primera optimización). */
  readonly antes: readonly number[];
  /** Lo que devolvió el optimizador, aunque no fuera válido. */
  readonly despues: readonly number[];
  /** `false` si no eran 21 pesos válidos y se conservaron los anteriores (PLAN-8.6). */
  readonly aplicada: boolean;
}

export interface PesosDeLaPersona {
  /** Los que usa FSRS, o `undefined` mientras valgan los de la librería (PLAN-8.1). */
  readonly vigentes: readonly number[] | undefined;
  /** De la más antigua a la más reciente. */
  readonly optimizaciones: readonly OptimizacionDePesos[];
}

export interface ParametrosDeLaPersona {
  readonly parametros: Readonly<Record<ParametroAjustable, EstadoDeParametro>>;
  readonly pesosFsrs: PesosDeLaPersona;
}

/** Una línea de «Ajustes» para un parámetro ajustable (PLAN-9). */
export interface LineaDeParametro {
  readonly parametro: ParametroAjustable;
  /**
   * El nombre y el valor actual: «Retención objetivo de FSRS: 0,92 (valor de partida: 0,90)» si se ha movido, o «Fracción de
   * repaso de los problemas, 1 semana: 0,30 (sin cambios)» si no (PLAN-9.1, PLAN-9.2).
   */
  readonly titulo: string;
  /**
   * El último movimiento, con su fecha, desde qué valor y con qué datos («Desde el 2026-03-09, de 0,90, con 30 pruebas de
   * retención: 80 % con 0,92, 70 % con 0,90 y 60 % con 0,88»), o, si no se ha movido, los datos que lleva frente a los que
   * necesita («Se necesitan al menos 10 pruebas con cada valor para moverla; hay 14 en total»).
   */
  readonly detalle: string;
  readonly movido: boolean;
}

/** Un peso de FSRS en «Ajustes», tras una optimización (PLAN-8.5). */
export interface PesoComparado {
  readonly antiguo: number;
  readonly nuevo: number;
}

/** Los pesos de FSRS en «Ajustes» (PLAN-8.5, PLAN-8.6, PLAN-9.3). */
export interface LineaDePesos {
  /** «Pesos de FSRS». */
  readonly titulo: string;
  /** La última optimización aplicada, o `undefined` si todavía valen los pesos de la librería. */
  readonly optimizacion:
    | {
        /** `AAAA-MM-DD`. */
        readonly fecha: string;
        readonly repasos: number;
        /** Los 21 pesos, cada uno con el valor de antes y el de después. */
        readonly pesos: readonly PesoComparado[];
      }
    | undefined;
  /** Si la última optimización no se pudo aplicar, el aviso que lo dice; si no, `undefined`. */
  readonly aviso: string | undefined;
}

/** La sección de los parámetros ajustables en «Ajustes». Solo informa: no ofrece cambiar nada (PLAN-6.6, PLAN-9.4). */
export interface SeccionDeParametros {
  /** Las dos fracciones (1 semana y 1 año), la retención objetivo de FSRS y los pasos por ajuste, en ese orden. */
  readonly parametros: readonly LineaDeParametro[];
  readonly pesos: LineaDePesos;
}

/** Qué objetivo se consulta para ver qué valores de los parámetros tiene asignados (PLAN-6). */
interface PeticionDeAsignaciones {
  readonly dominio: string;
  readonly objetivo: string;
}

/** Los valores asignados a un objetivo: solo los de los parámetros que usa (PLAN-6.2). */
export type AsignacionesDeObjetivo = Partial<Readonly<Record<ParametroAjustable, number>>>;

export interface CasosDeParametros {
  /** Cómo están los parámetros ajustables y los pesos de FSRS de la persona (PLAN-5 a PLAN-8). */
  consultarParametros(): Resultado<ParametrosDeLaPersona>;
  /**
   * Los valores que tiene asignados un objetivo, solo de los parámetros que usa (PLAN-6.2): la fracción si tiene problemas
   * (una por horizonte practicado, PLAN-6.9), la retención objetivo si tiene hechos y el ritmo si tiene ejemplos resueltos. Un
   * objetivo que aún no se ha practicado no tiene ninguno. Rechaza un dominio o un objetivo que no existen.
   */
  consultarAsignaciones(peticion: PeticionDeAsignaciones): Resultado<AsignacionesDeObjetivo>;
  /** La sección de los parámetros que enseña «Ajustes» (PLAN-9): solo ahí, y no en «Hoy», las sesiones ni el bucle. */
  consultarAjustesDeParametros(): Resultado<SeccionDeParametros>;
}
