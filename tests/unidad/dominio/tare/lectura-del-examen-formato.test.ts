import { describe, expect, it } from 'vitest';
import { leerExamen } from '../../../../src/dominio/tare/examen-final.ts';
import {
  FORMATO,
  MODELO,
  abierta,
  cerrada,
  conAbierta,
  conDuracionDeLaIa,
  conPreguntas,
  deLaPregunta,
  examenValido,
  faltasDeLeer,
  type Json,
} from './examen-auxiliar.ts';

describe('leerExamen: lo que lee', () => {
  it('@TARE-2.7 un examen válido se lee tal cual, con sus modelos, su duración y sus preguntas', () => {
    expect(leerExamen(examenValido())).toStrictEqual({ ok: true, examen: examenValido() });
  });

  it('@TARE-2.7 lee los modelos con todos sus campos y los que solo citan universidad y dirección', () => {
    const modelos = [
      {
        universidad: 'Universidad de Ejemplo',
        direccion: 'https://ejemplo.edu/examen',
        preguntas_cerradas: 0,
        preguntas_abiertas: 0,
      },
      { ...MODELO, universidad: 'Otra', direccion: 'https://otra.edu', minutos: 45 },
    ];

    expect(leerExamen(examenValido({ modelos }))).toStrictEqual({ ok: true, examen: examenValido({ modelos }) });
  });

  it('@TARE-2.9 con la duración propuesta por la IA, los modelos no necesitan minutos', () => {
    const sinMinutos = { documento: 'parcial-2024.pdf', preguntas_cerradas: 3, preguntas_abiertas: 1 };
    const json = conDuracionDeLaIa({ modelos: [sinMinutos] });

    expect(leerExamen(json)).toStrictEqual({ ok: true, examen: json });
  });

  it('@TARE-2.7 descarta las propiedades de más, en todos los niveles', () => {
    const conSobras = examenValido({
      sobra: 1,
      modelos: [{ ...MODELO, sobra: 1 }],
      duracion: { minutos: 90, propuesta_por_la_ia: false, sobra: 1 },
      preguntas: [
        cerrada('C1', 'O1', { sobra: 1 }),
        cerrada('C2', 'O2'),
        cerrada('C3', 'O3'),
        abierta('A1', 'O1', {
          sobra: 1,
          rubrica: [
            {
              criterio: 'Argumento',
              sobra: 1,
              niveles: [
                { nivel: 1, descriptor: 'da un argumento', sobra: 1 },
                { nivel: 2, descriptor: 'lo apoya en la teoría' },
              ],
              nivel_que_basta: 2,
            },
          ],
          ejemplos_por_nivel: [
            { nivel: 1, ejemplo: 'Ejemplo del nivel 1', sobra: 1 },
            { nivel: 2, ejemplo: 'Ejemplo del nivel 2' },
          ],
        }),
      ],
    });

    expect(leerExamen(conSobras)).toStrictEqual({ ok: true, examen: examenValido() });
  });

  it('@TARE-2.7 lo que devuelve, guardado como JSON y leído de nuevo, se lee igual', () => {
    const modelos = [{ universidad: 'U', direccion: 'https://u.edu', preguntas_cerradas: 3, preguntas_abiertas: 1 }];
    const primera = leerExamen(conDuracionDeLaIa({ modelos }));
    if (!primera.ok) {
      throw new Error('el examen válido no se lee');
    }

    const guardado = JSON.stringify(primera.examen);

    expect(leerExamen(JSON.parse(guardado))).toStrictEqual(primera);
    // Los campos opcionales que faltan no quedan como `undefined`: no hay clave.
    expect(Object.keys(primera.examen.modelos[0] ?? {}).sort()).toStrictEqual([
      'direccion',
      'preguntas_abiertas',
      'preguntas_cerradas',
      'universidad',
    ]);
  });

  it('@TARE-2.7 acepta ids, objetivos y enunciados con espacios dentro y niveles con ceros', () => {
    const json = conPreguntas(cerrada('P 1', 'O 1', { enunciado: ' ¿Qué es? ' }), abierta('P 2', 'O 1', {}));

    expect(leerExamen(json)).toStrictEqual({ ok: true, examen: json });
  });
});

