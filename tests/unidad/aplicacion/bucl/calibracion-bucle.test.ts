import { describe, expect, it } from 'vitest';
import { calibracionDelBucle } from '../../../../src/aplicacion/bucl/calibracion.ts';
import type { Calibracion } from '../../../../src/aplicacion/bucl/bucle.ts';
import { empezarBucle } from '../../../../src/aplicacion/bucl/ejecucion.ts';
import { INICIO, ejecutar, prepararBucle, registrar, situacionDe } from './preparacion-bucle.ts';
import type { Preparado } from './preparacion-bucle.ts';
import { registrarEn, registrarPrueba, seguro } from './preparacion-calibracion.ts';

// `calibracionDelBucle`: el paso 2 del bucle (BUCL-2.6, CALI-2, CALI-4 a CALI-6). Con los parámetros de prueba,
// el mínimo son 3 ítems y «seguro» es 70 o más.

/** Empieza un bucle con la semana `desde`..`hasta` (índices de intentos) y calcula su paso 2. */
function calibracionDe(
  preparado: Preparado,
  semana: { readonly desde: number; readonly hasta: number; readonly tarjetas?: string },
): Calibracion {
  const bucle = preparado.estado.bucle.empezar({ inicio: INICIO, ajustes: [], ...semana });
  return calibracionDelBucle(preparado.entorno, situacionDe(preparado), { bucle, nombreDe: (objetivo) => objetivo });
}

/** Tres ítems de O1 con intentos con confianza, dos acertados: confianza media 80, acierto 66,67. */
function conTresIntentos(preparado: Preparado): void {
  registrarEn(preparado.estado, { item: 'H1', confianza: 100 });
  registrarEn(preparado.estado, { item: 'H2', confianza: 90, correcta: false });
  registrarEn(preparado.estado, { item: 'H3', confianza: 50 });
}

describe('calibracionDelBucle: confianza media, acierto y diferencia', () => {
  it('@CALI-2.1 salen de los intentos de la semana, sin redondear, con `hayRespuestas`', () => {
    const preparado = prepararBucle();
    conTresIntentos(preparado);
    const calibracion = calibracionDe(preparado, { desde: 0, hasta: 3 });
    expect(calibracion.hayRespuestas).toBe(true);
    expect(calibracion.confianzaMedia).toBeCloseTo(80, 10);
    expect(calibracion.acierto).toBeCloseTo(200 / 3, 10);
    expect(calibracion.diferencia).toBeCloseTo(80 - 200 / 3, 10);
  });

  it('@CALI-2.1 la semana es por índice: los intentos de fuera del tramo no entran, aunque tengan la misma fecha', () => {
    const preparado = prepararBucle();
    registrarEn(preparado.estado, { item: 'H4', confianza: 0, correcta: false });
    conTresIntentos(preparado);
    registrarEn(preparado.estado, { item: 'P1', confianza: 0, correcta: false });
    expect(calibracionDe(preparado, { desde: 1, hasta: 4 })).toMatchObject({ confianzaMedia: 80 });
  });

  it('@CALI-2.3 la exploración, las prepreguntas y los reintentos no cuentan', () => {
    const preparado = prepararBucle();
    conTresIntentos(preparado);
    registrarEn(preparado.estado, { item: 'P1', contexto: 'exploracion', confianza: 0, correcta: false });
    registrarEn(preparado.estado, { item: 'P2', contexto: 'prepregunta', confianza: 0, correcta: false });
    registrarEn(preparado.estado, { item: 'P3', contexto: 'reintento', correcta: false });
    expect(calibracionDe(preparado, { desde: 0, hasta: 6 })).toMatchObject({ confianzaMedia: 80 });
  });

  it('@CALI-12 @CALI-13 los intentos de los experimentos no cuentan', () => {
    const preparado = prepararBucle();
    conTresIntentos(preparado);
    registrarEn(preparado.estado, { item: 'P1', contexto: 'experimento_prueba', confianza: 0, correcta: false });
    expect(calibracionDe(preparado, { desde: 0, hasta: 4 })).toMatchObject({ confianzaMedia: 80 });
  });

  it('@CALI-2.2 sin ningún intento que cuente no hay respuestas ni confianza media, acierto ni diferencia', () => {
    const preparado = prepararBucle();
    registrarEn(preparado.estado, { item: 'H1' });
    registrarEn(preparado.estado, { item: 'H2', contexto: 'exploracion', confianza: 60 });
    const calibracion = calibracionDe(preparado, { desde: 0, hasta: 2 });
    expect(calibracion.hayRespuestas).toBe(false);
    expect(Object.keys(calibracion).sort()).toStrictEqual(['hayRespuestas', 'siluetas', 'tarjetas', 'textos']);
  });

  it('@CALI-2.2 una semana sin intentos tampoco tiene respuestas', () => {
    const preparado = prepararBucle();
    conTresIntentos(preparado);
    expect(calibracionDe(preparado, { desde: 3, hasta: 3 }).hayRespuestas).toBe(false);
  });

  it('@CALI-2.1 los intentos con fechas distintas dentro del tramo entran todos', () => {
    const preparado = prepararBucle();
    registrarEn(preparado.estado, { item: 'H1', confianza: 100, fecha: new Date('2026-03-03T09:00:00Z') });
    registrarEn(preparado.estado, {
      item: 'H2',
      confianza: 0,
      correcta: false,
      fecha: new Date('2026-03-09T09:00:00Z'),
    });
    expect(calibracionDe(preparado, { desde: 0, hasta: 2 })).toMatchObject({
      confianzaMedia: 50,
      acierto: 50,
      diferencia: 0,
    });
  });
});

