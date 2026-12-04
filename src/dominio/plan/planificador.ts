// Lo puro del planificador de repasos (PLAN): SM-2 para los hechos y «fracción × horizonte» para los
// problemas. FSRS no está aquí: es una librería detrás del puerto `PlanificadorFsrs` (plan §0), y lo
// llama la aplicación. Todas las fechas son instantes; los días se cuentan como 24 horas, en UTC.

import {
  CENTESIMAS_POR_UNIDAD,
  MS_POR_DIA,
  SM2_CALIDAD_DEL_ACIERTO,
  SM2_CALIDAD_MAXIMA,
  SM2_FACTOR_BAJA_POR_PUNTO,
  SM2_FACTOR_BAJA_POR_PUNTO_AL_CUADRADO,
  SM2_FACTOR_INICIAL,
  SM2_FACTOR_MINIMO,
  SM2_FACTOR_SUBE,
  SM2_SEGUNDO_INTERVALO_DIAS,
} from '../comun/unidades.ts';

/**
 * Lo que SM-2 recuerda de un ítem tras su último repaso (Woźniak, 1990). Un ítem sin memoria es el que
 * SM-2 aún no ha programado: cero repeticiones y el factor de partida, 2,5.
 */
export interface MemoriaSm2 {
  /** Aciertos seguidos desde el último fallo. */
  readonly repeticiones: number;
  /** Días entre este repaso y el siguiente. */
  readonly intervaloDias: number;
  /** El factor de facilidad, que nunca baja de 1,3. */
  readonly factor: number;
}

/** Lo que deja un repaso con SM-2: la memoria nueva del ítem y la fecha de su siguiente repaso. */
export interface RepasoSm2 {
  readonly memoria: MemoriaSm2;
  readonly fecha: Date;
}

/** Lo que SM-2 sabe de un ítem que aún no ha programado: ninguna repetición y el factor de partida. */
const MEMORIA_INICIAL: MemoriaSm2 = { repeticiones: 0, intervaloDias: 0, factor: SM2_FACTOR_INICIAL };

/** Un fallo es calidad 0, la peor de la escala de SM-2. */
const SM2_CALIDAD_DEL_FALLO = 0;

/** El intervalo tras el primer acierto seguido, y el que deja un fallo, es de 1 día. */
const PRIMER_INTERVALO_DIAS = 1;

/**
 * Redondea a dos decimales. Los números de SM-2 (el factor, 2,5 − 0,8 = 1,7) tienen dos decimales, pero la
 * coma flotante deja restos como 1,7000000000000002, y con ellos `ceil(25 × 2,2)` sería 56 y no 55.
 */
function sinRuido(valor: number): number {
  return Math.round(valor * CENTESIMAS_POR_UNIDAD) / CENTESIMAS_POR_UNIDAD;
}

/** El factor tras un repaso de esa calidad: el paso 5 de Woźniak, con el mínimo de 1,3. */
function factorTras(factor: number, calidad: number): number {
  const falta = SM2_CALIDAD_MAXIMA - calidad;
  const nuevo =
    factor + SM2_FACTOR_SUBE - falta * (SM2_FACTOR_BAJA_POR_PUNTO + falta * SM2_FACTOR_BAJA_POR_PUNTO_AL_CUADRADO);
  return sinRuido(Math.max(SM2_FACTOR_MINIMO, nuevo));
}

/** Los días hasta el repaso siguiente a un acierto: 1, 6 y, desde la tercera repetición, anterior × factor. */
function intervaloTrasAcierto({ repeticiones, intervaloDias, factor }: MemoriaSm2): number {
  if (repeticiones === 0) {
    return PRIMER_INTERVALO_DIAS;
  }
  if (repeticiones === 1) {
    return SM2_SEGUNDO_INTERVALO_DIAS;
  }
  return Math.ceil(sinRuido(intervaloDias * factor));
}

function memoriaTrasAcierto(anterior: MemoriaSm2): MemoriaSm2 {
  return {
    repeticiones: anterior.repeticiones + 1,
    intervaloDias: intervaloTrasAcierto(anterior),
    factor: factorTras(anterior.factor, SM2_CALIDAD_DEL_ACIERTO),
  };
}

/** Un fallo vuelve a empezar las repeticiones, pero no devuelve el factor a 2,5 (paso 6 de Woźniak). */
function memoriaTrasFallo(anterior: MemoriaSm2): MemoriaSm2 {
  return {
    repeticiones: 0,
    intervaloDias: PRIMER_INTERVALO_DIAS,
    factor: factorTras(anterior.factor, SM2_CALIDAD_DEL_FALLO),
  };
}

/**
 * El repaso que deja una respuesta con SM-2, con `memoria` como estaba antes (`undefined` la primera vez).
 * Solo hay acierto o fallo (decisión 3 del «Mecanismo» de PLAN):
 * - el acierto es calidad 4: suma una repetición, y el intervalo es 1 día con la primera, 6 con la
 *   segunda y, después, el anterior por el factor, redondeado hacia arriba (@PLAN-2.1). El factor no cambia;
 * - el fallo es calidad 0: las repeticiones vuelven a cero y el intervalo, a 1 día (@PLAN-2.2), y el factor
 *   baja 0,8, sin pasar de 1,3.
 *
 * El factor cambia con el paso 5 de Woźniak, `EF' = EF + 0,1 − (5 − q)·(0,08 + (5 − q)·0,02)`, y el
 * siguiente repaso es `ahora` más el intervalo, en días de 24 horas.
 */
export function siguienteSm2(memoria: MemoriaSm2 | undefined, correcta: boolean, ahora: Date): RepasoSm2 {
  const anterior = memoria ?? MEMORIA_INICIAL;
  const nueva = correcta ? memoriaTrasAcierto(anterior) : memoriaTrasFallo(anterior);
  return { memoria: nueva, fecha: new Date(ahora.getTime() + nueva.intervaloDias * MS_POR_DIA) };
}

/**
 * El siguiente repaso de un problema: `ahora` más `fraccion × horizonteDias` días, contados en
 * milisegundos y sin redondear a días (0,3 × 7 son 2 días, 2 horas y 24 minutos, @PLAN-3.1). No depende
 * de si acertó (@PLAN-3.3).
 */
export function siguientePorHorizonte(ahora: Date, fraccion: number, horizonteDias: number): Date {
  // Se redondea al milisegundo porque `Date` trunca: 0,35 × 1 día da 30239999,999999996 ms y saldría un
  // milisegundo antes.
  return new Date(ahora.getTime() + Math.round(fraccion * horizonteDias * MS_POR_DIA));
}
