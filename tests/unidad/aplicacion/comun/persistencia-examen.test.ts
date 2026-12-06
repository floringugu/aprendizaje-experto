import { describe, expect, it, vi } from 'vitest';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import { cargarProgreso } from '../../../../src/aplicacion/comun/persistencia.ts';
import { cargarExamen, examenAJson } from '../../../../src/aplicacion/comun/persistencia-examen.ts';
import { FormatoRoto } from '../../../../src/aplicacion/comun/persistencia-lectura.ts';
import { ExamenDelDominio } from '../../../../src/aplicacion/tare/estado-examen.ts';
import type { ExamenEntregado } from '../../../../src/aplicacion/tare/estado-examen.ts';
import type { PreguntaCorregida } from '../../../../src/dominio/tare/examen-final.ts';
import { abiertaComprobada, cerradaComprobada, examenComprobado, modelo } from '../../dominio/tare/examen-auxiliar.ts';
import { DOMINIO_VACIO, guardada, recargada } from './persistencia-fabricas.ts';

// La parte `examen` de `progreso.json` (TARE-2): se guarda dentro de cada dominio y se recarga con `restaurar`, que no
// cuenta como cambio. Sin examen en curso ni entregados no se escribe, y un fichero anterior al examen carga vacío.
// El examen en curso es lo que permite que el tiempo corra aunque la persona cierre la aplicación (TARE-2.10).

const EMPEZADO = new Date('2026-03-02T10:00:00Z');
const ENTREGADO = new Date('2026-03-02T11:00:00Z');
const EMPEZADO_ISO = '2026-03-02T10:00:00.000Z';
const ENTREGADO_ISO = '2026-03-02T11:00:00.000Z';

/** Un examen de dos preguntas, C1 (cerrada de O1) y A1 (abierta de O2), con un modelo citado y duración propia. */
const EXAMEN = examenComprobado(
  [modelo({ documento: 'final-2025.pdf', minutos: 120 })],
  { minutos: 120, propuesta_por_la_ia: false },
  [cerradaComprobada('C1', 'O1'), abiertaComprobada('A1', 'O2')],
);

/** Otro examen, de una sola pregunta, con la duración propuesta por la IA (la lectura exige un modelo citado). */
const OTRO_EXAMEN = examenComprobado(
  [modelo({ documento: 'parcial-2023.pdf' })],
  { minutos: 60, propuesta_por_la_ia: true },
  [cerradaComprobada('C9', 'O3')],
);

const RESPUESTAS = { C1: 'b', A1: 'Mi respuesta abierta' };
const LUGAR = 'dominios.ficticio.examen';
const revisa = (lugar: string): string => `progreso.json no cumple el formato: revisa ${lugar}.`;

/** Las preguntas de un examen entregado: C1 acertada y A1 dudosa, o, sin responder, falladas. */
const RESPONDIDA: PreguntaCorregida = {
  id: 'C1',
  objetivo: 'O1',
  tipo: 'cerrada',
  enunciado: 'Enunciado de C1',
  respuesta: 'b',
  resultado: 'acertada',
};
const SIN_RESPONDER: PreguntaCorregida = {
  id: 'A1',
  objetivo: 'O2',
  tipo: 'abierta',
  enunciado: 'Enunciado de A1',
  respuesta: undefined,
  resultado: 'fallada',
};
const ENTREGADO_DEL_EXAMEN: ExamenEntregado = { entregadoEn: ENTREGADO, preguntas: [RESPONDIDA, SIN_RESPONDER] };
/** Cómo va ese mismo examen entregado en el fichero: la pregunta sin responder no lleva `respuesta`. */
const ENTREGADO_EN_JSON = {
  entregadoEn: ENTREGADO_ISO,
  preguntas: [
    { id: 'C1', objetivo: 'O1', tipo: 'cerrada', enunciado: 'Enunciado de C1', respuesta: 'b', resultado: 'acertada' },
    { id: 'A1', objetivo: 'O2', tipo: 'abierta', enunciado: 'Enunciado de A1', resultado: 'fallada' },
  ],
};
const EN_CURSO_EN_JSON = { examen: EXAMEN, empezadoEn: EMPEZADO_ISO, respuestas: RESPUESTAS };

