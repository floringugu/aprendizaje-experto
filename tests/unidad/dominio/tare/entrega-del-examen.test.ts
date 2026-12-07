import { describe, expect, it } from 'vitest';
import {
  aciertoDelExamen,
  corregirEntrega,
  type ResultadoDePregunta,
} from '../../../../src/dominio/tare/examen-final.ts';
import type { AbiertaCorregida, CriterioCorregido } from '../../../../src/dominio/tare/correccion-abierta.ts';
import { abiertaComprobada, cerradaComprobada, examenComprobado, modelo } from './examen-auxiliar.ts';

describe('corregirEntrega', () => {
  const DURACION = { minutos: 90, propuesta_por_la_ia: false };
  const examen = examenComprobado([modelo({ minutos: 90 })], DURACION, [
    cerradaComprobada('C1', 'O1'),
    cerradaComprobada('C2', 'O2'),
    cerradaComprobada('C3', 'O3'),
    abiertaComprobada('A1', 'O1'),
    abiertaComprobada('A2', 'O2'),
  ]);
  /** Ninguna abierta corregida por la IA: la entrega se hizo sin ella. */
  const SIN_CORREGIR = new Map<string, AbiertaCorregida>();

  const CRITERIO: CriterioCorregido = {
    criterio: 'Argumento',
    notas: [2, 2, 1],
    mediana: 2,
    justificacion: 'Cita la teoría.',
    descriptorDeLaMediana: 'da un argumento apoyado en la teoría',
    descriptorDelNivelMasAlto: 'da un argumento apoyado en la teoría',
    dudosa: false,
  };
  const ACERTADA: AbiertaCorregida = { resultado: 'acertada', criterios: [CRITERIO] };
  const FALLADA: AbiertaCorregida = {
    resultado: 'fallada',
    criterios: [{ ...CRITERIO, mediana: 1, notas: [1, 1, 1] }],
  };

  it('@TARE-2.10 cada pregunta, en su orden, con su respuesta y su resultado', () => {
    const respuestas = new Map([
      ['C1', 'b'],
      ['C2', 'a'],
      ['A1', 'Mi respuesta abierta'],
    ]);

    expect(corregirEntrega(examen, respuestas, SIN_CORREGIR)).toStrictEqual([
      {
        id: 'C1',
        objetivo: 'O1',
        tipo: 'cerrada',
        enunciado: 'Enunciado de C1',
        respuesta: 'b',
        resultado: 'acertada',
      },
      { id: 'C2', objetivo: 'O2', tipo: 'cerrada', enunciado: 'Enunciado de C2', respuesta: 'a', resultado: 'fallada' },
      {
        id: 'C3',
        objetivo: 'O3',
        tipo: 'cerrada',
        enunciado: 'Enunciado de C3',
        respuesta: undefined,
        resultado: 'fallada',
      },
      {
        id: 'A1',
        objetivo: 'O1',
        tipo: 'abierta',
        enunciado: 'Enunciado de A1',
        respuesta: 'Mi respuesta abierta',
        resultado: 'dudosa',
      },
      {
        id: 'A2',
        objetivo: 'O2',
        tipo: 'abierta',
        enunciado: 'Enunciado de A2',
        respuesta: undefined,
        resultado: 'fallada',
      },
    ]);
  });

  it('@TARE-2.10 las preguntas sin responder cuentan como falladas, también las abiertas', () => {
    const corregidas = corregirEntrega(examen, new Map(), SIN_CORREGIR);

    expect(corregidas.map(({ resultado }) => resultado)).toStrictEqual([
      'fallada',
      'fallada',
      'fallada',
      'fallada',
      'fallada',
    ]);
    expect(corregidas.map(({ respuesta }) => respuesta)).toStrictEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it('@TARE-2.10 una cerrada solo se acierta con su correcta exacta', () => {
    const respuestas = new Map([
      ['C1', 'B'],
      ['C2', 'b '],
      ['C3', 'b'],
    ]);

    expect(corregirEntrega(examen, respuestas, SIN_CORREGIR).map(({ resultado }) => resultado)).toStrictEqual([
      'fallada',
      'fallada',
      'acertada',
      'fallada',
      'fallada',
    ]);
  });

  it('@TARE-2.10 las respuestas de ids que no son del examen no cuentan, y el examen tampoco cambia', () => {
    const corregidas = corregirEntrega(examen, new Map([['X9', 'b']]), SIN_CORREGIR);

    expect(corregidas).toHaveLength(examen.preguntas.length);
    expect(corregidas.every(({ resultado }) => resultado === 'fallada')).toBe(true);
  });

  it('@TARE-4.2 una abierta respondida y corregida toma su resultado y sus criterios de `abiertas`', () => {
    const respuestas = new Map([
      ['A1', 'Mi respuesta'],
      ['A2', 'Otra respuesta'],
    ]);
    const corregidas = corregirEntrega(
      examen,
      respuestas,
      new Map([
        ['A1', ACERTADA],
        ['A2', FALLADA],
      ]),
    );
    const [a1, a2] = corregidas.slice(-2);

    expect(a1).toStrictEqual({
      id: 'A1',
      objetivo: 'O1',
      tipo: 'abierta',
      enunciado: 'Enunciado de A1',
      respuesta: 'Mi respuesta',
      resultado: 'acertada',
      criterios: ACERTADA.criterios,
    });
    expect(a2?.resultado).toBe('fallada');
    expect(a2?.criterios).toStrictEqual(FALLADA.criterios);
  });

  it('@TARE-4.3 una abierta corregida con nota dudosa queda dudosa, con sus criterios', () => {
    const dudosa: AbiertaCorregida = {
      resultado: 'dudosa',
      criterios: [{ ...CRITERIO, notas: [0, 2, 1], dudosa: true }],
    };
    const corregidas = corregirEntrega(examen, new Map([['A1', 'Mi respuesta']]), new Map([['A1', dudosa]]));

    expect(corregidas[3]?.resultado).toBe('dudosa');
    expect(corregidas[3]?.criterios).toStrictEqual(dudosa.criterios);
  });

  it('@TARE-4.3 una abierta respondida que no está en `abiertas` queda dudosa y sin la clave `criterios`', () => {
    const corregidas = corregirEntrega(examen, new Map([['A1', 'Mi respuesta']]), new Map([['A2', ACERTADA]]));

    expect(corregidas[3]).toStrictEqual({
      id: 'A1',
      objetivo: 'O1',
      tipo: 'abierta',
      enunciado: 'Enunciado de A1',
      respuesta: 'Mi respuesta',
      resultado: 'dudosa',
    });
    expect('criterios' in (corregidas[3] ?? {})).toBe(false);
  });

  it('@TARE-2.10 una abierta sin responder sigue fallada y sin criterios, aunque esté en `abiertas`', () => {
    const corregidas = corregirEntrega(examen, new Map(), new Map([['A1', ACERTADA]]));

    expect(corregidas[3]?.resultado).toBe('fallada');
    expect('criterios' in (corregidas[3] ?? {})).toBe(false);
  });

  it('@TARE-4.1 las cerradas no llevan criterios, ni siquiera si su id está en `abiertas`', () => {
    const corregidas = corregirEntrega(examen, new Map([['C1', 'b']]), new Map([['C1', FALLADA]]));

    expect(corregidas[0]).toStrictEqual({
      id: 'C1',
      objetivo: 'O1',
      tipo: 'cerrada',
      enunciado: 'Enunciado de C1',
      respuesta: 'b',
      resultado: 'acertada',
    });
  });
});

describe('aciertoDelExamen', () => {
  const MINIMO = 0.85;

  /** Preguntas con su objetivo y su resultado: `'O1:acertada'`, `'O2:dudosa'`… */
  function preguntas(...textos: string[]): { objetivo: string; resultado: ResultadoDePregunta }[] {
    return textos.map((texto) => {
      const [objetivo = '', resultado = ''] = texto.split(':');
      return { objetivo, resultado: resultado as ResultadoDePregunta };
    });
  }

  /** `cantidad` preguntas de O1, `acertadas` acertadas y `dudosas` dudosas; el resto falladas. */
  function deUnObjetivo(cantidad: number, acertadas: number, dudosas = 0) {
    return Array.from({ length: cantidad }, (_, posicion) => {
      const resultado: ResultadoDePregunta =
        posicion < acertadas ? 'acertada' : posicion < acertadas + dudosas ? 'dudosa' : 'fallada';
      return { objetivo: 'O1', resultado };
    });
  }

  it('@TARE-4.4 20 preguntas, 2 con nota dudosa y 16 acertadas: 16 de 18, aprobado', () => {
    expect(aciertoDelExamen(deUnObjetivo(20, 16, 2), MINIMO)).toStrictEqual({
      aprobado: true,
      acierto: { acertadas: 16, cuentan: 18 },
      objetivosFallados: [],
    });
  });

  it('@TARE-4.4 20 preguntas y 16 acertadas: 16 de 20, suspendido, y su objetivo, fallado', () => {
    expect(aciertoDelExamen(deUnObjetivo(20, 16), MINIMO)).toStrictEqual({
      aprobado: false,
      acierto: { acertadas: 16, cuentan: 20 },
      objetivosFallados: ['O1'],
    });
  });

  it('@TARE-4.4 2 preguntas, las 2 con nota dudosa: sin preguntas que cuenten, suspendido y sin objetivos fallados', () => {
    expect(aciertoDelExamen(preguntas('O1:dudosa', 'O2:dudosa'), MINIMO)).toStrictEqual({
      aprobado: false,
      acierto: { acertadas: 0, cuentan: 0 },
      objetivosFallados: [],
    });
  });

  it('@TARE-4.4 un examen sin preguntas no está aprobado, ni con un mínimo de 0', () => {
    expect(aciertoDelExamen([], MINIMO).aprobado).toBe(false);
    expect(aciertoDelExamen([], 0)).toStrictEqual({
      aprobado: false,
      acierto: { acertadas: 0, cuentan: 0 },
      objetivosFallados: [],
    });
  });

  it('@TARE-3.2 justo en el mínimo es aprobado: 17 de 20 con el 85 %', () => {
    const resultado = aciertoDelExamen(deUnObjetivo(20, 17), MINIMO);

    expect(resultado.aprobado).toBe(true);
    expect(resultado.objetivosFallados).toStrictEqual([]);
  });

  it('@TARE-3.2 justo por debajo del mínimo es suspendido: 16 de 19 con el 85 %', () => {
    const resultado = aciertoDelExamen(deUnObjetivo(19, 16), MINIMO);

    expect(resultado.aprobado).toBe(false);
    expect(resultado.objetivosFallados).toStrictEqual(['O1']);
  });

  it('@TARE-3.2 todo acertado con cualquier mínimo hasta el 100 %, aprobado; con un mínimo de 0, también todo fallado', () => {
    expect(aciertoDelExamen(deUnObjetivo(5, 5), 1).aprobado).toBe(true);
    expect(aciertoDelExamen(deUnObjetivo(5, 0), 0).aprobado).toBe(true);
    expect(aciertoDelExamen(deUnObjetivo(5, 0), 0).objetivosFallados).toStrictEqual([]);
  });

  it('@TARE-4.4 un objetivo está fallado si su acierto está por debajo del mínimo, y justo en el mínimo no', () => {
    const dadas = preguntas('O1:acertada', 'O1:fallada', 'O2:acertada', 'O2:fallada', 'O2:fallada', 'O3:fallada');

    expect(aciertoDelExamen(dadas, 0.5).objetivosFallados).toStrictEqual(['O2', 'O3']);
  });

  it('@TARE-4.4 los objetivos fallados salen en el orden en que aparecen sus preguntas, sin repetirse', () => {
    const dadas = preguntas('O3:fallada', 'O1:acertada', 'O2:fallada', 'O1:acertada', 'O3:acertada', 'O2:fallada');

    expect(aciertoDelExamen(dadas, MINIMO)).toStrictEqual({
      aprobado: false,
      acierto: { acertadas: 3, cuentan: 6 },
      objetivosFallados: ['O3', 'O2'],
    });
  });

  it('@TARE-4.4 un objetivo con todas sus preguntas dudosas no está fallado, aunque el examen no se apruebe', () => {
    const dadas = preguntas('O1:dudosa', 'O1:dudosa', 'O2:fallada', 'O3:acertada');

    expect(aciertoDelExamen(dadas, MINIMO)).toStrictEqual({
      aprobado: false,
      acierto: { acertadas: 1, cuentan: 2 },
      objetivosFallados: ['O2'],
    });
  });

  it('@TARE-4.4 un objetivo con alguna pregunta dudosa se mide solo con las que cuentan, y se ordena por su primera pregunta', () => {
    const dadas = preguntas('O1:dudosa', 'O2:fallada', 'O1:fallada', 'O3:acertada', 'O3:dudosa');

    expect(aciertoDelExamen(dadas, MINIMO).objetivosFallados).toStrictEqual(['O1', 'O2']);
  });

  it('@TARE-4.4 aprobado y objetivos fallados son independientes: un examen aprobado puede tener un objetivo fallado', () => {
    const dadas = [...deUnObjetivo(19, 19), { objetivo: 'O2', resultado: 'fallada' as const }];

    expect(aciertoDelExamen(dadas, MINIMO)).toStrictEqual({
      aprobado: true,
      acierto: { acertadas: 19, cuentan: 20 },
      objetivosFallados: ['O2'],
    });
  });
});
