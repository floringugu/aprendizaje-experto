import { CENTESIMAS_POR_UNIDAD } from './unidades.ts';

/** Una proporción de 0 a 1 como porcentaje entero de 0 a 100, redondeado: 0,85 es 85 y 7/8 es 88. */
export function enPorcentaje(proporcion: number): number {
  return Math.round(proporcion * CENTESIMAS_POR_UNIDAD);
}

/** Las preguntas acertadas y las que cuentan (las dudosas no): lo que sale de corregir un examen o uno de sus objetivos. */
export interface CuentaDeAciertos {
  readonly acertadas: number;
  readonly cuentan: number;
}

/** `acertadas / cuentan`, de 0 a 1; 0 si no cuenta ninguna pregunta, porque 0 / 0 no es un número. */
export function proporcionDeAcierto({ acertadas, cuentan }: CuentaDeAciertos): number {
  return cuentan === 0 ? 0 : acertadas / cuentan;
}

/** El acierto como porcentaje entero de 0 a 100 (`enPorcentaje` de `proporcionDeAcierto`); 0 si no cuenta ninguna pregunta. */
export function porcentajeDeAcierto(cuenta: CuentaDeAciertos): number {
  return enPorcentaje(proporcionDeAcierto(cuenta));
}