describe('calibracionDelBucle: siluetas', () => {
  it('@CALI-6.1 sin tarjetas enseña las siluetas de todos los intentos, no solo de la semana', () => {
    const preparado = prepararBucle();
    conTresIntentos(preparado);
    // El tramo de la semana está vacío, pero las siluetas miran todo el historial.
    const calibracion = calibracionDe(preparado, { desde: 3, hasta: 3 });
    expect(calibracion.tarjetas).toStrictEqual([]);
    expect(calibracion.recuento).toBeUndefined();
    expect(calibracion.siluetas).toHaveLength(1);
    expect(calibracion.siluetas[0]).toMatchObject({
      objetivo: 'O1',
      grupo: 'practicados',
      titulo: 'O1, ítems practicados',
      dibujo: { contorno: 80, relleno: 67, frecuencia: '2 de 3', forma: 'contorno_sobresale' },
    });
  });

  it('@CALI-4.5 con menos ítems que el mínimo la silueta solo lleva el aviso', () => {
    const preparado = prepararBucle();
    registrarEn(preparado.estado, { item: 'H1', confianza: 100 });
    registrarEn(preparado.estado, { item: 'H2', confianza: 100 });
    const { siluetas, textos } = calibracionDe(preparado, { desde: 0, hasta: 2 });
    expect(siluetas[0]?.dibujo).toBeUndefined();
    expect(textos).toStrictEqual(['O1, ítems practicados', 'Aún no hay datos suficientes: 2 de 3 ítems']);
  });

  it('@CALI-4.5 el mínimo se lee de `minimo_items_calibracion_visual` en cada llamada', () => {
    const preparado = prepararBucle();
    registrarEn(preparado.estado, { item: 'H1', confianza: 100 });
    registrarEn(preparado.estado, { item: 'H2', confianza: 100 });
    preparado.fijarParametros({
      ...preparado.entorno.dependencias.leerParametros(),
      minimo_items_calibracion_visual: { valor: 2 },
    });
    expect(calibracionDe(preparado, { desde: 0, hasta: 2 }).siluetas[0]?.dibujo).toMatchObject({
      frecuencia: '2 de 2',
    });
  });

  it('@CALI-6.1 sin intentos que cuenten no hay siluetas ni textos', () => {
    const calibracion = calibracionDe(prepararBucle(), { desde: 0, hasta: 0 });
    expect(calibracion).toStrictEqual({ hayRespuestas: false, siluetas: [], tarjetas: [], textos: [] });
  });
});

