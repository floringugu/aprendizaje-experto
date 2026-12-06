import { describe, expect, it } from 'vitest';
import type { IntentoDeCalibracion, OrigenDelIntento } from '../../../../src/dominio/cali/intentos.ts';
import {
  type EntradaDeTarjetas,
  type IntentoDePrueba,
  tarjetasDeRetencion,
} from '../../../../src/dominio/cali/tarjetas.ts';

/** Un día de práctica, antes de la prueba de retención. */
const DIA_DE_PRACTICA = new Date('2026-03-02T10:00:00Z');
/** Un repaso posterior a la práctica y anterior a la prueba. */
const DIA_DE_REPASO = new Date('2026-03-16T10:00:00Z');
const DIA_DE_PRUEBA = new Date('2026-03-30T10:00:00Z');
const DIA_POSTERIOR = new Date('2026-04-06T10:00:00Z');

interface CambiosDelPrevio {
  fecha?: Date;
  origen?: OrigenDelIntento;
}

/** Un intento previo del ítem `item` de O1 con la confianza `confianza`; por defecto, de práctica. */
function previo(item: string, confianza: number, cambios: CambiosDelPrevio = {}): IntentoDeCalibracion {
  const { fecha = DIA_DE_PRACTICA, origen = 'intento' } = cambios;
  const base = { item, objetivo: 'O1', correcta: true, sinAyuda: true, reservado: false, fecha };
  return origen === 'reintento' ? { ...base, origen } : { ...base, origen, confianza };
}

interface CambiosDeLaPrueba {
  correcta?: boolean;
  reservado?: boolean;
  fecha?: Date;
}

/** El intento del ítem en la prueba de retención: por defecto acertado, no reservado y hecho el día de la prueba. */
function enLaPrueba(item: string, cambios: CambiosDeLaPrueba = {}): IntentoDePrueba {
  return { item, correcta: true, reservado: false, fecha: DIA_DE_PRUEBA, ...cambios };
}

/** La entrada de los antecedentes del feature: semanas 1 y 4, prueba de la semana 4, confianza alta 80 y mínimo 5. */
function entrada(cambios: Partial<EntradaDeTarjetas>): EntradaDeTarjetas {
  return {
    objetivo: 'O1',
    semana: 4,
    semanasDeRetencion: [1, 4],
    prueba: [],
    previos: [],
    confianzaAltaMinima: 80,
    minimoItems: 5,
    ...cambios,
  };
}

/** Los ítems de `n` ítems llamados `<prefijo>1`, `<prefijo>2`… */
function nombres(prefijo: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => `${prefijo}${String(i + 1)}`);
}

/** Los ítems que tienen tarjeta, o `undefined` si no se enseña ninguna. */
function itemsConTarjeta(cambios: Partial<EntradaDeTarjetas>): string[] | undefined {
  return tarjetasDeRetencion(entrada(cambios))?.tarjetas.map((tarjeta) => tarjeta.item);
}

/** Una prueba de `n` ítems I1…In, todos con un previo de confianza 85 y acertados. */
function pruebaDeSeguros(n: number): Partial<EntradaDeTarjetas> {
  const items = nombres('I', n);
  return { prueba: items.map((item) => enLaPrueba(item)), previos: items.map((item) => previo(item, 85)) };
}

