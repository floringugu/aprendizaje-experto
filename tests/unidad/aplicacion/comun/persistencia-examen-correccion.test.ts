import { describe, expect, it, vi } from 'vitest';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import { cargarProgreso } from '../../../../src/aplicacion/comun/persistencia.ts';
import { cargarExamen, examenAJson } from '../../../../src/aplicacion/comun/persistencia-examen.ts';
import { ExamenDelDominio } from '../../../../src/aplicacion/tare/estado-examen.ts';
import type { ExamenPorCorregir } from '../../../../src/aplicacion/tare/estado-examen.ts';
import type { CriterioCorregido } from '../../../../src/dominio/tare/correccion-abierta.ts';
import type { PreguntaCorregida } from '../../../../src/dominio/tare/examen-final.ts';
import { abiertaComprobada, examenComprobado, modelo } from '../../dominio/tare/examen-auxiliar.ts';
import { DOMINIO_VACIO, guardada, recargada } from './persistencia-fabricas.ts';

// La corrección de las preguntas abiertas en `progreso.json` (TARE-4.5, INST-1.4): los `criterios` de una abierta que
// corrigió la IA y el examen entregado por tiempo que espera a la IA, `porCorregir` (TARE-2.10). El resto del examen
// (en curso y entregados) está en `persistencia-examen.test.ts`.

const EMPEZADO = new Date('2026-04-06T08:00:00Z');
const ENTREGADO = new Date('2026-04-06T10:00:00Z');
const EMPEZADO_ISO = '2026-04-06T08:00:00.000Z';
const ENTREGADO_ISO = '2026-04-06T10:00:00.000Z';
const LUGAR = 'dominios.ficticio.examen';
const revisa = (lugar: string): string => `progreso.json no cumple el formato: revisa ${lugar}.`;

const EXAMEN = examenComprobado(
  [modelo({ documento: 'parcial-2025.pdf', minutos: 120 })],
  { minutos: 120, propuesta_por_la_ia: false },
  [abiertaComprobada('A1', 'O2')],
);

/** Lo que hay en memoria de un examen por corregir y cómo va en el fichero. */
const POR_CORREGIR: ExamenPorCorregir = {
  examen: EXAMEN,
  empezadoEn: EMPEZADO,
  respuestas: new Map([['A1', 'Mi respuesta']]),
  entregadoEn: ENTREGADO,
};
const POR_CORREGIR_EN_JSON = {
  examen: EXAMEN,
  empezadoEn: EMPEZADO_ISO,
  respuestas: { A1: 'Mi respuesta' },
  entregadoEn: ENTREGADO_ISO,
};

const ARGUMENTO: CriterioCorregido = {
  criterio: 'Argumento',
  notas: [1, 1, 2],
  mediana: 1,
  justificacion: 'Da un argumento, pero no lo apoya.',
  descriptorDeLaMediana: 'da un argumento',
  descriptorDelNivelMasAlto: 'lo apoya en la teoría',
  dudosa: false,
};
const EJEMPLO: CriterioCorregido = {
  criterio: 'Ejemplo',
  notas: [0, 1, 2, 0.5],
  mediana: 0.5,
  justificacion: 'El ejemplo no encaja.',
  descriptorDeLaMediana: 'no pone ejemplo',
  descriptorDelNivelMasAlto: 'pone un ejemplo propio',
  dudosa: true,
};
/** Una abierta corregida con dos criterios; uno es dudoso, y por eso la pregunta también. */
const CORREGIDA: PreguntaCorregida = {
  id: 'A1',
  objetivo: 'O2',
  tipo: 'abierta',
  enunciado: 'Argumenta B.',
  respuesta: 'Porque C.',
  resultado: 'dudosa',
  criterios: [ARGUMENTO, EJEMPLO],
};
/** La misma pregunta sin corregir: la IA no la pudo corregir, y no lleva `criterios`. */
const SIN_CORREGIR: PreguntaCorregida = {
  id: 'A1',
  objetivo: 'O2',
  tipo: 'abierta',
  enunciado: 'Argumenta B.',
  respuesta: 'Porque C.',
  resultado: 'dudosa',
};

/** Lo que el fichero guarda de una pregunta: lo que `JSON.stringify` deja, que es lo que se vuelve a leer. */
const comoEnElFichero = (pregunta: PreguntaCorregida): unknown => JSON.parse(JSON.stringify(pregunta)) as unknown;

