import { describe, expect, it } from 'vitest';
import { fechaEnEspanol } from '../../../../src/aplicacion/pant/pantalla-examen-fechas.ts';

// La fecha en español de las pantallas del examen final (TARE-3.7, TARE-2.7).

describe('fechaEnEspanol', () => {
  it('escribe el día sin cero, el mes en español y el año (TARE-3.7)', () => {
    expect(fechaEnEspanol('2026-01-15')).toBe('15 de enero de 2026');
    expect(fechaEnEspanol('2026-03-05')).toBe('5 de marzo de 2026');
  });

  it('cubre el primer y el último mes del año (TARE-3.7)', () => {
    expect(fechaEnEspanol('2026-01-01')).toBe('1 de enero de 2026');
    expect(fechaEnEspanol('2026-12-31')).toBe('31 de diciembre de 2026');
  });

  it('da bien los doce meses (TARE-3.7)', () => {
    const meses = [
      'enero',
      'febrero',
      'marzo',
      'abril',
      'mayo',
      'junio',
      'julio',
      'agosto',
      'septiembre',
      'octubre',
      'noviembre',
      'diciembre',
    ];
    meses.forEach((mes, indice) => {
      const numero = String(indice + 1).padStart(2, '0');
      expect(fechaEnEspanol(`2027-${numero}-10`)).toBe(`10 de ${mes} de 2027`);
    });
  });

  it('acepta el 29 de febrero de un año bisiesto y no el de otro (TARE-3.7)', () => {
    expect(fechaEnEspanol('2028-02-29')).toBe('29 de febrero de 2028');
    expect(fechaEnEspanol('2027-02-29')).toBe('2027-02-29');
  });

  it('una cadena que no es AAAA-MM-DD válida vuelve tal cual (TARE-3.7)', () => {
    for (const rara of ['', 'ayer', '2026-13-01', '2026-00-10', '2026-04-31', '2026-01-00', '2026-1-5', '15/01/2026']) {
      expect(fechaEnEspanol(rara)).toBe(rara);
    }
  });
});