describe('tarjetasDeRetencion', () => {
  it('@CALI-5.1 hay una tarjeta por cada ítem dado por seguro y se cuenta cuántas siguen en pie', () => {
    const seguros = nombres('S', 12);
    const dudosos = nombres('D', 8);
    // Acierta 6 de los 12 seguros y 4 de los 8 con menos confianza.
    const prueba = [
      ...seguros.map((item, i) => enLaPrueba(item, { correcta: i < 6 })),
      ...dudosos.map((item, i) => enLaPrueba(item, { correcta: i < 4 })),
    ];
    const previos = [...seguros.map((item) => previo(item, 85)), ...dudosos.map((item) => previo(item, 60))];
    const resultado = tarjetasDeRetencion(entrada({ prueba, previos }));
    expect(resultado?.objetivo).toBe('O1');
    expect(resultado?.recuento).toBe('Siguen en pie 6 de 12');
    expect(resultado?.tarjetas.map((tarjeta) => tarjeta.item)).toEqual(seguros);
    expect(resultado?.tarjetas.filter((tarjeta) => tarjeta.estado === 'sigue_en_pie')).toHaveLength(6);
    expect(resultado?.tarjetas.filter((tarjeta) => tarjeta.estado === 'fallada_en_la_prueba')).toHaveLength(6);
  });

  it.each([
    { confianza: 79, resultado: undefined },
    { confianza: 80, resultado: ['I1'] },
  ])(
    '@CALI-5.2 con una confianza del $confianza % los ítems con tarjeta son $resultado',
    ({ confianza, resultado }) => {
      const cambios = { minimoItems: 1, prueba: [enLaPrueba('I1')], previos: [previo('I1', confianza)] };
      expect(itemsConTarjeta(cambios)).toEqual(resultado);
    },
  );

  it('@CALI-5.3 la confianza alta se lee de la configuración: con 90 solo I2 tiene tarjeta', () => {
    const cambios = {
      minimoItems: 1,
      confianzaAltaMinima: 90,
      prueba: [enLaPrueba('I1'), enLaPrueba('I2')],
      previos: [previo('I1', 85), previo('I2', 90)],
    };
    expect(itemsConTarjeta(cambios)).toEqual(['I2']);
  });

  it('@CALI-5.4 cuenta la confianza del último intento antes de la prueba: solo I2 tiene tarjeta', () => {
    const cambios = {
      minimoItems: 1,
      prueba: [enLaPrueba('I1'), enLaPrueba('I2')],
      previos: [
        previo('I1', 90),
        previo('I1', 60, { fecha: DIA_DE_REPASO }),
        previo('I2', 60),
        previo('I2', 90, { fecha: DIA_DE_REPASO }),
      ],
    };
    expect(itemsConTarjeta(cambios)).toEqual(['I2']);
  });

  it('@CALI-5.5 ni los reservados ni la exploración dan tarjeta: solo I3 la tiene', () => {
    const cambios = {
      minimoItems: 1,
      prueba: [enLaPrueba('I1', { reservado: true }), enLaPrueba('I2'), enLaPrueba('I3')],
      previos: [previo('I1', 95), previo('I2', 95, { origen: 'exploracion' }), previo('I3', 95)],
    };
    expect(itemsConTarjeta(cambios)).toEqual(['I3']);
  });

  it('@CALI-5.6 la tarjeta de un ítem fallado lleva la confianza que declaró', () => {
    // Abrir la tarjeta (ver el enunciado del contenido, no escribir en respuestas.csv, no cambiar la fase ni
    // los repasos) no es de esta función: es del bucle. Aquí solo se prueba el dato que la tarjeta enseña.
    const cambios = {
      minimoItems: 1,
      prueba: [enLaPrueba('I1', { correcta: false })],
      previos: [previo('I1', 90), previo('I1', 85, { fecha: DIA_DE_REPASO })],
    };
    expect(tarjetasDeRetencion(entrada(cambios))?.tarjetas).toEqual([
      { item: 'I1', estado: 'fallada_en_la_prueba', confianza: 85 },
    ]);
  });

  it('@CALI-5.7 con 4 tarjetas y un mínimo de 5 no se enseña ninguna', () => {
    expect(tarjetasDeRetencion(entrada(pruebaDeSeguros(4)))).toBeUndefined();
  });

  it('@CALI-5.7 con exactamente el mínimo de tarjetas se enseñan', () => {
    expect(itemsConTarjeta(pruebaDeSeguros(5))).toEqual(nombres('I', 5));
  });

  it('@CALI-5.7 sin ninguna tarjeta tampoco se enseña nada, aunque el mínimo sea 1', () => {
    expect(tarjetasDeRetencion(entrada({ minimoItems: 1, prueba: [enLaPrueba('I1')] }))).toBeUndefined();
  });

  it.each([
    { semanas: [1, 4], hecha: 1, tarjetas: undefined },
    { semanas: [1, 4], hecha: 4, tarjetas: 6 },
    { semanas: [2, 8], hecha: 4, tarjetas: undefined },
    { semanas: [2, 8], hecha: 8, tarjetas: 6 },
    // La última semana es la mayor aunque la lista no venga ordenada.
    { semanas: [4, 1], hecha: 4, tarjetas: 6 },
    { semanas: [4, 1], hecha: 1, tarjetas: undefined },
  ])(
    '@CALI-5.8 con las semanas $semanas y la prueba de la semana $hecha salen $tarjetas tarjetas',
    ({ semanas, hecha, tarjetas }) => {
      const resultado = itemsConTarjeta({ ...pruebaDeSeguros(6), semanasDeRetencion: semanas, semana: hecha });
      expect(resultado?.length).toBe(tarjetas);
    },
  );

  it('@CALI-5.10 una confianza declarada solo en una prepregunta no da tarjeta: solo I2 la tiene', () => {
    const cambios = {
      minimoItems: 1,
      prueba: [enLaPrueba('I1'), enLaPrueba('I2')],
      previos: [previo('I1', 95, { origen: 'prepregunta' }), previo('I2', 95)],
    };
    expect(itemsConTarjeta(cambios)).toEqual(['I2']);
  });
});