/** Un examen del dominio con uno en curso (con dos respuestas) y uno entregado. */
function examenConDeTodo(): ExamenDelDominio {
  const examen = new ExamenDelDominio();
  examen.empezar(EXAMEN, EMPEZADO);
  examen.responder('C1', 'b');
  examen.responder('A1', 'Mi respuesta abierta');
  examen.registrar(ENTREGADO_DEL_EXAMEN);
  return examen;
}

/** Un examen del dominio que `cargarExamen` rellena con `examen`, o con nada si es `undefined`. */
function cargado(examenEnFichero?: unknown): ExamenDelDominio {
  const examen = new ExamenDelDominio();
  cargarExamen(examen, examenEnFichero === undefined ? {} : { examen: examenEnFichero }, 'dominios.ficticio.');
  return examen;
}

/** Lo que dice el fichero de un examen en curso o de entregados, con lo que se cambie. */
const enCurso = (cambios: object = {}) => ({ ...EN_CURSO_EN_JSON, ...cambios });
const conEnCurso = (cambios: object = {}) => ({ enCurso: enCurso(cambios), entregados: [] });
const entregado = (cambios: object = {}) => ({ ...ENTREGADO_EN_JSON, ...cambios });
const conPregunta = (cambios: object) => ({
  entregados: [entregado({ preguntas: [{ ...ENTREGADO_EN_JSON.preguntas[0], ...cambios }] })],
});

describe('examenAJson: el examen como va en el fichero', () => {
  it('sin examen en curso ni entregados no escribe nada', () => {
    expect(examenAJson(new ExamenDelDominio())).toStrictEqual({});
  });

  it('@TARE-2.10 un examen en curso va con su examen tal cual, su inicio en ISO y sus respuestas en un objeto', () => {
    const examen = new ExamenDelDominio();
    examen.empezar(EXAMEN, EMPEZADO);
    examen.responder('C1', 'b');
    examen.responder('A1', 'Mi respuesta abierta');
    expect(examenAJson(examen)).toStrictEqual({ examen: { enCurso: EN_CURSO_EN_JSON, entregados: [] } });
  });

  it('un examen en curso sin respuestas lleva un objeto vacío', () => {
    const examen = new ExamenDelDominio();
    examen.empezar(EXAMEN, EMPEZADO);
    expect(examenAJson(examen)).toStrictEqual({
      examen: { enCurso: { examen: EXAMEN, empezadoEn: EMPEZADO_ISO, respuestas: {} }, entregados: [] },
    });
  });

  it('solo entregados: no lleva `enCurso`; las fechas van en ISO y las preguntas sin responder no llevan `respuesta`', () => {
    const examen = new ExamenDelDominio();
    examen.registrar(ENTREGADO_DEL_EXAMEN);
    const escrito = examenAJson(examen) as { examen: { entregados: { preguntas: object[] }[] } };
    expect(escrito).toStrictEqual({ examen: { entregados: [ENTREGADO_EN_JSON] } });
    expect(Object.hasOwn(escrito.examen, 'enCurso')).toBe(false);
    expect(Object.hasOwn(escrito.examen.entregados[0]?.preguntas[1] ?? {}, 'respuesta')).toBe(false);
  });

  it('en curso y entregados a la vez, y los entregados en el orden en que se entregaron', () => {
    const otro = { ...ENTREGADO_DEL_EXAMEN, entregadoEn: EMPEZADO };
    const examen = examenConDeTodo();
    examen.registrar(otro);
    expect(examenAJson(examen)).toStrictEqual({
      examen: {
        enCurso: EN_CURSO_EN_JSON,
        entregados: [ENTREGADO_EN_JSON, { ...ENTREGADO_EN_JSON, entregadoEn: EMPEZADO_ISO }],
      },
    });
  });
});

