const MS_POR_DIA = 24 * 60 * 60 * 1000;

/** Cuándo toca el bucle que sigue a uno que empezó en `base`: `periodicidadDias` días después, hora incluida (BUCL-1.1). */
export function proximoBucle(base: Date, periodicidadDias: number): Date {
  throw new Error('sin implementar');
}

/** Si en `ahora` ya han pasado los días de la periodicidad desde `base`; justo al cumplirlos, ya toca (BUCL-1.1, BUCL-1.4). */
export function tocaElBucle(base: Date, ahora: Date, periodicidadDias: number): boolean {
  throw new Error('sin implementar');
}
