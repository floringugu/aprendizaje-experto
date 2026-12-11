import { describe, expect, it } from 'vitest';
import { enPorcentaje } from '../../../../src/dominio/comun/porcentaje.ts';

// Es el refactor de la deuda D-TARE-5, no un escenario: los tests dicen qué número sale.
describe('enPorcentaje', () => {
  it('D-TARE-5 convierte una proporción de 0 a 1 en un porcentaje entero', () => {
    expect(enPorcentaje(0)).toBe(0);
    expect(enPorcentaje(0.85)).toBe(85);
    expect(enPorcentaje(1)).toBe(100);
  });

  it('D-TARE-5 redondea al entero más cercano', () => {
    expect(enPorcentaje(7 / 8)).toBe(88);
    expect(enPorcentaje(1 / 3)).toBe(33);
  });
});