describe('cargarExamen: recarga el examen', () => {
  it('@TARE-2.10 un examen en curso vuelve con su examen, su inicio como fecha y sus respuestas en un mapa', () => {
    const { enCurso: cargadoEnCurso, entregados } = cargado({ enCurso: EN_CURSO_EN_JSON, entregados: [] });
    expect(cargadoEnCurso).toStrictEqual({
      examen: EXAMEN,
      empezadoEn: EMPEZADO,
      respuestas: new Map([
        ['C1', 'b'],
        ['A1', 'Mi respuesta abierta'],
      ]),
    });
    expect(cargadoEnCurso?.empezadoEn).toBeInstanceOf(Date);
    expect(entregados).toStrictEqual([]);
  });

  it('los entregados vuelven en su orden, con la fecha como fecha y `respuesta` sin definir si no se respondió', () => {
    const otro = entregado({ entregadoEn: EMPEZADO_ISO, preguntas: [] });
    const { enCurso: cargadoEnCurso, entregados } = cargado({ entregados: [ENTREGADO_EN_JSON, otro] });
    expect(cargadoEnCurso).toBeUndefined();
    expect(entregados).toStrictEqual([ENTREGADO_DEL_EXAMEN, { entregadoEn: EMPEZADO, preguntas: [] }]);
    expect(entregados[0]?.entregadoEn).toBeInstanceOf(Date);
  });

  it('un fichero anterior al examen, sin `examen`, carga sin examen en curso ni entregados', () => {
    const examen = cargado();
    expect(examen.enCurso).toBeUndefined();
    expect(examen.entregados).toStrictEqual([]);
  });

  it('`restaurar` sustituye lo que hubiera: un fichero sin `examen` no deja el examen de antes', () => {
    const examen = examenConDeTodo();
    cargarExamen(examen, {}, 'dominios.ficticio.');
    expect(examen.enCurso).toBeDefined();
    cargarExamen(examen, { examen: { entregados: [] } }, 'dominios.ficticio.');
    expect(examen.enCurso).toBeUndefined();
    expect(examen.entregados).toStrictEqual([]);
  });

  it('cargar no cuenta como un cambio', () => {
    expect(cargado({ enCurso: EN_CURSO_EN_JSON, entregados: [ENTREGADO_EN_JSON] }).cambios).toBe(0);
  });

  it('el examen en curso se vuelve a leer con `leerExamen`: lo que sobra en el fichero se descarta', () => {
    const conSobrante = { ...EXAMEN, sobrante: 'x' };
    expect(cargado(conEnCurso({ examen: conSobrante })).enCurso?.examen).toStrictEqual(EXAMEN);
  });

  it.each(['cerrada', 'abierta'])('acepta el tipo «%s»', (tipo) => {
    const { entregados } = cargado(conPregunta({ tipo }));
    expect(entregados[0]?.preguntas[0]?.tipo).toBe(tipo);
  });

  it.each(['acertada', 'fallada', 'dudosa'])('acepta el resultado «%s»', (resultado) => {
    const { entregados } = cargado(conPregunta({ resultado }));
    expect(entregados[0]?.preguntas[0]?.resultado).toBe(resultado);
  });
});

