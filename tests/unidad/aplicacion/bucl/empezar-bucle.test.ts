import { describe, expect, it } from 'vitest';
import { empezarBucle } from '../../../../src/aplicacion/bucl/ejecucion.ts';
import type { ContextoRespuesta } from '../../../../src/aplicacion/comun/sesiones.ts';
import {
  INICIO,
  PARAMETROS_DEL_BUCLE,
  UN_MILISEGUNDO,
  despues,
  prepararBucle,
  registrar,
  registrarVarios,
  situacionDe,
} from './preparacion-bucle.ts';

describe('empezarBucle: la semana', () => {
  it('@BUCL-1.3 la semana del primer bucle empieza tras el último intento del diagnóstico y acaba en el último', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    registrar(estado, { item: 'H1', objetivo: 'O1', contexto: 'diagnostico' });
    registrar(estado, { item: 'H2', objetivo: 'O1', contexto: 'diagnostico' });
    registrar(estado, { item: 'H3', objetivo: 'O1' });
    // Un problema fallado: no hay acierto que retire pasos, así que `ajustes` sale vacío.
    registrar(estado, { item: 'P1', objetivo: 'O1', correcta: false });
    registrar(estado, { item: 'H4', objetivo: 'O1' });
    const bucle = empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(bucle).toStrictEqual({
      inicio: INICIO,
      desde: 2,
      hasta: 5,
      paso: 'resultados',
      ajustes: [],
      tarjetasEnsenadas: [],
    });
    expect(estado.bucle.enCurso).toStrictEqual(bucle);
  });

  it('@BUCL-1.3 sin intentos de diagnóstico la semana empieza en el primero', () => {
    const preparado = prepararBucle();
    registrar(preparado.estado, { item: 'H1', objetivo: 'O1' });
    registrar(preparado.estado, { item: 'H2', objetivo: 'O1' });
    expect(empezarBucle(preparado.entorno, situacionDe(preparado))).toMatchObject({ desde: 0, hasta: 2 });
  });

  it('@BUCL-1.2 con un bucle anterior la semana empieza donde acababa el suyo, no tras el diagnóstico', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    registrar(estado, { item: 'H1', objetivo: 'O1', contexto: 'diagnostico' });
    registrar(estado, { item: 'H2', objetivo: 'O1' });
    registrar(estado, { item: 'H3', objetivo: 'O1' });
    registrar(estado, { item: 'H4', objetivo: 'O1' });
    estado.bucle.empezar({ inicio: INICIO, desde: 1, hasta: 3, ajustes: [] });
    estado.bucle.terminar('si llueve, entonces repaso');
    expect(empezarBucle(preparado.entorno, situacionDe(preparado))).toMatchObject({ desde: 3, hasta: 4 });
  });

  it('@BUCL-1.1 el bucle empieza con la hora del reloj en ese momento', () => {
    const preparado = prepararBucle();
    const ahora = despues(INICIO, 9, 5 * UN_MILISEGUNDO);
    preparado.fijarAhora(ahora);
    expect(empezarBucle(preparado.entorno, situacionDe(preparado)).inicio).toBe(ahora);
  });
});

