import { describe, expect, it } from 'vitest';
import { nivelSegunExamenes, type ExamenParaElNivel } from '../../../../src/dominio/tare/nivel-experto.ts';

describe('nivelSegunExamenes', () => {
  const CIFRAS = { requeridos: 2, separacionMeses: 3 };

  /** `'2026-01-15+'` es un examen aprobado ese día (UTC) y `'2026-02-20-'`, uno suspendido; se admite una hora: `'2026-04-15T10:30:00Z+'`. */
  function examen(texto: string): ExamenParaElNivel {
    const aprobado = texto.endsWith('+');
    const fecha = texto.slice(0, -1);
    return { entregadoEn: new Date(fecha.includes('T') ? fecha : `${fecha}T00:00:00Z`), aprobado };
  }

  const nivel = (cifras: typeof CIFRAS, ...examenes: string[]) => nivelSegunExamenes(examenes.map(examen), cifras);
  const iso = (fecha: Date | undefined) => fecha?.toISOString();

  it('@TARE-3.1 dos aprobados separados 3 meses cumplen', () => {
    expect(nivel(CIFRAS, '2026-01-15+', '2026-04-15+')).toStrictEqual({ cumple: true, otroAprobadoDesde: undefined });
  });

  it('@TARE-3.2 un aprobado un día antes de los 3 meses no cumple', () => {
    expect(nivel(CIFRAS, '2026-01-15+', '2026-04-14+').cumple).toBe(false);
  });

  it('@TARE-3.2 un examen suspendido no cuenta, ni siquiera a los 3 meses', () => {
    expect(nivel(CIFRAS, '2026-01-15+', '2026-04-15-').cumple).toBe(false);
  });

  it('@TARE-3.6 los 3 meses cuentan entre los dos aprobados, aunque haya un suspenso entre ellos', () => {
    expect(nivel(CIFRAS, '2026-01-15+', '2026-02-20-', '2026-04-15+').cumple).toBe(true);
  });

  it('@TARE-3.6 un suspenso no empieza a contar la separación: se cuenta desde el aprobado', () => {
    expect(nivel(CIFRAS, '2026-01-15+', '2026-03-01-', '2026-05-30+').cumple).toBe(true);
    expect(nivel(CIFRAS, '2026-01-15-', '2026-03-01+', '2026-05-30+').cumple).toBe(false);
  });

  it('@TARE-3.7 con un solo aprobado no cumple, y un aprobado a partir de 3 meses después da el nivel', () => {
    const resultado = nivel(CIFRAS, '2026-01-15+');

    expect(resultado.cumple).toBe(false);
    expect(iso(resultado.otroAprobadoDesde)).toBe('2026-04-15T00:00:00.000Z');
  });

  it('@TARE-3.7 el aprobado que ya llegó antes de tiempo no cambia la fecha: se cuenta desde el eslabón de la cadena', () => {
    const resultado = nivel(CIFRAS, '2026-01-15+', '2026-02-20+');

    expect(resultado.cumple).toBe(false);
    expect(iso(resultado.otroAprobadoDesde)).toBe('2026-04-15T00:00:00.000Z');
  });

  it('@TARE-3.4 sin ningún examen aprobado no cumple ni hay fecha, aunque haya suspendidos', () => {
    expect(nivel(CIFRAS)).toStrictEqual({ cumple: false, otroAprobadoDesde: undefined });
    expect(nivel(CIFRAS, '2026-01-15-', '2026-04-15-')).toStrictEqual({ cumple: false, otroAprobadoDesde: undefined });
  });

  it('@TARE-3.7 si hacen falta dos aprobados o más, no hay fecha que dar', () => {
    const tres = { requeridos: 3, separacionMeses: 3 };

    expect(nivel(tres, '2026-01-15+').otroAprobadoDesde).toBeUndefined();
    expect(iso(nivel(tres, '2026-01-15+', '2026-04-15+').otroAprobadoDesde)).toBe('2026-07-15T00:00:00.000Z');
    expect(nivel(tres, '2026-01-15+', '2026-04-15+', '2026-07-15+').cumple).toBe(true);
  });

  it('@TARE-3.1 se necesita la cadena entera: con tres requeridos, cada eslabón a 3 meses del anterior', () => {
    const tres = { requeridos: 3, separacionMeses: 3 };

    expect(nivel(tres, '2026-01-15+', '2026-04-15+', '2026-07-14+').cumple).toBe(false);
  });

  it('@TARE-3.1 se toma cada vez el primer aprobado que llega a la separación, no el último', () => {
    // La cadena 01-15, 04-15 se queda en 04-15 aunque haya otro aprobado más tarde; con tres requeridos, el siguiente llega el 07-15.
    const tres = { requeridos: 3, separacionMeses: 3 };

    expect(nivel(tres, '2026-01-15+', '2026-04-15+', '2026-05-01+', '2026-07-15+').cumple).toBe(true);
  });

  it('@TARE-3.1 el orden de entrada no importa: se ordenan por fecha', () => {
    expect(nivel(CIFRAS, '2026-04-15+', '2026-01-15+').cumple).toBe(true);
    expect(iso(nivel(CIFRAS, '2026-03-01+', '2026-01-15+', '2026-02-20+').otroAprobadoDesde)).toBe(
      '2026-04-15T00:00:00.000Z',
    );
  });

  it('@TARE-3.1 no modifica la lista de exámenes que recibe', () => {
    const examenes = [examen('2026-04-15+'), examen('2026-01-15+')];

    nivelSegunExamenes(examenes, CIFRAS);

    expect(examenes.map(({ entregadoEn }) => iso(entregadoEn))).toStrictEqual([
      '2026-04-15T00:00:00.000Z',
      '2026-01-15T00:00:00.000Z',
    ]);
  });

  it('@TARE-3.2 el mes de llegada sin ese día cuenta su último día: del 31 de agosto, el 30 de noviembre', () => {
    expect(nivel(CIFRAS, '2026-08-31+', '2026-11-29+').cumple).toBe(false);
    expect(nivel(CIFRAS, '2026-08-31+', '2026-11-30+').cumple).toBe(true);
    expect(iso(nivel(CIFRAS, '2026-08-31+').otroAprobadoDesde)).toBe('2026-11-30T00:00:00.000Z');
  });

  it('@TARE-3.2 el recorte al último día del mes tiene en cuenta los años bisiestos', () => {
    const unMes = { requeridos: 2, separacionMeses: 1 };

    expect(iso(nivel(unMes, '2028-01-31+').otroAprobadoDesde)).toBe('2028-02-29T00:00:00.000Z');
    expect(iso(nivel(unMes, '2026-01-31+').otroAprobadoDesde)).toBe('2026-02-28T00:00:00.000Z');
  });

  it('@TARE-3.2 los meses cruzan el año: del 15 de noviembre, el 15 de febrero siguiente', () => {
    expect(iso(nivel(CIFRAS, '2026-11-15+').otroAprobadoDesde)).toBe('2027-02-15T00:00:00.000Z');
    expect(nivel(CIFRAS, '2026-11-15+', '2027-02-15+').cumple).toBe(true);
  });

  it('@TARE-3.2 la hora del día cuenta: el aprobado debe llegar a la hora UTC del eslabón', () => {
    expect(nivel(CIFRAS, '2026-01-15T10:30:00Z+', '2026-04-15T10:29:59Z+').cumple).toBe(false);
    expect(nivel(CIFRAS, '2026-01-15T10:30:00Z+', '2026-04-15T10:30:00Z+').cumple).toBe(true);
    expect(iso(nivel(CIFRAS, '2026-01-15T10:30:00Z+').otroAprobadoDesde)).toBe('2026-04-15T10:30:00.000Z');
  });

  it('@TARE-3.2 el recorte al último día también conserva la hora', () => {
    expect(iso(nivel(CIFRAS, '2026-08-31T23:15:00Z+').otroAprobadoDesde)).toBe('2026-11-30T23:15:00.000Z');
  });

  it('@TARE-3.1 las cifras no son fijas: con un solo examen requerido, un aprobado basta', () => {
    expect(nivel({ requeridos: 1, separacionMeses: 3 }, '2026-01-15+')).toStrictEqual({
      cumple: true,
      otroAprobadoDesde: undefined,
    });
    expect(nivel({ requeridos: 1, separacionMeses: 3 }).otroAprobadoDesde).toBeUndefined();
  });

  it('@TARE-3.1 con separación de 0 meses, dos aprobados cualesquiera, incluso el mismo día, cumplen', () => {
    expect(nivel({ requeridos: 2, separacionMeses: 0 }, '2026-01-15+', '2026-01-15+').cumple).toBe(true);
  });
});