/** Los valores malos de cada propiedad, con el `examen` del fichero que los lleva. */
const CASOS: readonly (readonly [string, (malo: unknown) => unknown, readonly unknown[]])[] = [
  [LUGAR, (malo) => malo, [null, [], 'x', 5]],
  [`${LUGAR}.entregados`, (malo) => ({ entregados: malo }), [undefined, null, {}, 'x', 5]],
  [`${LUGAR}.entregados[1]`, (malo) => ({ entregados: [ENTREGADO_EN_JSON, malo] }), [null, [], 'x', 5]],
  [`${LUGAR}.enCurso`, (malo) => ({ enCurso: malo, entregados: [] }), [null, [], 'x', 5]],
  [`${LUGAR}.enCurso.examen`, (malo) => conEnCurso({ examen: malo }), [undefined, null, [], {}, 'x', 5]],
  [`${LUGAR}.enCurso.empezadoEn`, (malo) => conEnCurso({ empezadoEn: malo }), [undefined, null, 'ayer', '', 5]],
  [`${LUGAR}.enCurso.respuestas`, (malo) => conEnCurso({ respuestas: malo }), [undefined, null, [], 'x', 5]],
  [`${LUGAR}.enCurso.respuestas.A1`, (malo) => conEnCurso({ respuestas: { C1: 'b', A1: malo } }), [null, 5, ['x']]],
  [`${LUGAR}.entregados[0].entregadoEn`, (malo) => ({ entregados: [entregado({ entregadoEn: malo })] }), ['ayer', 5]],
  [`${LUGAR}.entregados[0].preguntas`, (malo) => ({ entregados: [entregado({ preguntas: malo })] }), [{}, null, 'x']],
  [`${LUGAR}.entregados[0].preguntas[0]`, (malo) => ({ entregados: [entregado({ preguntas: [malo] })] }), [null, 5]],
  [`${LUGAR}.entregados[0].preguntas[0].id`, (malo) => conPregunta({ id: malo }), [undefined, null, 5]],
  [`${LUGAR}.entregados[0].preguntas[0].objetivo`, (malo) => conPregunta({ objetivo: malo }), [undefined, null, 5]],
  [
    `${LUGAR}.entregados[0].preguntas[0].tipo`,
    (malo) => conPregunta({ tipo: malo }),
    [undefined, 'otra', 'toString', 5],
  ],
  [`${LUGAR}.entregados[0].preguntas[0].enunciado`, (malo) => conPregunta({ enunciado: malo }), [undefined, null, 5]],
  [`${LUGAR}.entregados[0].preguntas[0].respuesta`, (malo) => conPregunta({ respuesta: malo }), [null, 5, ['b']]],
  [
    `${LUGAR}.entregados[0].preguntas[0].resultado`,
    (malo) => conPregunta({ resultado: malo }),
    [undefined, 'otro', 'toString', 5, null],
  ],
];

const CASOS_MALOS = CASOS.flatMap(([lugar, ficheroCon, malos]) =>
  malos.map((malo): [string, unknown] => [lugar, ficheroCon(malo)]),
);

/** El fichero con el dominio «ficticio» y ese `examen`; sin `examen` si es `undefined`. */
function fichero(examen: unknown): Uint8Array {
  const dominio = examen === undefined ? DOMINIO_VACIO : { ...DOMINIO_VACIO, examen };
  return new TextEncoder().encode(JSON.stringify({ version: 1, dominios: { ficticio: dominio } }));
}

describe('cargarProgreso: rechaza un examen mal formado, nombrando el lugar y sin escribir', () => {
  it.each(CASOS_MALOS)('«%s» con %j', (lugar, examen) => {
    const escribir = vi.fn();
    const resultado = cargarProgreso({ leer: () => fichero(examen), escribir });
    expect(resultado).toStrictEqual({ ok: false, motivo: revisa(lugar) });
    expect(escribir).not.toHaveBeenCalled();
  });

  it('cargarExamen lanza `FormatoRoto` con el prefijo que le dan delante del lugar', () => {
    const cargar = () => {
      cargarExamen(new ExamenDelDominio(), { examen: conEnCurso({ empezadoEn: 'ayer' }) }, 'raiz.');
    };
    expect(cargar).toThrow(FormatoRoto);
    expect(cargar).toThrow(revisa('raiz.examen.enCurso.empezadoEn'));
  });

  it('un `enCurso` sin `entregados` también está mal, aunque el examen en curso sea bueno', () => {
    expect(cargarProgreso({ leer: () => fichero({ enCurso: EN_CURSO_EN_JSON }), escribir: vi.fn() })).toStrictEqual({
      ok: false,
      motivo: revisa(`${LUGAR}.entregados`),
    });
  });
});