describe('leerExamen: formato_no_valido', () => {
  it.each([
    ['null', null],
    ['un número', 5],
    ['un texto', 'examen'],
    ['una lista', []],
  ])('@TARE-2.7 lo que lee no es un objeto: %s', (_nombre, json) => {
    expect(faltasDeLeer(json)).toStrictEqual([FORMATO]);
  });

  it.each([
    ['falta', undefined],
    ['es un texto', 'parcial'],
    ['es un objeto', { documento: 'x' }],
  ])('@TARE-2.7 modelos no es una lista: %s', (_nombre, modelos) => {
    expect(faltasDeLeer(conDuracionDeLaIa({ modelos }))).toStrictEqual([FORMATO]);
  });

  it.each([
    ['falta', undefined],
    ['es un texto', 'preguntas'],
    ['es un objeto', { C1: cerrada('C1') }],
    ['está vacía', []],
  ])('@TARE-2.7 preguntas no es una lista, o está vacía: %s', (_nombre, preguntas) => {
    expect(faltasDeLeer(examenValido({ preguntas }))).toStrictEqual([FORMATO]);
  });

  it.each<[string, unknown]>([
    ['no es un objeto', 'parcial-2024.pdf'],
    ['no es un objeto: null', null],
    ['no es un objeto: una lista', [3, 1]],
    ['sin preguntas_cerradas', { ...MODELO, preguntas_cerradas: undefined }],
    ['sin preguntas_abiertas', { ...MODELO, preguntas_abiertas: undefined }],
    ['preguntas_cerradas no es un número', { ...MODELO, preguntas_cerradas: '3' }],
    ['preguntas_abiertas no es un número', { ...MODELO, preguntas_abiertas: '1' }],
    ['preguntas_cerradas con decimales', { ...MODELO, preguntas_cerradas: 1.5 }],
    ['preguntas_abiertas con decimales', { ...MODELO, preguntas_abiertas: 0.5 }],
    ['preguntas_cerradas negativo', { ...MODELO, preguntas_cerradas: -1 }],
    ['preguntas_abiertas negativo', { ...MODELO, preguntas_abiertas: -1 }],
    ['minutos 0', { ...MODELO, minutos: 0 }],
    ['minutos negativos', { ...MODELO, minutos: -90 }],
    ['minutos que no son un número', { ...MODELO, minutos: '90' }],
    ['minutos infinitos', { ...MODELO, minutos: Number.POSITIVE_INFINITY }],
    ['documento vacío', { ...MODELO, documento: '' }],
    ['documento que no es un texto', { ...MODELO, documento: 7 }],
    ['universidad vacía', { ...MODELO, universidad: '' }],
    ['direccion vacía', { ...MODELO, direccion: '' }],
  ])('@TARE-2.7 un modelo %s', (_nombre, modelo) => {
    expect(faltasDeLeer(conDuracionDeLaIa({ modelos: [MODELO, modelo] }))).toStrictEqual([FORMATO]);
  });

  it('@TARE-2.7 los preguntas_cerradas y preguntas_abiertas de 0 valen, y un solo modelo mal no quita los demás', () => {
    const ceros = { documento: 'vacío.pdf', preguntas_cerradas: 0, preguntas_abiertas: 0 };

    expect(leerExamen(conDuracionDeLaIa({ modelos: [ceros, MODELO] })).ok).toBe(true);
  });

  it.each([
    ['sin tipo', { tipo: undefined }],
    ['con un tipo que no es cerrada ni abierta', { tipo: 'verdadero_falso' }],
    ['sin objetivo', { objetivo: undefined }],
    ['con el objetivo vacío', { objetivo: '' }],
    ['con el objetivo solo de espacios', { objetivo: '  ' }],
    ['con el objetivo que no es un texto', { objetivo: 3 }],
    ['sin enunciado', { enunciado: undefined }],
    ['con el enunciado vacío', { enunciado: '' }],
    ['con el enunciado solo de espacios', { enunciado: ' \n ' }],
    ['con el enunciado que no es un texto', { enunciado: ['¿Qué es?'] }],
    ['sin opciones', { opciones: undefined }],
    ['con las opciones en un texto', { opciones: 'a, b, c' }],
    ['con las opciones en un objeto', { opciones: { a: 'a', b: 'b' } }],
    ['con las opciones vacías', { opciones: [] }],
    ['con una sola opción', { opciones: ['b'] }],
    ['con una opción que no es un texto', { opciones: ['a', 5, 'b'] }],
    ['sin correcta', { correcta: undefined }],
    ['con una correcta que no está entre las opciones', { correcta: 'z' }],
    ['con una correcta que no es un texto', { correcta: 5, opciones: ['a', 'b', 5] }],
  ])('@TARE-2.7 una cerrada %s, con su id', (_nombre, cambios) => {
    const json = conPreguntas(cerrada('C1', 'O1', cambios), abierta('A1'));

    expect(faltasDeLeer(json)).toStrictEqual([deLaPregunta('formato_no_valido', 'C1')]);
  });

  it.each([
    ['sin id', { id: undefined }],
    ['con el id vacío', { id: '' }],
    ['con el id solo de espacios', { id: '   ' }],
    ['con el id que no es un texto', { id: 7 }],
  ])('@TARE-2.7 una pregunta %s: la falta no lleva pregunta', (_nombre, cambios) => {
    const json = conPreguntas(cerrada('C1', 'O1', cambios), abierta('A1'));

    expect(faltasDeLeer(json)).toStrictEqual([FORMATO]);
  });

  it.each<[string, unknown]>([
    ['no es un objeto', 'C1'],
    ['no es un objeto: null', null],
    ['no es un objeto: una lista', ['C1']],
  ])('@TARE-2.7 una pregunta que %s no tiene id que citar', (_nombre, pregunta) => {
    expect(faltasDeLeer(conPreguntas(cerrada('C1'), pregunta as Json))).toStrictEqual([FORMATO]);
  });

  it.each([
    ['sin rubrica', { rubrica: undefined }],
    ['con la rubrica en un texto', { rubrica: 'criterios' }],
    ['con la rubrica en un objeto', { rubrica: { criterio: 'Argumento' } }],
    ['con la rubrica vacía', { rubrica: [] }],
    ['con un criterio que no es un objeto', { rubrica: ['Argumento'] }],
    ['con un criterio que es null', { rubrica: [null] }],
    [
      'con un criterio sin texto',
      { rubrica: [{ criterio: 4, niveles: [{ nivel: 1, descriptor: 'd' }], nivel_que_basta: 1 }] },
    ],
    ['con un criterio sin niveles', { rubrica: [{ criterio: 'A', nivel_que_basta: 1 }] }],
    ['con un criterio con los niveles vacíos', { rubrica: [{ criterio: 'A', niveles: [], nivel_que_basta: 1 }] }],
    [
      'con un criterio con un nivel bueno y otro mal escrito',
      { rubrica: [{ criterio: 'A', niveles: [{ nivel: 1, descriptor: 'd' }, { nivel: 2 }], nivel_que_basta: 1 }] },
    ],
    [
      'con un criterio bueno y otro mal escrito',
      { rubrica: [{ criterio: 'A', niveles: [{ nivel: 1, descriptor: 'd' }], nivel_que_basta: 1 }, 'Estilo'] },
    ],
    ['con un ejemplo bueno y otro mal escrito', { ejemplos_por_nivel: [{ nivel: 1, ejemplo: 'e' }, { nivel: 2 }] }],
    [
      'con un criterio con los niveles en un texto',
      { rubrica: [{ criterio: 'A', niveles: 'uno', nivel_que_basta: 1 }] },
    ],
    ['con un nivel que no es un objeto', { rubrica: [{ criterio: 'A', niveles: [1], nivel_que_basta: 1 }] }],
    ['con un nivel que no es un número', { rubrica: [{ criterio: 'A', niveles: [{ nivel: '1', descriptor: 'd' }] }] }],
    ['con un nivel sin descriptor', { rubrica: [{ criterio: 'A', niveles: [{ nivel: 1 }], nivel_que_basta: 1 }] }],
    ['con un descriptor que no es un texto', { rubrica: [{ criterio: 'A', niveles: [{ nivel: 1, descriptor: 2 }] }] }],
    ['sin ejemplos_por_nivel', { ejemplos_por_nivel: undefined }],
    ['con los ejemplos_por_nivel en un texto', { ejemplos_por_nivel: 'ejemplos' }],
    ['con los ejemplos_por_nivel en un objeto', { ejemplos_por_nivel: { 1: 'ejemplo' } }],
    ['con un ejemplo que no es un objeto', { ejemplos_por_nivel: ['Ejemplo del nivel 1'] }],
    ['con un ejemplo con un nivel que no es un número', { ejemplos_por_nivel: [{ nivel: '1', ejemplo: 'e' }] }],
    ['con un ejemplo sin el texto', { ejemplos_por_nivel: [{ nivel: 1 }] }],
    ['con un ejemplo que no es un texto', { ejemplos_por_nivel: [{ nivel: 1, ejemplo: 3 }] }],
  ])('@TARE-2.7 una abierta %s, con su id', (_nombre, cambios) => {
    expect(faltasDeLeer(conAbierta(cambios))).toStrictEqual([deLaPregunta('formato_no_valido', 'A1')]);
  });

  it('@TARE-2.7 una pregunta con un tipo que no es abierta ni cerrada no se lee aunque tenga la forma de una abierta', () => {
    const json = conPreguntas(cerrada('C1'), abierta('A1', 'O1', { tipo: 'verdadero_falso' }));

    expect(faltasDeLeer(json)).toStrictEqual([deLaPregunta('formato_no_valido', 'A1')]);
  });

  it('@TARE-2.7 dos preguntas con el mismo id: una falta con ese id', () => {
    const json = conPreguntas(cerrada('C1', 'O1'), cerrada('C2', 'O2'), cerrada('C1', 'O3'), abierta('A1'));

    expect(faltasDeLeer(json)).toStrictEqual([deLaPregunta('formato_no_valido', 'C1')]);
  });

  it('@TARE-2.7 un id repetido tres veces, o repetido en una pregunta mal escrita, da una sola falta', () => {
    const triple = conPreguntas(cerrada('C1'), cerrada('C1'), cerrada('C1'));
    const malEscrita = conPreguntas(cerrada('C1', 'O1', { opciones: [] }), cerrada('C1'));

    expect(faltasDeLeer(triple)).toStrictEqual([deLaPregunta('formato_no_valido', 'C1')]);
    expect(faltasDeLeer(malEscrita)).toStrictEqual([deLaPregunta('formato_no_valido', 'C1')]);
  });

  it('@TARE-2.7 dos preguntas mal escritas dan una falta cada una, con su id si lo tienen', () => {
    const json = conPreguntas(
      cerrada('C1', 'O1', { opciones: [] }),
      cerrada('C2', 'O2', { objetivo: '' }),
      cerrada('C3', 'O3', { id: undefined }),
      cerrada('C4', 'O3', { id: undefined }),
    );

    expect(faltasDeLeer(json)).toStrictEqual([
      deLaPregunta('formato_no_valido', 'C1'),
      deLaPregunta('formato_no_valido', 'C2'),
      FORMATO,
    ]);
  });
});