/** Un examen del dominio con un solo entregado con esa `pregunta`. */
function conEntregado(pregunta: PreguntaCorregida): ExamenDelDominio {
  const examen = new ExamenDelDominio();
  examen.registrar({ entregadoEn: ENTREGADO, preguntas: [pregunta] });
  return examen;
}

/** Un examen del dominio que `cargarExamen` rellena con `examenEnFichero`. */
function cargado(examenEnFichero: unknown): ExamenDelDominio {
  const examen = new ExamenDelDominio();
  cargarExamen(examen, { examen: examenEnFichero }, 'dominios.ficticio.');
  return examen;
}

describe('examenAJson: el examen por corregir y los criterios', () => {
  it('@TARE-2.10 un examen por corregir va como el en curso, más la fecha de la entrega en ISO', () => {
    const examen = new ExamenDelDominio();
    examen.restaurar(undefined, [], POR_CORREGIR);
    expect(examenAJson(examen)).toStrictEqual({ examen: { entregados: [], porCorregir: POR_CORREGIR_EN_JSON } });
  });

  it('@TARE-2.10 con un examen en curso y entregados, cada uno va en su sitio y el por corregir no se pierde', () => {
    const examen = new ExamenDelDominio();
    examen.restaurar({ examen: EXAMEN, empezadoEn: EMPEZADO, respuestas: new Map() }, [], POR_CORREGIR);
    examen.registrar({ entregadoEn: ENTREGADO, preguntas: [] });
    expect(examenAJson(examen)).toStrictEqual({
      examen: {
        enCurso: { examen: EXAMEN, empezadoEn: EMPEZADO_ISO, respuestas: {} },
        entregados: [{ entregadoEn: ENTREGADO_ISO, preguntas: [] }],
        porCorregir: POR_CORREGIR_EN_JSON,
      },
    });
  });

  it('@TARE-4.5 una abierta corregida lleva sus criterios con los nombres del tipo, en su orden', () => {
    const escrito = examenAJson(conEntregado(CORREGIDA));
    expect(escrito).toStrictEqual({
      examen: { entregados: [{ entregadoEn: ENTREGADO_ISO, preguntas: [comoEnElFichero(CORREGIDA)] }] },
    });
    expect(JSON.stringify(escrito)).toContain('"notas":[1,1,2]');
  });

  it('@TARE-4.5 una pregunta sin corregir no lleva la propiedad `criterios`', () => {
    const { examen } = examenAJson(conEntregado(SIN_CORREGIR)) as {
      examen: { entregados: { preguntas: object[] }[] };
    };
    expect(Object.hasOwn(examen.entregados[0]?.preguntas[0] ?? {}, 'criterios')).toBe(false);
  });

  it('@TARE-4.5 una lista de criterios vacía se guarda vacía: no es lo mismo que no tenerla', () => {
    const escrito = examenAJson(conEntregado({ ...SIN_CORREGIR, criterios: [] }));
    expect(escrito).toStrictEqual({
      examen: {
        entregados: [
          { entregadoEn: ENTREGADO_ISO, preguntas: [{ ...(comoEnElFichero(SIN_CORREGIR) as object), criterios: [] }] },
        ],
      },
    });
  });
});

describe('cargarExamen: el examen por corregir y los criterios', () => {
  it('@TARE-2.10 un examen por corregir vuelve con sus fechas como fecha y sus respuestas en un mapa', () => {
    const examen = cargado({ entregados: [], porCorregir: POR_CORREGIR_EN_JSON });
    expect(examen.porCorregir).toStrictEqual(POR_CORREGIR);
    expect(examen.porCorregir?.entregadoEn).toBeInstanceOf(Date);
    expect(examen.porCorregir?.empezadoEn).toBeInstanceOf(Date);
    expect(examen.enCurso).toBeUndefined();
    expect(examen.entregados).toStrictEqual([]);
    expect(examen.cambios).toBe(0);
  });

  it('@TARE-2.10 sin `porCorregir` no hay ningún examen por corregir, y recargar no deja el de antes', () => {
    const examen = new ExamenDelDominio();
    examen.restaurar(undefined, [], POR_CORREGIR);
    cargarExamen(examen, { examen: { entregados: [] } }, 'dominios.ficticio.');
    expect(examen.porCorregir).toBeUndefined();
  });

  it('@TARE-4.5 los criterios vuelven con todas sus propiedades, las notas como números y en su orden', () => {
    const { entregados } = cargado({
      entregados: [{ entregadoEn: ENTREGADO_ISO, preguntas: [comoEnElFichero(CORREGIDA)] }],
    });
    expect(entregados).toStrictEqual([{ entregadoEn: ENTREGADO, preguntas: [CORREGIDA] }]);
  });

  it('@TARE-4.5 una pregunta sin `criterios` se carga sin la propiedad, no con una lista vacía', () => {
    const { entregados } = cargado({
      entregados: [{ entregadoEn: ENTREGADO_ISO, preguntas: [comoEnElFichero(SIN_CORREGIR)] }],
    });
    expect(Object.hasOwn(entregados[0]?.preguntas[0] ?? {}, 'criterios')).toBe(false);
  });

  it('@TARE-4.5 una lista de criterios vacía se carga vacía', () => {
    const { entregados } = cargado({
      entregados: [
        { entregadoEn: ENTREGADO_ISO, preguntas: [{ ...(comoEnElFichero(SIN_CORREGIR) as object), criterios: [] }] },
      ],
    });
    expect(entregados[0]?.preguntas[0]?.criterios).toStrictEqual([]);
  });
});

