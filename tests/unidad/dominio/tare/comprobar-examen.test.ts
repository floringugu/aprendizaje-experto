import { describe, expect, it } from 'vitest';
import { comprobarExamen, type Falta } from '../../../../src/dominio/tare/examen-final.ts';
import {
  MODELO,
  O1_O2_O3,
  abierta,
  cerrada,
  conPreguntas,
  deLaPregunta,
  examenValido,
  faltasDeComprobar,
  type Json,
} from './examen-auxiliar.ts';

describe('comprobarExamen: lo que depende del dominio', () => {
  it('@TARE-2.7 un examen que cumple todo se devuelve tal cual, como lo lee leerExamen', () => {
    expect(comprobarExamen(examenValido(), O1_O2_O3)).toStrictEqual({ ok: true, examen: examenValido() });
  });

  it('@TARE-2.7 si no se lee, solo da las faltas de leerExamen, aunque falten objetivos y se repitan enunciados', () => {
    const contexto = {
      objetivos: ['O1', 'O2', 'O3', 'O4'],
      enunciadosDelContenido: ['Enunciado de C1'],
      enunciadosDeExamenes: [],
    };
    const json = conPreguntas(cerrada('C1', 'O1', { opciones: [] }), abierta('A1', 'O9'));

    expect(faltasDeComprobar(json, contexto)).toStrictEqual([deLaPregunta('formato_no_valido', 'C1')]);
  });

  it('@TARE-2.7 una pregunta de un objetivo que no está en los objetivos: formato_no_valido con su pregunta', () => {
    const json = conPreguntas(cerrada('C1', 'O1'), cerrada('C2', 'O2'), cerrada('C3', 'O3'), abierta('A1', 'O9'));

    expect(faltasDeComprobar(json)).toStrictEqual([deLaPregunta('formato_no_valido', 'A1')]);
  });

  it('@TARE-2.7 el objetivo se compara tal cual, sin mayúsculas ni espacios de más', () => {
    const json = conPreguntas(cerrada('C1', 'o1'), cerrada('C2', 'O2'), cerrada('C3', 'O3'), abierta('A1', 'O1 '));

    expect(faltasDeComprobar(json)).toStrictEqual([
      deLaPregunta('formato_no_valido', 'C1'),
      deLaPregunta('formato_no_valido', 'A1'),
      { codigo: 'sin_pregunta_de_objetivo', objetivo: 'O1' },
    ]);
  });

  it('@TARE-2.7 no tiene ninguna pregunta de O3', () => {
    const json = conPreguntas(cerrada('C1', 'O1'), cerrada('C2', 'O2'), cerrada('C3', 'O1'), abierta('A1', 'O2'));

    expect(faltasDeComprobar(json)).toStrictEqual([{ codigo: 'sin_pregunta_de_objetivo', objetivo: 'O3' }]);
  });

  it('@TARE-2.7 un objetivo sin pregunta, una falta por objetivo y en el orden de los objetivos', () => {
    const contexto = { ...O1_O2_O3, objetivos: ['O4', 'O1', 'O5', 'O2', 'O3'] };

    expect(faltasDeComprobar(examenValido(), contexto)).toStrictEqual([
      { codigo: 'sin_pregunta_de_objetivo', objetivo: 'O4' },
      { codigo: 'sin_pregunta_de_objetivo', objetivo: 'O5' },
    ]);
  });

  it('@TARE-2.7 sin objetivos que cubrir, las preguntas son de un objetivo desconocido', () => {
    const contexto = { ...O1_O2_O3, objetivos: [] };

    expect(faltasDeComprobar(conPreguntas(cerrada('C1', 'O1'), cerrada('C2', 'O1')), contexto)).toStrictEqual([
      deLaPregunta('formato_no_valido', 'C1'),
      deLaPregunta('formato_no_valido', 'C2'),
    ]);
  });
});