describe('tarjetasDeRetencion: bordes', () => {
  it('@CALI-5.4 un reintento posterior no cuenta: sigue valiendo la confianza del último intento', () => {
    const previos = [previo('I1', 90), previo('I1', 0, { origen: 'reintento', fecha: DIA_DE_REPASO })];
    const cambios = { minimoItems: 1, prueba: [enLaPrueba('I1')], previos };
    expect(itemsConTarjeta(cambios)).toEqual(['I1']);
  });

  it('@CALI-5.4 los previos de otro ítem no cuentan', () => {
    const cambios = { minimoItems: 1, prueba: [enLaPrueba('I1')], previos: [previo('I2', 95)] };
    expect(itemsConTarjeta(cambios)).toBeUndefined();
  });

  it('@CALI-5.4 sin ningún previo el ítem no se dio por seguro y no tiene tarjeta', () => {
    expect(itemsConTarjeta({ minimoItems: 1, prueba: [enLaPrueba('I1')] })).toBeUndefined();
  });

  it('@CALI-5.4 un previo posterior a la prueba no cuenta, ni para dar ni para quitar la tarjeta', () => {
    const cambios = {
      minimoItems: 1,
      prueba: [enLaPrueba('I1'), enLaPrueba('I2')],
      previos: [
        previo('I1', 90),
        previo('I1', 60, { fecha: DIA_POSTERIOR }),
        previo('I2', 95, { fecha: DIA_POSTERIOR }),
      ],
    };
    expect(itemsConTarjeta(cambios)).toEqual(['I1']);
  });

  it('@CALI-5.4 un previo hecho a la vez que la prueba no es anterior a ella', () => {
    const cambios = {
      minimoItems: 1,
      prueba: [enLaPrueba('I1')],
      previos: [previo('I1', 95, { fecha: DIA_DE_PRUEBA })],
    };
    expect(itemsConTarjeta(cambios)).toBeUndefined();
  });

  it('@CALI-5.4 «antes» se mide con la fecha del intento de cada ítem en la prueba, no con la de otro', () => {
    // I1 se respondió en la prueba antes de ese previo; I2, después.
    const cambios = {
      minimoItems: 1,
      prueba: [enLaPrueba('I1', { fecha: DIA_DE_REPASO }), enLaPrueba('I2', { fecha: DIA_POSTERIOR })],
      previos: [
        previo('I1', 95, { fecha: DIA_DE_PRUEBA }),
        previo('I2', 95, { fecha: DIA_DE_PRUEBA }),
        previo('I3', 95, { fecha: DIA_DE_PRACTICA }),
      ],
    };
    expect(itemsConTarjeta(cambios)).toEqual(['I2']);
  });

  it('@CALI-5.5 un reservado no da tarjeta aunque tenga un previo de práctica con confianza alta', () => {
    const cambios = {
      minimoItems: 1,
      prueba: [enLaPrueba('I1', { reservado: true })],
      previos: [previo('I1', 100)],
    };
    expect(itemsConTarjeta(cambios)).toBeUndefined();
  });

  it('@CALI-5.1 el recuento cuenta solo las tarjetas que se enseñan y la tarjeta lleva el estado de la prueba', () => {
    const cambios = {
      minimoItems: 1,
      prueba: [enLaPrueba('I1', { correcta: false }), enLaPrueba('I2')],
      previos: [previo('I1', 80), previo('I2', 100)],
    };
    const resultado = tarjetasDeRetencion(entrada(cambios));
    expect(resultado?.recuento).toBe('Siguen en pie 1 de 2');
    expect(resultado?.tarjetas).toEqual([
      { item: 'I1', estado: 'fallada_en_la_prueba', confianza: 80 },
      { item: 'I2', estado: 'sigue_en_pie', confianza: 100 },
    ]);
  });
});