/** El fichero que lleva `porCorregir` o los `criterios` malos: un examen del dominio «ficticio» con lo que se cambie. */
const conPorCorregir = (cambios: object) => ({ entregados: [], porCorregir: { ...POR_CORREGIR_EN_JSON, ...cambios } });
const conCriterio = (cambios: object) => ({
  entregados: [
    {
      entregadoEn: ENTREGADO_ISO,
      preguntas: [{ ...(comoEnElFichero(CORREGIDA) as object), criterios: [{ ...ARGUMENTO, ...cambios }] }],
    },
  ],
});
const conCriterios = (criterios: unknown) => ({
  entregados: [{ entregadoEn: ENTREGADO_ISO, preguntas: [{ ...(comoEnElFichero(CORREGIDA) as object), criterios }] }],
});

const PREGUNTA = `${LUGAR}.entregados[0].preguntas[0]`;
/** Las propiedades de un criterio con los valores que no valen: `undefined` es que falte. */
const MALAS_DEL_CRITERIO: readonly (readonly [string, readonly unknown[]])[] = [
  ['criterio', [undefined, null, 5, ['Argumento']]],
  ['notas', [undefined, null, {}, 'x', 5]],
  ['mediana', [undefined, null, '1', {}, [1]]],
  ['justificacion', [undefined, null, 5]],
  ['descriptorDeLaMediana', [undefined, null, 5]],
  ['descriptorDelNivelMasAlto', [undefined, null, 5]],
  ['dudosa', [undefined, null, 'true', 0, 1]],
];

/** El lugar que se nombra, cómo queda el `examen` del fichero con un valor malo y los valores malos que se prueban. */
type CasoMalo = readonly [string, (malo: unknown) => unknown, readonly unknown[]];

const CASOS: readonly CasoMalo[] = [
  [`${LUGAR}.porCorregir`, (malo) => ({ entregados: [], porCorregir: malo }), [null, [], 'x', 5]],
  [`${LUGAR}.porCorregir.examen`, (malo) => conPorCorregir({ examen: malo }), [undefined, null, [], {}, 'x']],
  [`${LUGAR}.porCorregir.empezadoEn`, (malo) => conPorCorregir({ empezadoEn: malo }), [undefined, null, 'ayer', 5]],
  [`${LUGAR}.porCorregir.respuestas`, (malo) => conPorCorregir({ respuestas: malo }), [undefined, null, [], 'x']],
  [`${LUGAR}.porCorregir.respuestas.A1`, (malo) => conPorCorregir({ respuestas: { A1: malo } }), [null, 5, ['x']]],
  [`${LUGAR}.porCorregir.entregadoEn`, (malo) => conPorCorregir({ entregadoEn: malo }), [undefined, null, 'ayer', '']],
  [`${PREGUNTA}.criterios`, conCriterios, [null, {}, 'x', 5]],
  [`${PREGUNTA}.criterios[0]`, (malo) => conCriterios([malo, ARGUMENTO]), [null, 5, 'x', []]],
  [`${PREGUNTA}.criterios[1]`, (malo) => conCriterios([ARGUMENTO, malo]), [null, 5, 'x', []]],
  ...MALAS_DEL_CRITERIO.map(([propiedad, malos]): CasoMalo => [
    `${PREGUNTA}.criterios[0].${propiedad}`,
    (malo) => conCriterio({ [propiedad]: malo }),
    malos,
  ]),
  [`${PREGUNTA}.criterios[0].notas[1]`, (malo) => conCriterio({ notas: [1, malo, 2] }), ['x', null, {}, [1], true]],
];