describe('comprobarExamen: la proporción de abiertas', () => {
  const objetivoDe = (posicion: number): string => `O${String((posicion % 3) + 1)}`;

  /** Un examen de `cerradas` + `abiertas` preguntas que cubre O1, O2 y O3, con los modelos dados. */
  function examenDeProporcion(cerradas: number, abiertas: number, modelos: readonly Json[]): Json {
    const preguntas = [
      ...Array.from({ length: cerradas }, (_, posicion) => cerrada(`C${String(posicion)}`, objetivoDe(posicion))),
      ...Array.from({ length: abiertas }, (_, posicion) => abierta(`A${String(posicion)}`, objetivoDe(posicion))),
    ];
    return examenValido({ modelos, preguntas });
  }

  const modeloDe = (cerradas: number, abiertas: number): Json => ({
    ...MODELO,
    preguntas_cerradas: cerradas,
    preguntas_abiertas: abiertas,
  });
  /** La falta de proporción de un examen con `abiertas` abiertas cuando se esperan `esperadas`: de `esperadas - 1` a `esperadas + 1`. */
  const fuera = (abiertas: number, esperadas: number): readonly Falta[] => [
    { codigo: 'abiertas_fuera_de_proporcion', abiertas, minimo: Math.max(0, esperadas - 1), maximo: esperadas + 1 },
  ];

  /** Lo que da comprobar un examen con `abiertas` abiertas cuando se esperan `esperadas`. */
  const veredicto = (esperado: string, abiertas: number, esperadas: number): readonly Falta[] | 'sin faltas' =>
    esperado === 'fuera' ? fuera(abiertas, esperadas) : 'sin faltas';

  it.each([
    [3, 'acepta', 'sin_faltas'],
    [4, 'acepta', 'sin_faltas'],
    [5, 'acepta', 'sin_faltas'],
    [2, 'rechaza', 'fuera'],
    [6, 'rechaza', 'fuera'],
  ])(
    '@TARE-2.7 con 6 cerradas y 4 abiertas de modelo y 10 preguntas, %i abiertas se %s',
    (abiertas, _veredicto, esperado) => {
      const json = examenDeProporcion(10 - abiertas, abiertas, [modeloDe(6, 4)]);

      expect(faltasDeComprobar(json)).toStrictEqual(veredicto(esperado, abiertas, 4));
    },
  );

  it('@TARE-2.7 tiene 6 preguntas abiertas: el examen de 10 preguntas del escenario', () => {
    // Se esperan 4: de 3 a 5 abiertas.
    expect(faltasDeComprobar(examenDeProporcion(4, 6, [modeloDe(6, 4)]))).toStrictEqual([
      { codigo: 'abiertas_fuera_de_proporcion', abiertas: 6, minimo: 3, maximo: 5 },
    ]);
  });

  it.each([
    [1, 'rechaza', 'fuera'],
    [2, 'acepta', 'sin_faltas'],
    [3, 'acepta', 'sin_faltas'],
    [4, 'acepta', 'sin_faltas'],
    [5, 'rechaza', 'fuera'],
  ])(
    '@TARE-2.7 se redondea al más cercano, y el .5 hacia arriba: 5 preguntas con 1 abierta de 2 en los modelos, %i abiertas se %s',
    (abiertas, _veredicto, esperado) => {
      const json = examenDeProporcion(5 - abiertas, abiertas, [modeloDe(1, 1)]);

      expect(faltasDeComprobar(json)).toStrictEqual(veredicto(esperado, abiertas, 3));
    },
  );

  it.each([
    [1, 'rechaza', 'fuera'],
    [2, 'acepta', 'sin_faltas'],
    [4, 'acepta', 'sin_faltas'],
    [5, 'rechaza', 'fuera'],
  ])(
    '@TARE-2.7 se redondea hacia abajo si pasa de .5: 10 preguntas con 1 abierta de 3 en los modelos, %i abiertas se %s',
    (abiertas, _veredicto, esperado) => {
      const json = examenDeProporcion(10 - abiertas, abiertas, [modeloDe(2, 1)]);

      expect(faltasDeComprobar(json)).toStrictEqual(veredicto(esperado, abiertas, 3));
    },
  );

  it.each([
    [4, 'rechaza', 'fuera'],
    [5, 'acepta', 'sin_faltas'],
    [7, 'acepta', 'sin_faltas'],
    [8, 'rechaza', 'fuera'],
  ])(
    '@TARE-2.7 con varios modelos suma los de todos: 8 cerradas y 12 abiertas, %i abiertas de 10 se %s',
    (abiertas, _veredicto, esperado) => {
      const json = examenDeProporcion(10 - abiertas, abiertas, [modeloDe(6, 4), modeloDe(2, 8)]);

      expect(faltasDeComprobar(json)).toStrictEqual(veredicto(esperado, abiertas, 6));
    },
  );

  it('@TARE-2.7 el mínimo no baja de 0 cuando se esperan 0 abiertas, y el máximo es 1', () => {
    const [falta] = faltasDeComprobar(examenDeProporcion(8, 2, [modeloDe(6, 0)])) as readonly Falta[];

    expect(falta).toMatchObject({ minimo: 0, maximo: 1 });
  });

  it('@TARE-2.7 si los modelos no tienen abiertas, no se admite ninguna más allá de la primera', () => {
    expect(faltasDeComprobar(examenDeProporcion(9, 1, [modeloDe(6, 0)]))).toStrictEqual('sin faltas');
    expect(faltasDeComprobar(examenDeProporcion(8, 2, [modeloDe(6, 0)]))).toStrictEqual(fuera(2, 0));
  });

  it.each([
    [0, 10],
    [5, 5],
    [10, 0],
  ])(
    '@TARE-2.7 sin preguntas en los modelos no se mira la proporción: %i cerradas y %i abiertas',
    (cerradas, abiertas) => {
      expect(faltasDeComprobar(examenDeProporcion(cerradas, abiertas, [modeloDe(0, 0)]))).toStrictEqual('sin faltas');
    },
  );

  it('@TARE-2.7 un modelo sin preguntas no quita las de los demás', () => {
    const json = examenDeProporcion(7, 3, [modeloDe(0, 0), modeloDe(6, 4)]);

    expect(faltasDeComprobar(json)).toStrictEqual('sin faltas');
    expect(faltasDeComprobar(examenDeProporcion(9, 1, [modeloDe(0, 0), modeloDe(6, 4)]))).toStrictEqual(fuera(1, 4));
    expect(faltasDeComprobar(examenDeProporcion(10, 0, [modeloDe(0, 0), modeloDe(6, 4)]))).toStrictEqual(fuera(0, 4));
  });
});

