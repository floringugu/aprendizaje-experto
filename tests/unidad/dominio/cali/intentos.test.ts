import { describe, expect, it } from 'vitest';
import {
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

  it('con la misma fecha gana el primero de la lista', () => {
    const primero = intento({ confianza: 30 });
    const segundo = intento({ confianza: 70 });
    expect(ultimoIntentoDeCadaItem([primero, segundo])).toEqual([primero]);
    expect(ultimoIntentoDeCadaItem([segundo, primero])).toEqual([segundo]);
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