const CASOS_MALOS = CASOS.flatMap(([lugar, ficheroCon, malos]) =>
  malos.map((malo): [string, unknown] => [lugar, ficheroCon(malo)]),
);

/** El fichero con el dominio «ficticio» y ese `examen`. */
const ficheroCon = (examen: unknown): Uint8Array =>
  new TextEncoder().encode(JSON.stringify({ version: 1, dominios: { ficticio: { ...DOMINIO_VACIO, examen } } }));

describe('cargarProgreso: rechaza un examen por corregir o unos criterios mal formados, nombrando el lugar', () => {
  it.each(CASOS_MALOS)('«%s» con %j', (lugar, examen) => {
    const escribir = vi.fn();
    expect(cargarProgreso({ leer: () => ficheroCon(examen), escribir })).toStrictEqual({
      ok: false,
      motivo: revisa(lugar),
    });
    expect(escribir).not.toHaveBeenCalled();
  });

  it('una nota que el JSON escribe fuera de lo finito (`1e999` se lee como `Infinity`) se rechaza nombrando su lugar', () => {
    // `JSON.stringify` no puede escribir `Infinity` (lo escribe como `null`): se pone a mano en el texto.
    const texto = new TextDecoder()
      .decode(ficheroCon(conCriterio({ notas: [1, 'INFINITO', 2] })))
      .replace('"INFINITO"', '1e999');
    expect(cargarProgreso({ leer: () => new TextEncoder().encode(texto), escribir: vi.fn() })).toStrictEqual({
      ok: false,
      motivo: revisa(`${PREGUNTA}.criterios[0].notas[1]`),
    });
  });

  it('un `porCorregir` bueno y unos criterios buenos se leen sin rechazo', () => {
    const examen = {
      entregados: [{ entregadoEn: ENTREGADO_ISO, preguntas: [comoEnElFichero(CORREGIDA)] }],
      porCorregir: POR_CORREGIR_EN_JSON,
    };
    expect(cargarProgreso({ leer: () => ficheroCon(examen), escribir: vi.fn() }).ok).toBe(true);
  });
});

/** Una persona con el examen por corregir y un entregado con la abierta corregida en «ficticio». */
function personaConCorreccion(): EstadoPersona {
  const persona = new EstadoPersona();
  const { examen } = persona.estadoDe('ficticio');
  examen.restaurar(undefined, [{ entregadoEn: ENTREGADO, preguntas: [CORREGIDA, SIN_CORREGIR] }], POR_CORREGIR);
  return persona;
}

describe('guardarProgreso y cargarProgreso: la corrección sobrevive a guardar y cargar', () => {
  it('@TARE-4.5 guardar escribe el examen por corregir y los criterios dentro del examen del dominio', () => {
    expect(guardada(personaConCorreccion())).toStrictEqual({
      version: 1,
      dominios: {
        ficticio: {
          ...DOMINIO_VACIO,
          examen: {
            entregados: [
              {
                entregadoEn: ENTREGADO_ISO,
                preguntas: [comoEnElFichero(CORREGIDA), comoEnElFichero(SIN_CORREGIR)],
              },
            ],
            porCorregir: POR_CORREGIR_EN_JSON,
          },
        },
      },
    });
  });

  it('@TARE-4.5 ida y vuelta: el examen por corregir y los criterios vuelven como se guardaron', () => {
    const { examen } = recargada(personaConCorreccion()).estadoDe('ficticio');
    expect(examen.porCorregir).toStrictEqual(POR_CORREGIR);
    expect(examen.entregados).toStrictEqual([{ entregadoEn: ENTREGADO, preguntas: [CORREGIDA, SIN_CORREGIR] }]);
    expect(examen.cambios).toBe(0);
  });

  it('@TARE-2.10 un dominio solo con examen por corregir se guarda, y no deja examen en curso ni entregados', () => {
    const persona = new EstadoPersona();
    persona.estadoDe('ficticio').examen.restaurar(undefined, [], POR_CORREGIR);
    expect(guardada(persona)).toStrictEqual({
      version: 1,
      dominios: { ficticio: { ...DOMINIO_VACIO, examen: { entregados: [], porCorregir: POR_CORREGIR_EN_JSON } } },
    });
    const { examen } = recargada(persona).estadoDe('ficticio');
    expect(examen.porCorregir).toStrictEqual(POR_CORREGIR);
    expect(examen.enCurso).toBeUndefined();
    expect(examen.entregados).toStrictEqual([]);
  });
});