/** Una persona con el dominio «ficticio» con de todo (examen en curso y entregado) y «otro» con otro examen en curso. */
function personaConExamen(): EstadoPersona {
  const persona = new EstadoPersona();
  persona
    .estadoDe('ficticio')
    .examen.restaurar({ examen: EXAMEN, empezadoEn: EMPEZADO, respuestas: new Map(Object.entries(RESPUESTAS)) }, [
      ENTREGADO_DEL_EXAMEN,
    ]);
  persona.estadoDe('otro').examen.empezar(OTRO_EXAMEN, EMPEZADO);
  return persona;
}

/** Una persona con el dominio «ficticio», que nunca ha empezado un examen. */
function personaSinExamen(): EstadoPersona {
  const persona = new EstadoPersona();
  persona.estadoDe('ficticio');
  return persona;
}

describe('guardarProgreso y cargarProgreso: el examen sobrevive a guardar y cargar', () => {
  it('@TARE-2.10 guardar escribe el examen de cada dominio en el suyo', () => {
    expect(guardada(personaConExamen())).toStrictEqual({
      version: 1,
      dominios: {
        ficticio: { ...DOMINIO_VACIO, examen: { enCurso: EN_CURSO_EN_JSON, entregados: [ENTREGADO_EN_JSON] } },
        otro: {
          ...DOMINIO_VACIO,
          examen: {
            enCurso: {
              examen: OTRO_EXAMEN,
              empezadoEn: EMPEZADO_ISO,
              respuestas: {},
            },
            entregados: [],
          },
        },
      },
    });
  });

  it('sin examen no escribe `examen`: el fichero es el de antes del examen final', () => {
    expect(guardada(personaSinExamen())).toStrictEqual({ version: 1, dominios: { ficticio: DOMINIO_VACIO } });
  });

  it('@TARE-2.10 ida y vuelta: el examen en curso y los entregados vuelven como se guardaron', () => {
    const { examen } = recargada(personaConExamen()).estadoDe('ficticio');
    expect(examen.enCurso).toStrictEqual({
      examen: EXAMEN,
      empezadoEn: EMPEZADO,
      respuestas: new Map(Object.entries(RESPUESTAS)),
    });
    expect(examen.entregados).toStrictEqual([ENTREGADO_DEL_EXAMEN]);
    expect(examen.cambios).toBe(0);
  });

  it('ida y vuelta de un examen en curso sin respuestas, y cada dominio con el suyo', () => {
    const { examen } = recargada(personaConExamen()).estadoDe('otro');
    expect(examen.enCurso?.respuestas).toStrictEqual(new Map());
    expect(examen.enCurso?.examen.duracion).toStrictEqual({ minutos: 60, propuesta_por_la_ia: true });
    expect(examen.entregados).toStrictEqual([]);
  });

  it('ida y vuelta de solo entregados: no queda examen en curso', () => {
    const persona = new EstadoPersona();
    persona.estadoDe('ficticio').examen.registrar(ENTREGADO_DEL_EXAMEN);
    const { examen } = recargada(persona).estadoDe('ficticio');
    expect(examen.enCurso).toBeUndefined();
    expect(examen.entregados).toStrictEqual([ENTREGADO_DEL_EXAMEN]);
  });

  it('ida y vuelta de un dominio sin examen: queda vacío', () => {
    const { examen } = recargada(personaSinExamen()).estadoDe('ficticio');
    expect(examen.enCurso).toBeUndefined();
    expect(examen.entregados).toStrictEqual([]);
  });
});
