import { describe, expect, it } from 'vitest';
import { leerExamen, type Falta } from '../../../../src/dominio/tare/examen-final.ts';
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
} from './examen-auxiliar.ts';

describe('leerExamen: sin_modelo_citado', () => {
  const citada = {
    universidad: 'Universidad de Ejemplo',
    direccion: 'https://ejemplo.edu',
    preguntas_cerradas: 3,
    preguntas_abiertas: 1,
  };
  const sinCitar = { preguntas_cerradas: 3, preguntas_abiertas: 1, minutos: 90 };

  it('@TARE-2.5 modelos vacía: ningún examen de modelo', () => {
    expect(faltasDeLeer(conDuracionDeLaIa({ modelos: [] }))).toStrictEqual([{ codigo: 'sin_modelo_citado' }]);
  });

  it('@TARE-2.7 sin modelos y con la duración de los modelos, tampoco hay de dónde sacar la duración', () => {
    expect(faltasDeLeer(examenValido({ modelos: [] }))).toStrictEqual([
      { codigo: 'sin_modelo_citado' },
      { codigo: 'sin_duracion' },
    ]);
  });

  it.each([
    ['sin documento ni universidad', sinCitar],
    ['con universidad y sin dirección', { ...sinCitar, universidad: 'Universidad de Ejemplo' }],
    ['con dirección y sin universidad', { ...sinCitar, direccion: 'https://ejemplo.edu' }],
  ])('@TARE-2.7 un modelo %s no está citado', (_nombre, modelo) => {
    expect(faltasDeLeer(examenValido({ modelos: [modelo] }))).toStrictEqual([{ codigo: 'sin_modelo_citado' }]);
  });

  it('@TARE-2.7 basta que un modelo no esté citado para la falta, una sola vez, aunque otro sí lo esté', () => {
    expect(faltasDeLeer(examenValido({ modelos: [MODELO, sinCitar, sinCitar] }))).toStrictEqual([
      { codigo: 'sin_modelo_citado' },
    ]);
  });

  it('@TARE-2.3 un modelo se cita con su documento o con su universidad y su dirección', () => {
    expect(leerExamen(examenValido({ modelos: [MODELO, citada] })).ok).toBe(true);
    expect(leerExamen(examenValido({ modelos: [{ ...sinCitar, documento: 'parcial-2024.pdf' }] })).ok).toBe(true);
  });
});

describe('leerExamen: sin_duracion', () => {
  const SIN_DURACION: readonly Falta[] = [{ codigo: 'sin_duracion' }];

  it.each([
    ['falta', undefined],
    ['es un texto', '90 minutos'],
    ['es null', null],
    ['es una lista', [90, false]],
    ['no tiene minutos', { propuesta_por_la_ia: false }],
    ['tiene minutos 0', { minutos: 0, propuesta_por_la_ia: false }],
    ['tiene minutos negativos', { minutos: -5, propuesta_por_la_ia: false }],
    ['tiene minutos que no son un número', { minutos: '90', propuesta_por_la_ia: false }],
    ['tiene minutos infinitos', { minutos: Number.POSITIVE_INFINITY, propuesta_por_la_ia: false }],
    ['no dice si la propone la IA', { minutos: 90 }],
    ['dice que la propone la IA con un texto', { minutos: 90, propuesta_por_la_ia: 'sí' }],
    ['dice que la propone la IA con un 1', { minutos: 90, propuesta_por_la_ia: 1 }],
  ])('@TARE-2.7 duracion %s', (_nombre, duracion) => {
    expect(faltasDeLeer(examenValido({ duracion }))).toStrictEqual(SIN_DURACION);
  });

  it('@TARE-2.7 duracion con minutos que se pueden contar con decimales: vale', () => {
    const json = examenValido({ duracion: { minutos: 1.5, propuesta_por_la_ia: false } });

    expect(leerExamen(json)).toStrictEqual({ ok: true, examen: json });
  });

  it('@TARE-2.7 si la duración sale de los modelos y ningún modelo tiene minutos, no hay duración', () => {
    const sinMinutos = { documento: 'parcial-2024.pdf', preguntas_cerradas: 3, preguntas_abiertas: 1 };

    expect(faltasDeLeer(examenValido({ modelos: [sinMinutos, { ...sinMinutos, documento: 'b.pdf' }] }))).toStrictEqual(
      SIN_DURACION,
    );
  });

  it('@TARE-2.8 basta que un modelo, aunque no sea el primero, tenga minutos', () => {
    const sinMinutos = { documento: 'otro.pdf', preguntas_cerradas: 3, preguntas_abiertas: 1 };

    expect(leerExamen(examenValido({ modelos: [sinMinutos, MODELO] })).ok).toBe(true);
  });

  it('@TARE-2.9 si la propone la IA, los modelos no tienen que tener minutos', () => {
    const sinMinutos = { documento: 'parcial-2024.pdf', preguntas_cerradas: 6, preguntas_abiertas: 4 };

    expect(
      leerExamen(examenValido({ modelos: [sinMinutos], duracion: { minutos: 60, propuesta_por_la_ia: true } })).ok,
    ).toBe(true);
  });
});

