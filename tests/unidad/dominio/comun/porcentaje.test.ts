import { describe, expect, it } from 'vitest';
import { enPorcentaje, porcentajeDeAcierto, proporcionDeAcierto } from '../../../../src/dominio/comun/porcentaje.ts';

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

describe('proporcionDeAcierto', () => {
  it('divide las acertadas entre las que cuentan', () => {
    expect(proporcionDeAcierto({ acertadas: 3, cuentan: 4 })).toBe(0.75);
    expect(proporcionDeAcierto({ acertadas: 0, cuentan: 5 })).toBe(0);
  });

  it('da 0 y no NaN si no cuenta ninguna pregunta', () => {
    expect(proporcionDeAcierto({ acertadas: 0, cuentan: 0 })).toBe(0);
  });
});

describe('porcentajeDeAcierto', () => {
  it('da el porcentaje entero redondeado', () => {
    expect(porcentajeDeAcierto({ acertadas: 7, cuentan: 8 })).toBe(88);
    expect(porcentajeDeAcierto({ acertadas: 1, cuentan: 3 })).toBe(33);
    expect(porcentajeDeAcierto({ acertadas: 4, cuentan: 4 })).toBe(100);
  });

  it('da 0 si no cuenta ninguna pregunta', () => {
    expect(porcentajeDeAcierto({ acertadas: 0, cuentan: 0 })).toBe(0);
  });
});
