import { describe, expect, it } from 'vitest';
import { PASOS_DEL_BUCLE, siguientePaso } from '../../../../src/dominio/bucl/pasos.ts';

describe('PASOS_DEL_BUCLE', () => {
  it('@BUCL-2.1 son cinco, en el orden del informe', () => {
    expect(PASOS_DEL_BUCLE).toStrictEqual(['resultados', 'calibracion', 'ajuste_ayuda', 'repasos', 'revision_plan']);
  });
});

describe('siguientePaso', () => {
  it('@BUCL-2.1 cada paso lleva al siguiente de la lista', () => {
    expect(siguientePaso('resultados')).toBe('calibracion');
    expect(siguientePaso('calibracion')).toBe('ajuste_ayuda');
    expect(siguientePaso('ajuste_ayuda')).toBe('repasos');
    expect(siguientePaso('repasos')).toBe('revision_plan');
  });

  it('@BUCL-3.1 tras la revisión del plan no hay más pasos: el bucle se acaba con la intención', () => {
    expect(siguientePaso('revision_plan')).toBeUndefined();
  });
});
