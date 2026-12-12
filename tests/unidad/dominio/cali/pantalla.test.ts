import { describe, expect, it } from 'vitest';
import type { IntentoDeCalibracion } from '../../../../src/dominio/cali/intentos.ts';
import { pantallaDeCalibracion } from '../../../../src/dominio/cali/pantalla.ts';
import { type SiluetaDeCalibracion, siluetasDeCalibracion } from '../../../../src/dominio/cali/siluetas.ts';
import {
  ETIQUETAS_DE_TARJETA,
  type TarjetasDeRetencion,
  tarjetasDeRetencion,
} from '../../../../src/dominio/cali/tarjetas.ts';

/** El mínimo de ítems de los antecedentes del feature. */
const MINIMO = 5;
/** El nombre que se enseña de un objetivo: aquí, su id. */
const ID = (objetivo: string): string => objetivo;
const FECHA_PREVIA = new Date('2026-03-02T10:00:00Z');
const FECHA_PRUEBA = new Date('2026-03-30T10:00:00Z');

/**
 * Las tarjetas de la prueba de la semana 4 de `objetivo`: `total` ítems dados por seguro (confianza 85), de los
 * que acierta los `aciertos` primeros. Pasan por `tarjetasDeRetencion`, que es quien las construye en el bucle.
 */
function tarjetasDe(objetivo: string, aciertos: number, total = 6): TarjetasDeRetencion {
  const items = Array.from({ length: total }, (_, i) => `${objetivo}-I${String(i)}`);
  const resultado = tarjetasDeRetencion({
    objetivo,
    semana: 4,
    semanasDeRetencion: [1, 4],
    prueba: items.map((item, i) => ({ item, correcta: i < aciertos, reservado: false, fecha: FECHA_PRUEBA })),
    previos: items.map((item) => ({
      item,
      objetivo,
      origen: 'intento',
      confianza: 85,
      correcta: true,
      sinAyuda: true,
      reservado: false,
      fecha: FECHA_PREVIA,
    })),
    confianzaAltaMinima: 80,
    minimoItems: MINIMO,
  });
  if (resultado === undefined) throw new Error('la prueba de ejemplo debería dar tarjetas');
  return resultado;
}

/** Los intentos de `total` ítems de O1 con la confianza `confianza`, `aciertos` de ellos acertados sin ayuda. */
function intentosDeO1(
  grupo: { total: number; confianza: number; aciertos: number },
  reservado = false,
): IntentoDeCalibracion[] {
  return Array.from({ length: grupo.total }, (_, i) => ({
    item: `O1-${reservado ? 'R' : 'P'}${String(i)}`,
    objetivo: 'O1',
    origen: 'intento',
    confianza: grupo.confianza,
    correcta: i < grupo.aciertos,
    sinAyuda: i < grupo.aciertos,
    reservado,
    fecha: FECHA_PREVIA,
  }));
}

/** Las siluetas de O1 con 10 ítems practicados y 6 reservados, como en CALI-6.2. */
function siluetasDeO1(practicados: [number, number], reservados: [number, number]): SiluetaDeCalibracion[] {
  const intentos = [
    ...intentosDeO1({ total: 10, confianza: practicados[0], aciertos: practicados[1] }),
    ...intentosDeO1({ total: 6, confianza: reservados[0], aciertos: reservados[1] }, true),
  ];
  return siluetasDeCalibracion(intentos, MINIMO, ID);
}

