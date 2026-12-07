import { describe, expect, it } from 'vitest';
import { intentosCuentanDesde, type ResultadoDePregunta } from '../../../../src/dominio/tare/examen-final.ts';

describe('intentosCuentanDesde', () => {
  const ACIERTO_MINIMO = 0.85;
  const ENERO = new Date('2026-01-15T09:00:00Z');
  const MARZO = new Date('2026-03-10T17:30:00Z');

  /** `cantidad` preguntas de `objetivo` con ese resultado. */
  function preguntasDe(objetivo: string, cantidad: number, resultado: ResultadoDePregunta) {
    return Array.from({ length: cantidad }, () => ({ objetivo, resultado }));
  }

  /** TARE-5.1: O1 acierta 5 de 5, O2 acierta 1 de 5 y O3 acierta 4 de 4 (con una dudosa): suspendido, con O2 fallado. */
  const suspendidoQueFallaO2 = [
    ...preguntasDe('O1', 5, 'acertada'),
    ...preguntasDe('O2', 1, 'acertada'),
    ...preguntasDe('O2', 4, 'fallada'),
    ...preguntasDe('O3', 4, 'acertada'),
    ...preguntasDe('O3', 1, 'dudosa'),
  ];

  it('@TARE-5.2 un examen suspendido que falla O2 cuenta los intentos de O2 desde su entrega', () => {
    const desde = intentosCuentanDesde([{ entregadoEn: ENERO, preguntas: suspendidoQueFallaO2 }], ACIERTO_MINIMO);

    expect(desde).toStrictEqual(new Map([['O2', ENERO]]));
  });

  it('@TARE-5.2 un examen aprobado no cuenta, aunque un objetivo tenga poco acierto', () => {
    // 19 de 20 es el 95 %: aprobado, con O2 en 0 de 1.
    const aprobadoConO2Fallado = [...preguntasDe('O1', 19, 'acertada'), ...preguntasDe('O2', 1, 'fallada')];

    expect(
      intentosCuentanDesde([{ entregadoEn: ENERO, preguntas: aprobadoConO2Fallado }], ACIERTO_MINIMO),
    ).toStrictEqual(new Map());
  });

  it('@TARE-5.2 sin exámenes entregados no cuenta nada', () => {
    expect(intentosCuentanDesde([], ACIERTO_MINIMO)).toStrictEqual(new Map());
  });

  it('@TARE-5.2 con dos suspendidos que fallan O2, cuenta desde el último', () => {
    const desde = intentosCuentanDesde(
      [
        { entregadoEn: ENERO, preguntas: suspendidoQueFallaO2 },
        { entregadoEn: MARZO, preguntas: suspendidoQueFallaO2 },
      ],
      ACIERTO_MINIMO,
    );

    expect(desde).toStrictEqual(new Map([['O2', MARZO]]));
  });

  it('@TARE-5.2 el último es el de la fecha más reciente, no el que va último en la lista', () => {
    const desde = intentosCuentanDesde(
      [
        { entregadoEn: MARZO, preguntas: suspendidoQueFallaO2 },
        { entregadoEn: ENERO, preguntas: suspendidoQueFallaO2 },
      ],
      ACIERTO_MINIMO,
    );

    expect(desde.get('O2')).toBe(MARZO);
  });

  it('@TARE-5.2 un objetivo fallado solo en el primer examen conserva la fecha del primero', () => {
    const suspendidoQueFallaO1YO2 = [...preguntasDe('O1', 5, 'fallada'), ...suspendidoQueFallaO2.slice(5)];
    const desde = intentosCuentanDesde(
      [
        { entregadoEn: ENERO, preguntas: suspendidoQueFallaO1YO2 },
        { entregadoEn: MARZO, preguntas: suspendidoQueFallaO2 },
      ],
      ACIERTO_MINIMO,
    );

    expect(desde).toStrictEqual(
      new Map([
        ['O1', ENERO],
        ['O2', MARZO],
      ]),
    );
  });

  it('@TARE-5.2 un examen aprobado entre dos suspendidos no borra lo que fallaron los suspendidos', () => {
    const aprobado = preguntasDe('O1', 20, 'acertada');
    const desde = intentosCuentanDesde(
      [
        { entregadoEn: ENERO, preguntas: suspendidoQueFallaO2 },
        { entregadoEn: MARZO, preguntas: aprobado },
      ],
      ACIERTO_MINIMO,
    );

    expect(desde).toStrictEqual(new Map([['O2', ENERO]]));
  });

  it('@TARE-5.1 un objetivo con todas sus preguntas dudosas no está fallado y no aparece', () => {
    const conO3Dudoso = [...preguntasDe('O1', 1, 'fallada'), ...preguntasDe('O3', 2, 'dudosa')];

    expect([
      ...intentosCuentanDesde([{ entregadoEn: ENERO, preguntas: conO3Dudoso }], ACIERTO_MINIMO).keys(),
    ]).toStrictEqual(['O1']);
  });

  it('@TARE-5.2 el acierto mínimo sale de quien llama: con el 50 %, el mismo examen (10 de 14) está aprobado y no cuenta', () => {
    const entregados = [{ entregadoEn: ENERO, preguntas: suspendidoQueFallaO2 }];

    expect(intentosCuentanDesde(entregados, ACIERTO_MINIMO)).toStrictEqual(new Map([['O2', ENERO]]));
    expect(intentosCuentanDesde(entregados, 0.5)).toStrictEqual(new Map());
  });
});
