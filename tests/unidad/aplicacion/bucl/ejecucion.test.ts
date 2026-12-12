import { describe, expect, it } from 'vitest';
import type { ContextoRespuesta } from '../../../../src/aplicacion/comun/sesiones.ts';
import { PASOS_DEL_BUCLE } from '../../../../src/dominio/bucl/pasos.ts';
import { registrarEn } from './preparacion-calibracion.ts';
import { INICIO, despues, ejecutar, prepararBucle, registrar, registrarVarios } from './preparacion-bucle.ts';

describe('ejecutarBucle: empezar o retomar', () => {
  it('@BUCL-2.1 sin bucle en curso empieza uno y presenta los cinco pasos en orden desde el primero', () => {
    const preparado = prepararBucle();
    const resultado = ejecutar(preparado);
    expect(resultado.pasos).toStrictEqual(PASOS_DEL_BUCLE);
    expect(resultado.pasoActual).toBe('resultados');
    expect(preparado.estado.bucle.enCurso).toMatchObject({ inicio: INICIO, paso: 'resultados' });
    expect(preparado.estado.bucle.cambios).toBe(1);
  });

  it('@BUCL-2.1 con un bucle terminado empieza otro, desde el intento donde acababa', () => {
    const preparado = prepararBucle();
    registrar(preparado.estado, { item: 'H1', objetivo: 'O1' });
    registrar(preparado.estado, { item: 'H2', objetivo: 'O1' });
    preparado.estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 1, ajustes: [] });
    preparado.estado.bucle.terminar('si llueve, entonces repaso');
    expect(ejecutar(preparado).pasoActual).toBe('resultados');
    expect(preparado.estado.bucle.enCurso).toMatchObject({ desde: 1, hasta: 2 });
  });

  it('@BUCL-2.1 un bucle en curso se retoma en su paso, con sus ajustes guardados y sin repetir el ajuste', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    const guardados = [{ objetivo: 'O2', pasosRetiradosAntes: 1, pasosRetiradosDespues: 3 }];
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 4 });
    estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 4, ajustes: guardados });
    estado.bucle.irAlPaso('repasos');
    const cambios = { bucle: estado.bucle.cambios, ayuda: estado.ayuda.cambios };
    const resultado = ejecutar(preparado);
    expect(resultado.pasoActual).toBe('repasos');
    expect(resultado.ajustes).toStrictEqual(guardados);
    expect({ bucle: estado.bucle.cambios, ayuda: estado.ayuda.cambios }).toStrictEqual(cambios);
    expect(estado.ayuda.todos.size).toBe(0);
  });

  it('@BUCL-2.1 un bucle recién empezado presenta los ajustes que acaba de hacer', () => {
    const preparado = prepararBucle();
    registrarVarios(preparado.estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 4 });
    const esperados = [{ objetivo: 'O1', pasosRetiradosAntes: 0, pasosRetiradosDespues: 2 }];
    expect(ejecutar(preparado).ajustes).toStrictEqual(esperados);
    // Volver a presentarlo da los mismos ajustes, sin hacerlos otra vez.
    expect(ejecutar(preparado).ajustes).toStrictEqual(esperados);
    expect(preparado.estado.ayuda.cambios).toBe(1);
  });

  it('@BUCL-2.1 rechaza un dominio que no existe', () => {
    const { casos } = prepararBucle();
    expect(casos.ejecutarBucle({ dominio: 'no-existe' }).ok).toBe(false);
  });
});

describe('ejecutarBucle: paso 1, resultados', () => {
  it('@BUCL-2.2 el acierto sin ayuda es la fracción de intentos acertados de cada objetivo, sin autoevaluación', () => {
    const preparado = prepararBucle();
    registrarVarios(preparado.estado, { item: 'P1', objetivo: 'O1' }, { total: 20, aciertos: 18 });
    registrarVarios(preparado.estado, { item: 'Q1', objetivo: 'O2' }, { total: 4, aciertos: 1 });
    const { resultados } = ejecutar(preparado);
    // Sin bucle anterior ni diagnóstico terminado no hay con qué comparar el rango: sin cambios (BUCL-4).
    expect(resultados).toStrictEqual({
      aciertoSinAyudaPorObjetivo: { O1: 0.9, O2: 0.25 },
      cambiosDeRangoPorObjetivo: {},
      // Con el nombre con que se enseña cada objetivo del contenido, aunque no tenga intentos (PANT-14.1).
      nombresPorObjetivo: { O1: 'Límites', O2: 'Derivadas', O3: 'Integrales' },
      pideAutoevaluacion: false,
    });
  });

  it('@BUCL-2.2 cuenta todos los intentos de un ítem, no solo el último', () => {
    const preparado = prepararBucle();
    registrar(preparado.estado, { item: 'H1', objetivo: 'O1', correcta: false });
    registrar(preparado.estado, { item: 'H1', objetivo: 'O1', correcta: false });
    registrar(preparado.estado, { item: 'H1', objetivo: 'O1', correcta: true });
    registrar(preparado.estado, { item: 'H1', objetivo: 'O1', correcta: true });
    expect(ejecutar(preparado).resultados.aciertoSinAyudaPorObjetivo).toStrictEqual({ O1: 0.5 });
  });

  it.each<[string, ContextoRespuesta]>([
    ['la exploración', 'exploracion'],
    ['las prepreguntas', 'prepregunta'],
    ['los reintentos', 'reintento'],
    ['los experimentos de estudio (D-BUCL-9)', 'experimento_estudio'],
    ['los experimentos de prueba (D-BUCL-9)', 'experimento_prueba'],
  ])('@BUCL-2.4 @BUCL-2.7 @CALI-12 @CALI-13 el paso 1 no cuenta %s', (_nombre, contexto) => {
    const preparado = prepararBucle();
    registrarVarios(preparado.estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 3 });
    registrar(preparado.estado, { item: 'P2', objetivo: 'O1', contexto, correcta: false });
    // Un objetivo con solo esos intentos no sale.
    registrar(preparado.estado, { item: 'R1', objetivo: 'O3', contexto, correcta: false });
    expect(ejecutar(preparado).resultados.aciertoSinAyudaPorObjetivo).toStrictEqual({ O1: 0.75 });
  });

  it('@BUCL-2.2 sin intentos en la semana no sale ningún objetivo', () => {
    const preparado = prepararBucle();
    registrar(preparado.estado, { item: 'H1', objetivo: 'O1', contexto: 'diagnostico', correcta: false });
    expect(ejecutar(preparado).resultados.aciertoSinAyudaPorObjetivo).toStrictEqual({});
  });

  it('@BUCL-1.2 la semana queda fijada al empezar: un intento posterior no cambia lo que se retoma', () => {
    const preparado = prepararBucle();
    registrarVarios(preparado.estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 3 });
    ejecutar(preparado);
    registrarVarios(preparado.estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 0 });
    expect(ejecutar(preparado).resultados.aciertoSinAyudaPorObjetivo).toStrictEqual({ O1: 0.75 });
  });
});

