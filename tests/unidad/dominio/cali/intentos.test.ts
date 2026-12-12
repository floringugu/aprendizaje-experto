import { describe, expect, it } from 'vitest';
import {
  confianzaEnLaEscala,
  cuenta,
  type IntentoDeCalibracion,
  type OrigenDelIntento,
  ultimoIntentoDeCadaItem,
} from '../../../../src/dominio/cali/intentos.ts';

interface CambiosDelIntento {
  item?: string;
  objetivo?: string;
  correcta?: boolean;
  sinAyuda?: boolean;
  reservado?: boolean;
  fecha?: Date;
  origen?: OrigenDelIntento;
  confianza?: number;
}

/** Un intento de práctica del objetivo O1 del ítem I1; `cambios` pisa lo que cada test necesita. */
function intento(cambios: CambiosDelIntento = {}): IntentoDeCalibracion {
  const { origen = 'intento', confianza = 50, ...datos } = cambios;
  const base = {
    item: 'I1',
    objetivo: 'O1',
    correcta: true,
    sinAyuda: true,
    reservado: false,
    fecha: new Date('2026-03-02T10:00:00Z'),
    ...datos,
  };
  return origen === 'reintento' ? { ...base, origen } : { ...base, origen, confianza };
}

describe('cuenta', () => {
  it.each([
    { origen: 'intento' as const, cuenta: true },
    { origen: 'exploracion' as const, cuenta: false },
    { origen: 'prepregunta' as const, cuenta: false },
    { origen: 'reintento' as const, cuenta: false },
  ])('@CALI-2.3 @CALI-2.5 @CALI-2.6 el origen $origen cuenta: $cuenta', ({ origen, cuenta: esperado }) => {
    expect(cuenta(intento({ origen }))).toBe(esperado);
  });

  it('un reservado cuenta como cualquier otro intento (CALI-2.4)', () => {
    expect(cuenta(intento({ reservado: true }))).toBe(true);
  });
});

describe('ultimoIntentoDeCadaItem', () => {
  it('sin intentos no hay último intento de nadie', () => {
    expect(ultimoIntentoDeCadaItem([])).toEqual([]);
  });

  it('@CALI-4.7 @CALI-4.9 @CALI-4.10 deja fuera exploración, prepreguntas y reintentos', () => {
    const intentos = [
      intento({ item: 'I1' }),
      intento({ item: 'I2', origen: 'exploracion' }),
      intento({ item: 'I3', origen: 'prepregunta' }),
      intento({ item: 'I4', origen: 'reintento' }),
    ];
    expect(ultimoIntentoDeCadaItem(intentos).map((i) => i.item)).toEqual(['I1']);
  });

  it('con dos intentos de un ítem manda el de la fecha más reciente, aunque venga antes en la lista', () => {
    const reciente = intento({ confianza: 90, fecha: new Date('2026-03-05T10:00:00Z') });
    const antiguo = intento({ confianza: 10, fecha: new Date('2026-03-02T10:00:00Z') });
    expect(ultimoIntentoDeCadaItem([reciente, antiguo])).toEqual([reciente]);
    expect(ultimoIntentoDeCadaItem([antiguo, reciente])).toEqual([reciente]);
  });

  it('@CALI-5.4 con la misma fecha gana el último de la lista, el hecho más tarde', () => {
    const primero = intento({ confianza: 30 });
    const segundo = intento({ confianza: 70 });
    expect(ultimoIntentoDeCadaItem([primero, segundo])).toEqual([segundo]);
    expect(ultimoIntentoDeCadaItem([segundo, primero])).toEqual([primero]);
  });

  it('un reintento posterior no desbanca al primer intento de la sesión (CALI-4.10)', () => {
    const primero = intento({ item: 'I2', correcta: false, fecha: new Date('2026-03-02T10:00:00Z') });
    const reintento = intento({ item: 'I2', origen: 'reintento', fecha: new Date('2026-03-02T10:05:00Z') });
    expect(ultimoIntentoDeCadaItem([primero, reintento])).toEqual([primero]);
  });

  it('los ítems salen en el orden en que aparecen por primera vez, aunque su último intento venga después', () => {
    const intentos = [
      intento({ item: 'I1', fecha: new Date('2026-03-01T10:00:00Z') }),
      intento({ item: 'I2', fecha: new Date('2026-03-02T10:00:00Z') }),
      intento({ item: 'I1', fecha: new Date('2026-03-09T10:00:00Z') }),
    ];
    expect(ultimoIntentoDeCadaItem(intentos).map((i) => i.item)).toEqual(['I1', 'I2']);
  });
});

describe('confianzaEnLaEscala', () => {
  const escala = { minimo: 0, maximo: 100 };

  it('@CALI-1.2 los dos extremos de la escala valen', () => {
    expect(confianzaEnLaEscala(0, escala)).toBe(true);
    expect(confianzaEnLaEscala(100, escala)).toBe(true);
    expect(confianzaEnLaEscala(55, escala)).toBe(true);
  });

  it('@CALI-1.2 uno por debajo del mínimo o por encima del máximo no vale', () => {
    expect(confianzaEnLaEscala(-1, escala)).toBe(false);
    expect(confianzaEnLaEscala(101, escala)).toBe(false);
  });

  it('@CALI-1.2 la escala es la que se pasa, no una fija', () => {
    expect(confianzaEnLaEscala(5, { minimo: 1, maximo: 5 })).toBe(true);
    expect(confianzaEnLaEscala(0, { minimo: 1, maximo: 5 })).toBe(false);
    expect(confianzaEnLaEscala(6, { minimo: 1, maximo: 5 })).toBe(false);
  });
});