describe('leerExamen: las abiertas', () => {
  it('@TARE-2.7 una abierta sin respuesta de referencia', () => {
    expect(faltasDeLeer(conAbierta({ respuesta_de_referencia: undefined }))).toStrictEqual([
      deLaPregunta('abierta_sin_respuesta_de_referencia', 'A1'),
    ]);
  });

  it.each([
    ['un texto vacío', ''],
    ['un texto de solo espacios', '  \n '],
    ['algo que no es un texto', 42],
  ])('@TARE-2.7 una abierta con la respuesta de referencia en %s', (_nombre, referencia) => {
    expect(faltasDeLeer(conAbierta({ respuesta_de_referencia: referencia }))).toStrictEqual([
      deLaPregunta('abierta_sin_respuesta_de_referencia', 'A1'),
    ]);
  });

  it('@TARE-2.7 una abierta sin el ejemplo de uno de sus niveles', () => {
    expect(
      faltasDeLeer(conAbierta({ ejemplos_por_nivel: [{ nivel: 1, ejemplo: 'Ejemplo del nivel 1' }] })),
    ).toStrictEqual([deLaPregunta('abierta_sin_ejemplo_de_nivel', 'A1')]);
  });

  it('@TARE-2.7 una abierta sin ningún ejemplo, con la lista vacía', () => {
    expect(faltasDeLeer(conAbierta({ ejemplos_por_nivel: [] }))).toStrictEqual([
      deLaPregunta('abierta_sin_ejemplo_de_nivel', 'A1'),
    ]);
  });

  it.each([
    ['vacío', ''],
    ['de solo espacios', '   '],
  ])('@TARE-2.7 una abierta con el ejemplo de un nivel %s cuenta como sin ejemplo', (_nombre, ejemplo) => {
    const ejemplos = [
      { nivel: 1, ejemplo: 'Ejemplo del nivel 1' },
      { nivel: 2, ejemplo },
    ];

    expect(faltasDeLeer(conAbierta({ ejemplos_por_nivel: ejemplos }))).toStrictEqual([
      deLaPregunta('abierta_sin_ejemplo_de_nivel', 'A1'),
    ]);
  });

  it('@TARE-2.7 un ejemplo vacío de otro nivel no tapa la falta del ejemplo de un nivel del criterio', () => {
    const ejemplos = [
      { nivel: 1, ejemplo: 'Ejemplo del nivel 1' },
      { nivel: 9, ejemplo: 'Ejemplo de un nivel que no está' },
    ];

    expect(faltasDeLeer(conAbierta({ ejemplos_por_nivel: ejemplos }))).toStrictEqual([
      deLaPregunta('abierta_sin_ejemplo_de_nivel', 'A1'),
    ]);
  });

  it('@TARE-2.7 los ejemplos de niveles que no son de ningún criterio no estorban', () => {
    const ejemplos = [
      { nivel: 0, ejemplo: 'Ejemplo del nivel 0' },
      { nivel: 1, ejemplo: 'Ejemplo del nivel 1' },
      { nivel: 2, ejemplo: 'Ejemplo del nivel 2' },
    ];
    const json = conAbierta({ ejemplos_por_nivel: ejemplos });

    expect(leerExamen(json)).toStrictEqual({ ok: true, examen: json });
  });

  it('@TARE-2.7 con varios criterios, el ejemplo de cada nivel de cada uno', () => {
    const criterios = [
      { criterio: 'Argumento', niveles: [{ nivel: 1, descriptor: 'a' }], nivel_que_basta: 1 },
      { criterio: 'Estilo', niveles: [{ nivel: 3, descriptor: 'b' }], nivel_que_basta: 3 },
    ];
    const ejemplos = [{ nivel: 1, ejemplo: 'Ejemplo del nivel 1' }];

    expect(faltasDeLeer(conAbierta({ rubrica: criterios, ejemplos_por_nivel: ejemplos }))).toStrictEqual([
      deLaPregunta('abierta_sin_ejemplo_de_nivel', 'A1'),
    ]);
    expect(
      leerExamen(conAbierta({ rubrica: criterios, ejemplos_por_nivel: [...ejemplos, { nivel: 3, ejemplo: 'e' }] })).ok,
    ).toBe(true);
  });

  it('@TARE-2.7 una abierta con un criterio sin nivel_que_basta', () => {
    const criterio = {
      criterio: 'Argumento',
      niveles: [
        { nivel: 1, descriptor: 'a' },
        { nivel: 2, descriptor: 'b' },
      ],
    };

    expect(faltasDeLeer(conAbierta({ rubrica: [criterio] }))).toStrictEqual([
      deLaPregunta('criterio_sin_nivel_que_basta', 'A1'),
    ]);
  });

  it.each([
    ['uno que no es de sus niveles', 3],
    ['uno que es un texto igual a un nivel', '2'],
    ['uno que es null', null],
  ])('@TARE-2.7 una abierta con un criterio con %s como nivel_que_basta', (_nombre, basta) => {
    const criterio = {
      criterio: 'Argumento',
      niveles: [
        { nivel: 1, descriptor: 'a' },
        { nivel: 2, descriptor: 'b' },
      ],
      nivel_que_basta: basta,
    };

    expect(faltasDeLeer(conAbierta({ rubrica: [criterio] }))).toStrictEqual([
      deLaPregunta('criterio_sin_nivel_que_basta', 'A1'),
    ]);
  });

  it('@TARE-2.7 el nivel_que_basta puede ser el más bajo o cualquiera de sus niveles', () => {
    const criterio = {
      criterio: 'Argumento',
      niveles: [
        { nivel: 1, descriptor: 'a' },
        { nivel: 2, descriptor: 'b' },
      ],
      nivel_que_basta: 1,
    };
    const json = conAbierta({ rubrica: [criterio] });

    expect(leerExamen(json)).toStrictEqual({ ok: true, examen: json });
  });

  it('@TARE-2.7 basta que uno de los criterios no diga qué nivel basta', () => {
    const bueno = { criterio: 'Argumento', niveles: [{ nivel: 1, descriptor: 'a' }], nivel_que_basta: 1 };
    const malo = { criterio: 'Estilo', niveles: [{ nivel: 1, descriptor: 'a' }], nivel_que_basta: 2 };

    expect(faltasDeLeer(conAbierta({ rubrica: [bueno, malo] }))).toStrictEqual([
      deLaPregunta('criterio_sin_nivel_que_basta', 'A1'),
    ]);
  });

  it('@TARE-2.7 una abierta con las tres faltas las da en este orden, y una cerrada no tiene ninguna', () => {
    const rubrica = [{ criterio: 'Argumento', niveles: [{ nivel: 1, descriptor: 'a' }] }];
    const mala = { respuesta_de_referencia: '', rubrica, ejemplos_por_nivel: [] };

    expect(faltasDeLeer(conPreguntas(cerrada('C1'), abierta('A1', 'O1', mala)))).toStrictEqual([
      deLaPregunta('abierta_sin_respuesta_de_referencia', 'A1'),
      deLaPregunta('abierta_sin_ejemplo_de_nivel', 'A1'),
      deLaPregunta('criterio_sin_nivel_que_basta', 'A1'),
    ]);
  });

  it('@TARE-2.7 las faltas de una abierta mal escrita de formato no se dan además de la de formato', () => {
    const json = conAbierta({ rubrica: [], respuesta_de_referencia: '', ejemplos_por_nivel: [] });

    expect(faltasDeLeer(json)).toStrictEqual([deLaPregunta('formato_no_valido', 'A1')]);
  });
});

