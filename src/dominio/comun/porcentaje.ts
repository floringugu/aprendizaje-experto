import { CENTESIMAS_POR_UNIDAD } from './unidades.ts';

/** Una proporción de 0 a 1 como porcentaje entero de 0 a 100, redondeado: 0,85 es 85 y 7/8 es 88. */
export function enPorcentaje(proporcion: number): number {
  return Math.round(proporcion * CENTESIMAS_POR_UNIDAD);
}
