import { describe, expect, it } from 'vitest';
import { diferenciaDeLaSemana, type SemanaDelBucle } from '../../../../src/dominio/cali/diferencia.ts';
import type { IntentoDeCalibracion } from '../../../../src/dominio/cali/intentos.ts';

/** El contexto de una fila de las tablas del feature. */
type Contexto = 'practica' | 'exploracion' | 'prepregunta' | 'reintento' | 'transferencia';

interface Fila {
  item: string;
  contexto: Contexto;
  /** Vacía en el reintento, que no pide confianza. */
  confianza?: number;
  correcta: boolean;
}

/** La semana de los escenarios: del domingo 1 de marzo (excluido) al domingo 8 (incluido). */
const SEMANA: SemanaDelBucle = { desde: new Date('2026-03-01T12:00:00Z'), hasta: new Date('2026-03-08T12:00:00Z') };
const DENTRO_DE_LA_SEMANA = new Date('2026-03-05T10:00:00Z');

/** Traduce una fila de la tabla del feature a un intento de la semana: transferencia es un reservado. */
function intentoDeFila(fila: Fila): IntentoDeCalibracion {
  const base = {
    item: fila.item,
    objetivo: 'O1',
    correcta: fila.correcta,
    sinAyuda: true,
    reservado: fila.contexto === 'transferencia',
    fecha: DENTRO_DE_LA_SEMANA,
  };
  if (fila.contexto === 'reintento') return { ...base, origen: 'reintento' };
  const origen = fila.contexto === 'practica' || fila.contexto === 'transferencia' ? 'intento' : fila.contexto;
  return { ...base, origen, confianza: fila.confianza ?? 0 };
}

function deTabla(filas: Fila[]): IntentoDeCalibracion[] {
  return filas.map(intentoDeFila);
}

/** Un intento de práctica con la fecha pedida, para las pruebas de los bordes de la semana. */
function intentoEl(fecha: Date, confianza = 80): IntentoDeCalibracion {
  return {
    item: 'I1',
    objetivo: 'O1',
    correcta: true,
    sinAyuda: true,
    reservado: false,
    fecha,
    origen: 'intento',
    confianza,
  };
}