describe('ejecutarBucle: paso 2, calibración', () => {
  it('@BUCL-2.5 con intentos que cuentan hay respuestas, con su confianza media, acierto y diferencia', () => {
    const preparado = prepararBucle();
    registrar(preparado.estado, { item: 'H1', objetivo: 'O1', confianza: 100 });
    registrar(preparado.estado, { item: 'H2', objetivo: 'O1', confianza: 50, correcta: false });
    const { calibracion } = ejecutar(preparado);
    expect(calibracion).toMatchObject({ hayRespuestas: true, confianzaMedia: 75, acierto: 50, diferencia: 25 });
  });

  it('@BUCL-2.5 sin ninguna confianza en la semana no hay respuestas ni cálculos', () => {
    const preparado = prepararBucle();
    registrar(preparado.estado, { item: 'H1', objetivo: 'O1' });
    const { calibracion } = ejecutar(preparado);
    expect(calibracion.hayRespuestas).toBe(false);
    expect('confianzaMedia' in calibracion).toBe(false);
  });

  it('@CALI-2.2 @CALI-2.3 la exploración con confianza no cuenta: sin otros intentos, no hay respuestas', () => {
    const preparado = prepararBucle();
    registrar(preparado.estado, { item: 'H1', objetivo: 'O1', contexto: 'exploracion', confianza: 80 });
    registrar(preparado.estado, { item: 'H2', objetivo: 'O1', contexto: 'prepregunta', confianza: 80 });
    expect(ejecutar(preparado).calibracion.hayRespuestas).toBe(false);
  });

  it('@BUCL-2.5 la confianza de un intento de antes de la semana no cuenta', () => {
    const preparado = prepararBucle();
    registrar(preparado.estado, { item: 'H1', objetivo: 'O1', contexto: 'diagnostico', confianza: 80 });
    registrar(preparado.estado, { item: 'H2', objetivo: 'O1' });
    expect(ejecutar(preparado).calibracion.hayRespuestas).toBe(false);
  });
});

describe('ejecutarBucle: paso 5, revisión del plan', () => {
  it('@BUCL-3.1 pide la intención con su forma, recuerda el sueño y no ofrece confirmar si no hay anterior', () => {
    const preparado = prepararBucle();
    expect(ejecutar(preparado).revisionPlan).toStrictEqual({
      pideIntencion: true,
      formatoIntencion: 'si X, entonces Y',
      puedeConfirmarAnterior: false,
      recordatorioSueno: true,
    });
  });

  it('@BUCL-3.2 con una intención anterior la enseña y deja confirmarla', () => {
    const preparado = prepararBucle();
    const intencion = 'si son las 7:00 y estoy en la mesa, empiezo con 10 preguntas';
    preparado.estado.bucle.empezar({ inicio: despues(INICIO, -7), desde: 0, hasta: 0, ajustes: [] });
    preparado.estado.bucle.terminar(intencion);
    expect(ejecutar(preparado).revisionPlan).toStrictEqual({
      pideIntencion: true,
      formatoIntencion: 'si X, entonces Y',
      intencionAnterior: intencion,
      puedeConfirmarAnterior: true,
      recordatorioSueno: true,
    });
  });
});

describe('ejecutarBucle: paso 2, el título de las siluetas', () => {
  it('@CALI-6.4 lleva el nombre con que se enseña el objetivo, no su id (D-PANT-47)', () => {
    const preparado = prepararBucle();
    for (const item of ['H1', 'H2', 'H3']) registrarEn(preparado.estado, { item, confianza: 80 });
    const { siluetas } = ejecutar(preparado).calibracion;
    expect(siluetas.map((silueta) => [silueta.objetivo, silueta.titulo])).toStrictEqual([
      ['O1', 'Límites, ítems practicados'],
    ]);
  });
});
