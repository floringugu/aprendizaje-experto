/** Los cinco pasos del bucle semanal, en el orden del informe (BUCL-2.1). */
export type ClavePaso = 'resultados' | 'calibracion' | 'ajuste_ayuda' | 'repasos' | 'revision_plan';

/** Los pasos del bucle, en el orden en que se presentan. */
export const PASOS_DEL_BUCLE: readonly ClavePaso[] = [
  'resultados',
  'calibracion',
  'ajuste_ayuda',
  'repasos',
  'revision_plan',
];

/** El paso que sigue a `paso`, o `undefined` si es el último: el bucle se acaba con la intención (BUCL-3.1). */
export function siguientePaso(paso: ClavePaso): ClavePaso | undefined {
  const posicion = PASOS_DEL_BUCLE.indexOf(paso);
  return PASOS_DEL_BUCLE[posicion + 1];
}