describe('diferenciaDeLaSemana', () => {
  it('@CALI-2.1 la calibración es la diferencia media entre confianza y acierto', () => {
    const intentos = deTabla([
      { item: 'I1', contexto: 'practica', confianza: 90, correcta: true },
      { item: 'I2', contexto: 'practica', confianza: 80, correcta: false },
      { item: 'I3', contexto: 'practica', confianza: 70, correcta: true },
      { item: 'I4', contexto: 'practica', confianza: 60, correcta: false },
    ]);
    expect(diferenciaDeLaSemana(intentos, SEMANA)).toEqual({ confianzaMedia: 75, acierto: 50, diferencia: 25 });
  });

  it('@CALI-2.2 sin respuestas en la semana no hay calibración', () => {
    expect(diferenciaDeLaSemana([], SEMANA)).toBeUndefined();
  });

  it('@CALI-2.3 el intento de exploración no entra en la calibración', () => {
    const intentos = deTabla([
      { item: 'I1', contexto: 'practica', confianza: 80, correcta: true },
      { item: 'I2', contexto: 'practica', confianza: 60, correcta: false },
      { item: 'I3', contexto: 'exploracion', confianza: 90, correcta: false },
    ]);
    expect(diferenciaDeLaSemana(intentos, SEMANA)).toEqual({ confianzaMedia: 70, acierto: 50, diferencia: 20 });
  });

  it('@CALI-2.4 los reservados sí entran en la calibración', () => {
    const intentos = deTabla([
      { item: 'I1', contexto: 'practica', confianza: 80, correcta: true },
      { item: 'I2', contexto: 'practica', confianza: 60, correcta: true },
      { item: 'I3', contexto: 'transferencia', confianza: 90, correcta: false },
      { item: 'I4', contexto: 'transferencia', confianza: 70, correcta: false },
    ]);
    expect(diferenciaDeLaSemana(intentos, SEMANA)).toEqual({ confianzaMedia: 75, acierto: 50, diferencia: 25 });
  });

  it('@CALI-2.5 las prepreguntas no entran en la calibración', () => {
    const intentos = deTabla([
      { item: 'I1', contexto: 'practica', confianza: 80, correcta: true },
      { item: 'I2', contexto: 'practica', confianza: 60, correcta: false },
      { item: 'I3', contexto: 'prepregunta', confianza: 90, correcta: false },
      { item: 'I4', contexto: 'prepregunta', confianza: 70, correcta: false },
    ]);
    expect(diferenciaDeLaSemana(intentos, SEMANA)).toEqual({ confianzaMedia: 70, acierto: 50, diferencia: 20 });
  });

  it('@CALI-2.6 los reintentos de la misma sesión no entran en la calibración', () => {
    const intentos = deTabla([
      { item: 'I1', contexto: 'practica', confianza: 80, correcta: true },
      { item: 'I2', contexto: 'practica', confianza: 60, correcta: false },
      { item: 'I2', contexto: 'reintento', correcta: true },
    ]);
    expect(diferenciaDeLaSemana(intentos, SEMANA)).toEqual({ confianzaMedia: 70, acierto: 50, diferencia: 20 });
  });

  it('si ningún intento cuenta tampoco hay calibración, aunque haya exploración y prepreguntas', () => {
    const intentos = deTabla([
      { item: 'I1', contexto: 'exploracion', confianza: 80, correcta: true },
      { item: 'I2', contexto: 'prepregunta', confianza: 60, correcta: false },
      { item: 'I3', contexto: 'reintento', correcta: true },
    ]);
    expect(diferenciaDeLaSemana(intentos, SEMANA)).toBeUndefined();
  });

  it('@CALI-2.1 la semana excluye el instante del bucle anterior', () => {
    expect(diferenciaDeLaSemana([intentoEl(SEMANA.desde)], SEMANA)).toBeUndefined();
  });

  it('@CALI-2.1 la semana incluye el instante del bucle actual', () => {
    const resultado = diferenciaDeLaSemana([intentoEl(SEMANA.hasta)], SEMANA);
    expect(resultado?.confianzaMedia).toBe(80);
  });

  it('@CALI-2.1 lo anterior al bucle anterior y lo posterior al actual quedan fuera', () => {
    const antes = intentoEl(new Date(SEMANA.desde.getTime() - 1), 10);
    const despues = intentoEl(new Date(SEMANA.hasta.getTime() + 1), 20);
    const dentro = intentoEl(DENTRO_DE_LA_SEMANA, 60);
    expect(diferenciaDeLaSemana([antes, dentro, despues], SEMANA)?.confianzaMedia).toBe(60);
  });

  it('el acierto cuenta `correcta` aunque no fuera sin ayuda', () => {
    const conAyuda: IntentoDeCalibracion = { ...intentoEl(DENTRO_DE_LA_SEMANA, 70), sinAyuda: false };
    expect(diferenciaDeLaSemana([conAyuda], SEMANA)).toEqual({ confianzaMedia: 70, acierto: 100, diferencia: -30 });
  });

  it('cuenta todos los intentos de la semana, no solo el último de cada ítem', () => {
    const intentos = [
      { ...intentoEl(new Date('2026-03-03T10:00:00Z'), 40), correcta: false },
      intentoEl(new Date('2026-03-06T10:00:00Z'), 80),
    ];
    expect(diferenciaDeLaSemana(intentos, SEMANA)).toEqual({ confianzaMedia: 60, acierto: 50, diferencia: 10 });
  });

  it('no redondea: la confianza media, el acierto y la diferencia salen con sus decimales', () => {
    const intentos = [
      { ...intentoEl(DENTRO_DE_LA_SEMANA, 70), item: 'I1' },
      { ...intentoEl(DENTRO_DE_LA_SEMANA, 70), item: 'I2', correcta: false },
      { ...intentoEl(DENTRO_DE_LA_SEMANA, 75), item: 'I3', correcta: false },
    ];
    const resultado = diferenciaDeLaSemana(intentos, SEMANA);
    expect(resultado?.confianzaMedia).toBeCloseTo(71.6667, 4);
    expect(resultado?.acierto).toBeCloseTo(33.3333, 4);
    expect(resultado?.diferencia).toBeCloseTo(38.3333, 4);
  });
});