describe('pantallaDeCalibracion', () => {
  it('@CALI-5.7 sin tarjetas por enseñar la pantalla enseña las siluetas', () => {
    const siluetas = siluetasDeCalibracion(intentosDeO1({ total: 10, confianza: 80, aciertos: 5 }), MINIMO, ID);
    const pantalla = pantallaDeCalibracion({ tarjetasPendientes: [], siluetas });
    expect(pantalla.tarjetas).toBeUndefined();
    expect(pantalla.siluetas).toEqual(siluetas);
    expect(pantalla.siluetas.map((silueta) => silueta.titulo)).toEqual(['O1, ítems practicados']);
  });

  it('@CALI-5.9 con tarjetas pendientes de O1 y O2 la pantalla enseña las 6 tarjetas de O1', () => {
    const [deO1, deO2] = [tarjetasDe('O1', 3), tarjetasDe('O2', 3)];
    const pantalla = pantallaDeCalibracion({ tarjetasPendientes: [deO1, deO2], siluetas: [] });
    expect(pantalla.tarjetas).toBe(deO1);
    expect(pantalla.tarjetas?.tarjetas).toHaveLength(6);
  });

  it('@CALI-5.9 con solo las de O2 pendientes enseña las de O2, y sin pendientes ninguna', () => {
    const deO2 = tarjetasDe('O2', 3);
    expect(pantallaDeCalibracion({ tarjetasPendientes: [deO2], siluetas: [] }).tarjetas).toBe(deO2);
    expect(pantallaDeCalibracion({ tarjetasPendientes: [], siluetas: [] }).tarjetas).toBeUndefined();
  });

  it('@CALI-6.1 con tarjetas y siluetas solo salen las tarjetas y las siluetas esperan al bucle siguiente', () => {
    const siluetas = siluetasDeCalibracion(intentosDeO1({ total: 10, confianza: 80, aciertos: 5 }), MINIMO, ID);
    const deO1 = tarjetasDe('O1', 3);
    const primera = pantallaDeCalibracion({ tarjetasPendientes: [deO1], siluetas });
    expect(primera.tarjetas?.tarjetas).toHaveLength(6);
    expect(primera.siluetas).toEqual([]);
    // En el bucle siguiente ya no quedan tarjetas por enseñar.
    const segunda = pantallaDeCalibracion({ tarjetasPendientes: [], siluetas });
    expect(segunda.tarjetas).toBeUndefined();
    expect(segunda.siluetas.map((silueta) => silueta.titulo)).toEqual(['O1, ítems practicados']);
  });

  it('@CALI-5.7 sin tarjetas ni siluetas la pantalla está vacía', () => {
    expect(pantallaDeCalibracion({ tarjetasPendientes: [], siluetas: [] })).toStrictEqual({ siluetas: [], textos: [] });
  });

  it.each([
    {
      practicados: [80, 5] as [number, number],
      reservados: [50, 5] as [number, number],
      frecuencias: ['5 de 10', '5 de 6'],
      frasePracticados: 'La confianza supera al acierto en 30 puntos',
      fraseReservados: 'El acierto supera a la confianza en 33 puntos',
    },
    {
      practicados: [60, 9] as [number, number],
      reservados: [90, 3] as [number, number],
      frecuencias: ['9 de 10', '3 de 6'],
      frasePracticados: 'El acierto supera a la confianza en 30 puntos',
      fraseReservados: 'La confianza supera al acierto en 40 puntos',
    },
    {
      practicados: [70, 7] as [number, number],
      reservados: [50, 3] as [number, number],
      frecuencias: ['7 de 10', '3 de 6'],
      frasePracticados: 'Confianza y acierto coinciden',
      fraseReservados: 'Confianza y acierto coinciden',
    },
  ])(
    '@CALI-6.2 las siluetas enseñan los datos tal como salen: «$frasePracticados» y «$fraseReservados»',
    ({ practicados, reservados, frecuencias, frasePracticados, fraseReservados }) => {
      const siluetas = siluetasDeO1(practicados, reservados);
      const pantalla = pantallaDeCalibracion({ tarjetasPendientes: [], siluetas });
      expect(pantalla.siluetas.find((s) => s.grupo === 'practicados')?.texto).toBe(frasePracticados);
      expect(pantalla.siluetas.find((s) => s.grupo === 'reservados')?.texto).toBe(fraseReservados);
      // Los únicos textos son los títulos, las frecuencias y las frases: nada sobre cómo estudiar.
      expect(pantalla.textos).toEqual([
        'O1, ítems practicados',
        frecuencias[0],
        frasePracticados,
        'O1, casos nuevos',
        frecuencias[1],
        fraseReservados,
      ]);
    },
  );

  it('@CALI-6.2 una silueta sin dibujo enseña su título y el aviso, y nada más', () => {
    const siluetas = siluetasDeCalibracion(intentosDeO1({ total: 4, confianza: 80, aciertos: 2 }), MINIMO, ID);
    const pantalla = pantallaDeCalibracion({ tarjetasPendientes: [], siluetas });
    expect(pantalla.textos).toEqual(['O1, ítems practicados', 'Aún no hay datos suficientes: 4 de 5 ítems']);
  });

  it.each([
    { aciertos: 12, frase: 'Siguen en pie 12 de 12', etiqueta: 'sigue en pie' },
    { aciertos: 0, frase: 'Siguen en pie 0 de 12', etiqueta: 'fallada en la prueba' },
  ])('@CALI-6.3 con $aciertos aciertos las tarjetas enseñan «$frase»', ({ aciertos, frase, etiqueta }) => {
    const tarjetas = tarjetasDe('O1', aciertos, 12);
    const pantalla = pantallaDeCalibracion({ tarjetasPendientes: [tarjetas], siluetas: [] });
    expect(pantalla.tarjetas?.recuento).toBe(frase);
    // Los únicos textos son el recuento y la etiqueta de cada tarjeta.
    expect(pantalla.textos).toEqual([frase, ...Array.from({ length: 12 }, () => etiqueta)]);
    expect(pantalla.textos.slice(1)).toEqual(tarjetas.tarjetas.map((t) => ETIQUETAS_DE_TARJETA[t.estado]));
  });

  it('@CALI-6.4 los textos de las dos pantallas hablan de los ítems, no de la persona', () => {
    const siluetas = siluetasDeO1([80, 5], [50, 5]);
    const deO1 = tarjetasDe('O1', 3);
    // Una pantalla en cada bucle: primero las tarjetas y después las siluetas.
    const conTarjetas = pantallaDeCalibracion({ tarjetasPendientes: [deO1], siluetas });
    const conSiluetas = pantallaDeCalibracion({ tarjetasPendientes: [], siluetas });
    const prohibidas = /\b(fallas|fallaste|eres|sabes|te equivocas|fracaso)\b/i;
    const textos = [...conTarjetas.textos, ...conSiluetas.textos];
    expect(textos.length).toBeGreaterThan(0);
    expect(textos.filter((texto) => prohibidas.test(texto))).toEqual([]);
    // Las tarjetas se llaman «tarjetas» y los títulos de las siluetas empiezan por el objetivo y el grupo.
    expect(conTarjetas.tarjetas?.tarjetas).toHaveLength(6);
    expect(conSiluetas.siluetas.map((silueta) => silueta.titulo)).toEqual([
      'O1, ítems practicados',
      'O1, casos nuevos',
    ]);
    expect(conSiluetas.siluetas.every((silueta) => /^O1, (ítems practicados|casos nuevos)/.test(silueta.titulo))).toBe(
      true,
    );
  });
});
