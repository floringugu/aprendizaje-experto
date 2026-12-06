import { CENTESIMAS_POR_UNIDAD } from '../comun/unidades.ts';
import { cuenta, type IntentoDeCalibracion, type IntentoQueCuenta } from './intentos.ts';

/** La semana del bucle: lo posterior al bucle anterior (`desde`, excluido) hasta el bucle actual (`hasta`, incluido). */
export interface SemanaDelBucle {
  readonly desde: Date;
  readonly hasta: Date;
}

/** Confianza media, acierto y su diferencia de una semana, en puntos de 0 a 100, sin redondear. */
export interface DiferenciaDeLaSemana {
  readonly confianzaMedia: number;
  readonly acierto: number;
  /** `confianzaMedia - acierto`: positiva si la confianza supera al acierto (CALI-2.1). */
  readonly diferencia: number;
}

/**
 * La calibración de la última semana (CALI-2): la confianza media de los intentos que cuentan de la semana, su
 * acierto (la fracción de `correcta`) y la diferencia. No cuentan la exploración, las prepreguntas ni los
 * reintentos; los reservados sí (CALI-2.3 a CALI-2.6). Es `undefined` si ninguno cuenta (CALI-2.2).
 */
export function diferenciaDeLaSemana(
  intentos: readonly IntentoDeCalibracion[],
  semana: SemanaDelBucle,
): DiferenciaDeLaSemana | undefined {
  const delaSemana = intentos.filter(cuenta).filter((intento) => esDeLaSemana(intento, semana));
  if (delaSemana.length === 0) return undefined;
  const confianzaMedia = delaSemana.reduce((suma, intento) => suma + intento.confianza, 0) / delaSemana.length;
  const aciertos = delaSemana.filter((intento) => intento.correcta).length;
  // Se multiplica antes de dividir para que 2 de 4 dé justo 50 y no un 0,5 · 100 con ruido de coma flotante.
  const acierto = (aciertos * CENTESIMAS_POR_UNIDAD) / delaSemana.length;
  return { confianzaMedia, acierto, diferencia: confianzaMedia - acierto };
}

/** La semana es `(desde, hasta]`: lo del bucle anterior ya se calibró entonces, y lo del bucle actual entra ya. */
function esDeLaSemana(intento: IntentoQueCuenta, semana: SemanaDelBucle): boolean {
  return intento.fecha.getTime() > semana.desde.getTime() && intento.fecha.getTime() <= semana.hasta.getTime();
}
