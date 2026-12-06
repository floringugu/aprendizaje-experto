import { describe, expect, it } from 'vitest';
import { aciertoPorObjetivo, type IntentoDeLaSemana } from '../../../../src/dominio/bucl/semana.ts';

/** `total` intentos del objetivo, de los que `acertados` son correctos. */
function intentos(objetivo: string, acertados: number, total: number): IntentoDeLaSemana[] {
  return Array.from({ length: total }, (_, i) => ({ objetivo, correcta: i < acertados }));
}

describe('aciertoPorObjetivo', () => {
  it('@BUCL-2.2 18 de 20 es 0,9', () => {
    expect(aciertoPorObjetivo(intentos('O1', 18, 20))).toStrictEqual({ O1: 0.9 });
  });

  it('@BUCL-2.2 sin intentos no hay ningún objetivo', () => {
    expect(aciertoPorObjetivo([])).toStrictEqual({});
  });

  it('@BUCL-2.2 todo acertado da 1 y todo fallado da 0', () => {
    expect(aciertoPorObjetivo([...intentos('O1', 3, 3), ...intentos('O2', 0, 2)])).toStrictEqual({ O1: 1, O2: 0 });
  });

  it('@BUCL-2.2 cada objetivo cuenta solo sus intentos, y las claves siguen el orden de primera aparición', () => {
    const mezclados: IntentoDeLaSemana[] = [
      { objetivo: 'O2', correcta: true },
      { objetivo: 'O1', correcta: false },
      { objetivo: 'O2', correcta: false },
      { objetivo: 'O1', correcta: false },
      { objetivo: 'O1', correcta: true },
      { objetivo: 'O2', correcta: true },
    ];
    const resultado = aciertoPorObjetivo(mezclados);
    expect(Object.keys(resultado)).toStrictEqual(['O2', 'O1']);
    expect(resultado['O2']).toBeCloseTo(2 / 3);
    expect(resultado['O1']).toBeCloseTo(1 / 3);
  });
});
