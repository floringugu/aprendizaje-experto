import { CENTESIMAS_POR_UNIDAD } from '../../dominio/comun/unidades.ts';

// Cómo salen de la aplicación dos datos que las pantallas enseñan tal cual: los días y los porcentajes.

/** El día de una fecha en AAAA-MM-DD, en UTC (`toISOString` siempre da UTC): se quita la hora, desde la «T». */
export function soloElDia(fecha: Date): string {
  return fecha.toISOString().replace(/T.*$/, '');
}

/** Una proporción de 0 a 1 como porcentaje entero de 0 a 100, redondeado: 0,85 es 85 y 7/8 es 88. */
export function enPorcentaje(proporcion: number): number {
  return Math.round(proporcion * CENTESIMAS_POR_UNIDAD);
}