describe('empezarBucle: el ajuste de la ayuda (paso 3)', () => {
  it('@AYUD-2.1 un acierto igual al umbral retira los pasos de cada ajuste y lo guarda con una sola llamada', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 3 });
    const bucle = empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(bucle.ajustes).toStrictEqual([{ objetivo: 'O1', pasosRetiradosAntes: 0, pasosRetiradosDespues: 2 }]);
    expect(estado.ayuda.todos).toStrictEqual(new Map([['O1', 2]]));
    expect(estado.ayuda.cambios).toBe(1);
  });

  it('@AYUD-2.2 un acierto por debajo del umbral devuelve pasos', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    estado.ayuda.fijar(new Map([['O1', 3]]));
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 2 });
    const bucle = empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(bucle.ajustes).toStrictEqual([{ objetivo: 'O1', pasosRetiradosAntes: 3, pasosRetiradosDespues: 1 }]);
    expect(estado.ayuda.pasosRetiradosDe('O1')).toBe(1);
  });

  it('@AYUD-2.3 el tope son los pasos del ejemplo más largo del objetivo', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    // O1 tiene ejemplos de 5 y 3 pasos: con 4 retirados y 2 por ajuste, llega a 5 y no a 6.
    estado.ayuda.fijar(new Map([['O1', 4]]));
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 2, aciertos: 2 });
    const bucle = empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(bucle.ajustes).toStrictEqual([{ objetivo: 'O1', pasosRetiradosAntes: 4, pasosRetiradosDespues: 5 }]);
  });

  it('@AYUD-2.5 los objetivos cuyos pasos cambian se guardan juntos, y los demás no salen', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    estado.ayuda.fijar(new Map([['O2', 3]]));
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 4 });
    registrarVarios(estado, { item: 'Q1', objetivo: 'O2' }, { total: 4, aciertos: 0 });
    // O3 tiene un problema en práctica pero ningún ejemplo, así que no hay pasos que retirar.
    registrarVarios(estado, { item: 'R1', objetivo: 'O3' }, { total: 2, aciertos: 2 });
    const cambiosAntes = estado.ayuda.cambios;
    const bucle = empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(bucle.ajustes).toStrictEqual([
      { objetivo: 'O1', pasosRetiradosAntes: 0, pasosRetiradosDespues: 2 },
      { objetivo: 'O2', pasosRetiradosAntes: 3, pasosRetiradosDespues: 1 },
    ]);
    expect(estado.ayuda.todos).toStrictEqual(
      new Map([
        ['O2', 1],
        ['O1', 2],
      ]),
    );
    expect(estado.ayuda.cambios).toBe(cambiosAntes + 1);
  });

  it('@AYUD-2.5 si no cambia ningún objetivo no guarda nada y los ajustes quedan vacíos', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    // Sin problemas respondidos, y un objetivo sin ejemplos con todo acertado.
    registrar(estado, { item: 'H1', objetivo: 'O1' });
    registrarVarios(estado, { item: 'R1', objetivo: 'O3' }, { total: 3, aciertos: 3 });
    const bucle = empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(bucle.ajustes).toStrictEqual([]);
    expect(estado.ayuda.cambios).toBe(0);
    expect(estado.ayuda.todos.size).toBe(0);
  });

  it.each<[string, ContextoRespuesta]>([
    ['la exploración', 'exploracion'],
    ['la prepregunta', 'prepregunta'],
    ['el reintento', 'reintento'],
  ])('@AYUD-5.6 @AYUD-8.12 los fallos de %s no cuentan como problemas de la semana', (_nombre, contexto) => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 3, aciertos: 3 });
    for (const item of ['P2', 'P3', 'P4']) registrar(estado, { item, objetivo: 'O1', contexto, correcta: false });
    const bucle = empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(bucle.ajustes).toStrictEqual([{ objetivo: 'O1', pasosRetiradosAntes: 0, pasosRetiradosDespues: 2 }]);
  });

  it('@AYUD-2.1 los hechos no entran en el ajuste, solo los problemas', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 3, aciertos: 3 });
    registrarVarios(estado, { item: 'H1', objetivo: 'O1' }, { total: 4, aciertos: 0 });
    // Un ítem que ya no está en el contenido tampoco se toma por un problema.
    registrarVarios(estado, { item: 'borrado', objetivo: 'O1' }, { total: 4, aciertos: 0 });
    const bucle = empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(bucle.ajustes).toStrictEqual([{ objetivo: 'O1', pasosRetiradosAntes: 0, pasosRetiradosDespues: 2 }]);
  });

  it('@AYUD-2.1 cada objetivo cuenta solo sus propias respuestas', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 0 });
    registrarVarios(estado, { item: 'Q1', objetivo: 'O2' }, { total: 4, aciertos: 4 });
    const bucle = empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(bucle.ajustes).toStrictEqual([{ objetivo: 'O2', pasosRetiradosAntes: 0, pasosRetiradosDespues: 2 }]);
  });

  it('@AYUD-2.1 las respuestas de antes de la semana no cuentan', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 0 });
    estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 4, ajustes: [] });
    estado.bucle.terminar('si llueve, entonces repaso');
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 4 });
    const bucle = empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(bucle.ajustes).toStrictEqual([{ objetivo: 'O1', pasosRetiradosAntes: 0, pasosRetiradosDespues: 2 }]);
  });

  it('@AYUD-2.1 @AYUD-2.5 cada objetivo cuyos pasos cambian deja un cambio de ayuda con la hora del reloj y su acierto', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    const ahora = despues(INICIO, 9, 5 * UN_MILISEGUNDO);
    preparado.fijarAhora(ahora);
    estado.ayuda.fijar(new Map([['O2', 3]]));
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 3 });
    registrarVarios(estado, { item: 'Q1', objetivo: 'O2' }, { total: 4, aciertos: 2 });
    empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(estado.ayuda.cambiosDeAyuda).toStrictEqual([
      { fecha: ahora, objetivo: 'O1', pasosRetiradosAntes: 0, pasosRetiradosDespues: 2, aciertoSemana: 0.75 },
      { fecha: ahora, objetivo: 'O2', pasosRetiradosAntes: 3, pasosRetiradosDespues: 1, aciertoSemana: 0.5 },
    ]);
  });

  it('@AYUD-2.1 @AYUD-2.5 la fecha de cada cambio de ayuda es el inicio del bucle aunque el reloj avance', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 4 });
    // Un reloj que avanza un milisegundo en cada lectura: si se leyera dos veces, las horas no coincidirían.
    let lecturas = 0;
    const reloj = { ahora: () => despues(INICIO, 1, lecturas++ * UN_MILISEGUNDO) };
    const entorno = { ...preparado.entorno, dependencias: { ...preparado.entorno.dependencias, reloj } };
    const bucle = empezarBucle(entorno, situacionDe(preparado));
    expect(estado.ayuda.cambiosDeAyuda).toHaveLength(1);
    expect(estado.ayuda.cambiosDeAyuda[0]?.fecha).toStrictEqual(bucle.inicio);
  });

  it('@AYUD-2.5 el acierto del cambio solo cuenta los problemas de la semana', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 4 });
    registrarVarios(estado, { item: 'H1', objetivo: 'O1' }, { total: 4, aciertos: 0 });
    empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(estado.ayuda.cambiosDeAyuda.map((cambio) => cambio.aciertoSemana)).toStrictEqual([1]);
  });

  it('@AYUD-2.5 un bucle que no cambia ningún paso no deja ningún cambio de ayuda', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    // O1 ya tiene retirados todos los pasos de su ejemplo más largo, así que un acierto alto no cambia nada.
    estado.ayuda.fijar(new Map([['O1', 5]]));
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 4 });
    empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(estado.ayuda.cambiosDeAyuda).toStrictEqual([]);
  });

  it('@AYUD-2.1 los cambios de ayuda de cada bucle se acumulan, en el orden de los bucles', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 4 });
    empezarBucle(preparado.entorno, situacionDe(preparado));
    estado.bucle.terminar('si llueve, entonces repaso');
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 0 });
    empezarBucle(preparado.entorno, situacionDe(preparado));
    expect(
      estado.ayuda.cambiosDeAyuda.map((cambio) => [cambio.pasosRetiradosAntes, cambio.pasosRetiradosDespues]),
    ).toStrictEqual([
      [0, 2],
      [2, 0],
    ]);
  });

  it('@AYUD-2.1 lee el umbral y los pasos por ajuste de la configuración', () => {
    const preparado = prepararBucle(INICIO, {
      ...PARAMETROS_DEL_BUCLE,
      umbral_retirada_ayuda: { valor: 0.8 },
      pasos_retirados_por_ajuste: { valor: 1 },
    });
    registrarVarios(preparado.estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 3 });
    expect(empezarBucle(preparado.entorno, situacionDe(preparado)).ajustes).toStrictEqual([]);
    registrarVarios(preparado.estado, { item: 'P1', objetivo: 'O1' }, { total: 5, aciertos: 5 });
    preparado.estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 4, ajustes: [] });
    expect(empezarBucle(preparado.entorno, situacionDe(preparado)).ajustes).toStrictEqual([
      { objetivo: 'O1', pasosRetiradosAntes: 0, pasosRetiradosDespues: 1 },
    ]);
  });
});