describe('leerExamen: el orden de las faltas', () => {
  it('@TARE-2.7 formato, modelo citado, duración y abiertas; dentro de un código, el orden de las preguntas', () => {
    const sinCitar = { preguntas_cerradas: 3, preguntas_abiertas: 1 };
    const sinRespuesta = { respuesta_de_referencia: undefined };
    const sinTodo = {
      respuesta_de_referencia: '',
      ejemplos_por_nivel: [],
      rubrica: [{ criterio: 'A', niveles: [{ nivel: 1, descriptor: 'a' }] }],
    };
    const json = {
      modelos: [sinCitar],
      duracion: undefined,
      preguntas: [
        abierta('A1', 'O1', sinTodo),
        abierta('A2', 'O1', sinRespuesta),
        cerrada('C1', 'O1', { opciones: [] }),
        abierta('A3', 'O1', sinRespuesta),
      ],
    };

    expect(faltasDeLeer(json)).toStrictEqual([
      deLaPregunta('formato_no_valido', 'C1'),
      { codigo: 'sin_modelo_citado' },
      { codigo: 'sin_duracion' },
      deLaPregunta('abierta_sin_respuesta_de_referencia', 'A1'),
      deLaPregunta('abierta_sin_respuesta_de_referencia', 'A2'),
      deLaPregunta('abierta_sin_respuesta_de_referencia', 'A3'),
      deLaPregunta('abierta_sin_ejemplo_de_nivel', 'A1'),
      deLaPregunta('criterio_sin_nivel_que_basta', 'A1'),
    ]);
  });

  it('@TARE-2.7 un modelo y una pregunta mal escritos dan una sola falta de formato, la primera', () => {
    const json = examenValido({
      modelos: [{ ...MODELO, minutos: 0 }],
      duracion: { minutos: 60, propuesta_por_la_ia: true },
      preguntas: [cerrada('C1', 'O1', { opciones: [] }), cerrada('C2')],
    });

    expect(faltasDeLeer(json)).toStrictEqual([FORMATO, deLaPregunta('formato_no_valido', 'C1')]);
  });
});