describe('comprobarExamen: enunciados ya vistos', () => {
  const ENERO = new Date('2026-01-10T10:00:00Z');
  const MARZO = new Date('2026-03-10T10:00:00Z');
  const JUNIO = new Date('2026-06-10T10:00:00Z');
  const deExamen = (enunciado: string, entregadoEn: Date) => ({ enunciado, entregadoEn });

  const conEnunciado = (enunciado: string): Json =>
    conPreguntas(cerrada('C1', 'O1', { enunciado }), cerrada('C2', 'O2'), cerrada('C3', 'O3'), abierta('A1'));

  it('@TARE-3.3 con el mismo enunciado que un ítem del contenido', () => {
    const contexto = { ...O1_O2_O3, enunciadosDelContenido: ['¿Qué es la memoria?'] };

    expect(faltasDeComprobar(conEnunciado('¿Qué es la memoria?'), contexto)).toStrictEqual([
      deLaPregunta('repite_enunciado_del_contenido', 'C1'),
    ]);
  });

  it('@TARE-3.3 si varios exámenes tienen ese enunciado, la fecha es la del más reciente, esté donde esté en la lista', () => {
    const contexto = {
      ...O1_O2_O3,
      enunciadosDeExamenes: [
        deExamen('¿Qué es la memoria?', MARZO),
        deExamen('¿qué es la MEMORIA?', JUNIO),
        deExamen('¿Qué es la memoria?', ENERO),
      ],
    };

    expect(faltasDeComprobar(conEnunciado('¿Qué es la memoria?'), contexto)).toStrictEqual([
      { ...deLaPregunta('repite_enunciado_de_examen_anterior', 'C1'), examenDel: JUNIO },
    ]);
  });

  it('@TARE-3.3 dos preguntas repetidas de exámenes distintos dan dos faltas, cada una con su fecha', () => {
    const contexto = {
      ...O1_O2_O3,
      enunciadosDeExamenes: [deExamen('Enunciado de C1', ENERO), deExamen('Enunciado de C2', MARZO)],
    };

    expect(
      faltasDeComprobar(
        conPreguntas(cerrada('C1', 'O1'), cerrada('C2', 'O2'), cerrada('C3', 'O3'), abierta('A1')),
        contexto,
      ),
    ).toStrictEqual([
      { ...deLaPregunta('repite_enunciado_de_examen_anterior', 'C1'), examenDel: ENERO },
      { ...deLaPregunta('repite_enunciado_de_examen_anterior', 'C2'), examenDel: MARZO },
    ]);
  });

  it('@TARE-3.3 con el mismo enunciado que una pregunta de un examen anterior', () => {
    const contexto = { ...O1_O2_O3, enunciadosDeExamenes: [deExamen('¿Qué es la memoria?', MARZO)] };

    expect(faltasDeComprobar(conEnunciado('¿Qué es la memoria?'), contexto)).toStrictEqual([
      { ...deLaPregunta('repite_enunciado_de_examen_anterior', 'C1'), examenDel: MARZO },
    ]);
  });

  it.each([
    ['mayúsculas distintas', '¿QUÉ ES la Memoria?', '¿qué es la memoria?'],
    ['espacios al principio y al final', '   ¿Qué es la memoria?  ', '¿Qué es la memoria?'],
    ['espacios repetidos', '¿Qué   es  la memoria?', '¿Qué es la memoria?'],
    ['tabuladores y saltos de línea', '¿Qué\tes\n la memoria?', '¿Qué es la memoria?'],
    ['espacios de más solo en el contexto', '¿Qué es la memoria?', ' ¿QUÉ  es la   memoria?\n'],
  ])('@TARE-3.3 es el mismo enunciado con %s', (_nombre, enunciado, visto) => {
    const contexto = { ...O1_O2_O3, enunciadosDelContenido: [visto] };

    expect(faltasDeComprobar(conEnunciado(enunciado), contexto)).toStrictEqual([
      deLaPregunta('repite_enunciado_del_contenido', 'C1'),
    ]);
  });

  it('@TARE-3.3 un enunciado parafraseado o que solo contiene al otro no se detecta', () => {
    const contexto = {
      ...O1_O2_O3,
      enunciadosDelContenido: ['¿Qué es la memoria?'],
      enunciadosDeExamenes: [deExamen('Define la memoria', MARZO)],
    };

    expect(faltasDeComprobar(conEnunciado('Explica qué es la memoria'), contexto)).toBe('sin faltas');
    expect(faltasDeComprobar(conEnunciado('¿Qué es la memoria? Razona'), contexto)).toBe('sin faltas');
    expect(faltasDeComprobar(conEnunciado('¿Qué es la memoria'), contexto)).toBe('sin faltas');
  });

  it('@TARE-3.3 los espacios cuentan como uno solo, pero no desaparecen: sin ellos es otro enunciado', () => {
    const contexto = { ...O1_O2_O3, enunciadosDelContenido: ['¿Qué es la memoria?'] };

    expect(faltasDeComprobar(conEnunciado('¿Quéeslamemoria?'), contexto)).toBe('sin faltas');
  });

  it('@TARE-3.3 sin enunciados vistos, nada se repite', () => {
    expect(faltasDeComprobar(conEnunciado('¿Qué es la memoria?'))).toBe('sin faltas');
  });

  it('@TARE-3.3 una pregunta que repite un enunciado del contenido y uno de un examen da las dos faltas, y solo la suya', () => {
    const contexto = {
      ...O1_O2_O3,
      enunciadosDelContenido: ['¿Qué es la memoria?', 'Enunciado de C3'],
      enunciadosDeExamenes: [deExamen('  ¿QUÉ ES la memoria?', MARZO)],
    };

    expect(faltasDeComprobar(conEnunciado('¿Qué es la memoria?'), contexto)).toStrictEqual([
      deLaPregunta('repite_enunciado_del_contenido', 'C1'),
      deLaPregunta('repite_enunciado_del_contenido', 'C3'),
      { ...deLaPregunta('repite_enunciado_de_examen_anterior', 'C1'), examenDel: MARZO },
    ]);
  });

  it('@TARE-2.7 las faltas del dominio van en su orden: objetivo, sin pregunta, proporción y enunciados', () => {
    const contexto = {
      objetivos: ['O1', 'O2', 'O3', 'O4'],
      enunciadosDelContenido: ['Enunciado de C1'],
      enunciadosDeExamenes: [deExamen('Enunciado de C1', JUNIO)],
    };
    const json = conPreguntas(
      cerrada('C1', 'O1'),
      cerrada('C2', 'O9'),
      abierta('A1', 'O2'),
      abierta('A2', 'O3'),
      abierta('A3', 'O3'),
    );

    expect(faltasDeComprobar(json, contexto)).toStrictEqual([
      deLaPregunta('formato_no_valido', 'C2'),
      { codigo: 'sin_pregunta_de_objetivo', objetivo: 'O4' },
      { codigo: 'abiertas_fuera_de_proporcion', abiertas: 3, minimo: 0, maximo: 2 },
      deLaPregunta('repite_enunciado_del_contenido', 'C1'),
      { ...deLaPregunta('repite_enunciado_de_examen_anterior', 'C1'), examenDel: JUNIO },
    ]);
  });
});
