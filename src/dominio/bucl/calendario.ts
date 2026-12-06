import { MS_POR_DIA } from '../comun/unidades.ts';

/** Cuándo toca el bucle que sigue a uno que empezó en `base`: `periodicidadDias` días después, hora incluida (BUCL-1.1). */
export function proximoBucle(base: Date, periodicidadDias: number): Date {
  return new Date(base.getTime() + periodicidadDias * MS_POR_DIA);
}

/** Si en `ahora` ya han pasado los días de la periodicidad desde `base`; justo al cumplirlos, ya toca (BUCL-1.1, BUCL-1.4). */
export function tocaElBucle(base: Date, ahora: Date, periodicidadDias: number): boolean {
  // `>=`: justo al cumplirse el plazo ya toca (BUCL-1.4).
  return ahora.getTime() >= proximoBucle(base, periodicidadDias).getTime();
}