describe('calibracionDelBucle: tarjetas', () => {
  /** Una prueba de O1 con tres tarjetas, la segunda fallada; H4 no se dio por seguro. */
  function conPrueba(): Preparado {
    const preparado = prepararBucle();
    registrarPrueba(preparado.estado, [seguro('H1'), seguro('H2', false), seguro('H3'), seguro('H4', true, 10)]);
    return preparado;
  }

  it('@CALI-6.1 con el objetivo de las tarjetas, la pantalla son ellas y no hay siluetas', () => {
    const preparado = conPrueba();
    const calibracion = calibracionDe(preparado, { desde: 0, hasta: 8, tarjetas: 'O1' });
    expect(calibracion.siluetas).toStrictEqual([]);
    expect(calibracion.recuento).toBe('Siguen en pie 2 de 3');
    expect(calibracion.tarjetas).toStrictEqual([
      { objetivo: 'O1', item: 'H1', estado: 'sigue_en_pie' },
      { objetivo: 'O1', item: 'H2', estado: 'fallada_en_la_prueba' },
      { objetivo: 'O1', item: 'H3', estado: 'sigue_en_pie' },
    ]);
    expect(calibracion.textos).toStrictEqual([
      'Siguen en pie 2 de 3',
      'sigue en pie',
      'fallada en la prueba',
      'sigue en pie',
    ]);
  });

  it('@CALI-2.1 con tarjetas también salen la confianza media, el acierto y la diferencia de la semana', () => {
    const preparado = conPrueba();
    // Solo las pruebas de retención (confianza 50, 3 de 4 acertados, H4 sí) son de la semana.
    const calibracion = calibracionDe(preparado, { desde: 4, hasta: 8, tarjetas: 'O1' });
    expect(calibracion).toMatchObject({ hayRespuestas: true, confianzaMedia: 50, acierto: 75, diferencia: -25 });
  });

  it('@CALI-6.1 una semana sin intentos que cuenten enseña igualmente las tarjetas, sin respuestas', () => {
    const preparado = conPrueba();
    const calibracion = calibracionDe(preparado, { desde: 8, hasta: 8, tarjetas: 'O1' });
    expect(calibracion.hayRespuestas).toBe(false);
    expect(calibracion.tarjetas).toHaveLength(3);
  });

  it('@CALI-5.6 la tarjeta de un ítem solo cuenta lo anterior a la prueba: una confianza posterior no la cambia', () => {
    const preparado = conPrueba();
    registrarEn(preparado.estado, { item: 'H4', confianza: 100, fecha: new Date('2027-01-01T00:00:00Z') });
    const { tarjetas } = calibracionDe(preparado, { desde: 0, hasta: 9, tarjetas: 'O1' });
    expect(tarjetas.map((tarjeta) => tarjeta.item)).toStrictEqual(['H1', 'H2', 'H3']);
  });

  it('@CALI-5.1 @CALI-6.3 si fallar la prueba quita el dominio, las tarjetas siguen saliendo', () => {
    const preparado = conPrueba();
    // La prueba de retención con fallos deja de dar el objetivo por dominado, en la fecha de sus intentos.
    const fechaDeLaPrueba = preparado.estado.respuestas.intentos.findLast(
      (intento) => intento.contexto === 'retencion',
    )?.fecha;
    expect(fechaDeLaPrueba).toBeDefined();
    preparado.estado.avance.cambiarDominado({
      fecha: fechaDeLaPrueba ?? INICIO,
      objetivo: 'O1',
      dominado: false,
      acierto: 0.75,
    });
    expect(preparado.estado.avance.dominadoDesde('O1')).toBeUndefined();
    const calibracion = calibracionDe(preparado, { desde: 0, hasta: 8, tarjetas: 'O1' });
    expect(calibracion.recuento).toBe('Siguen en pie 2 de 3');
    expect(calibracion.tarjetas).toHaveLength(3);
  });

  it('@CALI-5.9 con otro objetivo que no tiene prueba, la pantalla vuelve a las siluetas', () => {
    const preparado = conPrueba();
    const calibracion = calibracionDe(preparado, { desde: 0, hasta: 8, tarjetas: 'O2' });
    expect(calibracion.tarjetas).toStrictEqual([]);
    expect(calibracion.recuento).toBeUndefined();
    expect(calibracion.siluetas.length).toBeGreaterThan(0);
  });

  it('@CALI-6.1 sin objetivo de tarjetas en el bucle no salen, aunque haya una prueba que las daría', () => {
    const calibracion = calibracionDe(conPrueba(), { desde: 0, hasta: 8 });
    expect(calibracion.tarjetas).toStrictEqual([]);
    expect(calibracion.siluetas.length).toBeGreaterThan(0);
  });
});

describe('ejecutarBucle y empezarBucle con la calibración', () => {
  it('@CALI-5.9 el bucle que empieza fija el objetivo de las tarjetas y el siguiente no lo repite', () => {
    const preparado = prepararBucle();
    registrarPrueba(preparado.estado, [seguro('H1'), seguro('H2'), seguro('H3')]);
    const primero = empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(primero.tarjetas).toBe('O1');
    expect(primero.tarjetasEnsenadas).toStrictEqual(['O1']);
    const segundo = empezarBucle(preparado.entorno, situacionDe(preparado));
    expect('tarjetas' in segundo).toBe(false);
    expect(segundo.tarjetasEnsenadas).toStrictEqual(['O1']);
  });

  it('@BUCL-2.6 ejecutar el bucle presenta las tarjetas del objetivo que fijó al empezar', () => {
    const preparado = prepararBucle();
    registrarPrueba(preparado.estado, [seguro('H1'), seguro('H2', false), seguro('H3')]);
    const { calibracion } = ejecutar(preparado);
    expect(calibracion.recuento).toBe('Siguen en pie 2 de 3');
    expect(calibracion.siluetas).toStrictEqual([]);
  });

  it('@BUCL-2.6 sin tarjetas, ejecutar el bucle presenta la confianza media, el acierto y las siluetas', () => {
    const preparado = prepararBucle();
    registrar(preparado.estado, { item: 'H1', objetivo: 'O1', confianza: 100 });
    registrar(preparado.estado, { item: 'H2', objetivo: 'O1', confianza: 60, correcta: false });
    const { calibracion } = ejecutar(preparado);
    expect(calibracion).toMatchObject({ hayRespuestas: true, confianzaMedia: 80, acierto: 50, diferencia: 30 });
    expect(calibracion.tarjetas).toStrictEqual([]);
    expect(calibracion.siluetas).toHaveLength(1);
  });

  it('@BUCL-1.2 retomar un bucle sin terminar presenta las mismas tarjetas que la primera vez', () => {
    const preparado = prepararBucle();
    registrarPrueba(preparado.estado, [seguro('H1'), seguro('H2'), seguro('H3')]);
    const antes = ejecutar(preparado).calibracion;
    expect(antes.tarjetas).toHaveLength(3);
    expect(ejecutar(preparado).calibracion).toStrictEqual(antes);
  });
});
