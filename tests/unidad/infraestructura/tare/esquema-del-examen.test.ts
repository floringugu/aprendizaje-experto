import { describe, expect, it } from 'vitest';
import type { ExamenDeLaIa } from '../../../../src/aplicacion/tare/examen-final.ts';
import {
  ESQUEMA_DE_LA_CORRECCION,
  ESQUEMA_DEL_EXAMEN,
  ESQUEMA_DEL_RECONOCIMIENTO,
} from '../../../../src/infraestructura/tare/esquema-del-examen.ts';

// Los esquemas de `--json-schema` de la IA del «Examen final» (TARE-2 y TARE-4): la forma de lo que entrega, no lo que la
// aplicación comprueba después. Se miran sus propiedades y las obligatorias contra un examen de ejemplo en el formato de
// `ExamenDeLaIa`, para que un campo del formato que el esquema no conozca, o uno obligatorio que el ejemplo no tenga,
// haga fallar la prueba.

/** Un trozo de esquema, lo justo para recorrerlo en las pruebas. */
interface Esquema {
  readonly type?: string;
  readonly minimum?: number;
  readonly minItems?: number;
  readonly required?: readonly string[];
  readonly enum?: readonly string[];
  readonly anyOf?: readonly Esquema[];
  readonly items?: Esquema;
  readonly properties?: Readonly<Record<string, Esquema>>;
}

const reconocimiento: Esquema = ESQUEMA_DEL_RECONOCIMIENTO;
const examen: Esquema = ESQUEMA_DEL_EXAMEN;
const correccion: Esquema = ESQUEMA_DE_LA_CORRECCION;

const propiedades = (esquema: Esquema | undefined): string[] => Object.keys(esquema?.properties ?? {});
const obligatorias = (esquema: Esquema | undefined): readonly string[] => esquema?.required ?? [];
const deLaPropiedad = (esquema: Esquema | undefined, nombre: string): Esquema | undefined =>
  esquema?.properties?.[nombre];

/** Un examen del formato de la IA con todos los campos, también los opcionales. */
const EXAMEN_COMPLETO: ExamenDeLaIa = {
  modelos: [
    {
      documento: 'parcial-2024.pdf',
      universidad: 'Universidad',
      direccion: 'https://ejemplo.org',
      preguntas_cerradas: 1,
      preguntas_abiertas: 1,
      minutos: 90,
    },
  ],
  duracion: { minutos: 90, propuesta_por_la_ia: false },
  preguntas: [
    { tipo: 'cerrada', id: 'C1', objetivo: 'O1', enunciado: '¿2 + 2?', opciones: ['3', '4'], correcta: '4' },
    {
      tipo: 'abierta',
      id: 'A1',
      objetivo: 'O1',
      enunciado: 'Explica',
      rubrica: [{ criterio: 'Claridad', niveles: [{ nivel: 1, descriptor: 'Clara' }], nivel_que_basta: 1 }],
      respuesta_de_referencia: 'Porque sí.',
      ejemplos_por_nivel: [{ nivel: 1, ejemplo: 'Porque sí.' }],
    },
  ],
};

const modeloDelEjemplo = EXAMEN_COMPLETO.modelos[0];
const [cerradaDelEjemplo, abiertaDelEjemplo] = EXAMEN_COMPLETO.preguntas;
const criterioDelEjemplo = abiertaDelEjemplo?.tipo === 'abierta' ? abiertaDelEjemplo.rubrica[0] : undefined;

describe('ESQUEMA_DEL_RECONOCIMIENTO', () => {
  const examenes = deLaPropiedad(reconocimiento, 'examenes');

  it('@TARE-2.3 es un objeto con la lista `examenes`, obligatoria', () => {
    expect(reconocimiento.type).toBe('object');
    expect(propiedades(reconocimiento)).toEqual(['examenes']);
    expect(reconocimiento.required).toEqual(['examenes']);
    expect(examenes?.type).toBe('array');
    expect(examenes?.items?.type).toBe('object');
  });

  it('@TARE-2.3 cada examen trae `documento` y las dos cifras, y los `minutos` solo si los dice', () => {
    const modelo = examenes?.items;
    expect(propiedades(modelo)).toEqual(['documento', 'preguntas_cerradas', 'preguntas_abiertas', 'minutos']);
    expect(obligatorias(modelo)).toEqual(['documento', 'preguntas_cerradas', 'preguntas_abiertas']);
    expect(deLaPropiedad(modelo, 'documento')?.type).toBe('string');
  });

  it('las cifras son enteros desde 0 y los minutos, enteros desde 1', () => {
    const modelo = examenes?.items;
    for (const cifra of ['preguntas_cerradas', 'preguntas_abiertas']) {
      expect(deLaPropiedad(modelo, cifra)).toEqual({ type: 'integer', minimum: 0 });
    }
    expect(deLaPropiedad(modelo, 'minutos')).toEqual({ type: 'integer', minimum: 1 });
  });
});

describe('ESQUEMA_DEL_EXAMEN', () => {
  const [conExamen, nulo] = deLaPropiedad(examen, 'examen')?.anyOf ?? [];
  const preguntas = deLaPropiedad(conExamen, 'preguntas')?.items?.anyOf ?? [];
  const [cerrada, abierta] = preguntas;

  it('@TARE-2.5 es un objeto con `examen`, obligatorio, que es un examen o `null`', () => {
    expect(examen.type).toBe('object');
    expect(propiedades(examen)).toEqual(['examen']);
    expect(examen.required).toEqual(['examen']);
    expect(deLaPropiedad(examen, 'examen')?.anyOf).toHaveLength(2);
    expect(conExamen?.type).toBe('object');
    expect(nulo).toEqual({ type: 'null' });
  });

  it('el examen tiene `modelos`, `duracion` y `preguntas`, todos obligatorios, como el formato de la IA', () => {
    expect(propiedades(conExamen)).toEqual(Object.keys(EXAMEN_COMPLETO));
    expect(obligatorias(conExamen)).toEqual(['modelos', 'duracion', 'preguntas']);
  });

  it('cada modelo cita `documento`, `universidad` o `direccion` y trae las cifras: solo estas son obligatorias', () => {
    const modelo = deLaPropiedad(conExamen, 'modelos')?.items;
    expect(deLaPropiedad(conExamen, 'modelos')?.type).toBe('array');
    expect(propiedades(modelo)).toEqual(Object.keys(modeloDelEjemplo ?? {}));
    expect(obligatorias(modelo)).toEqual(['preguntas_cerradas', 'preguntas_abiertas']);
    expect(deLaPropiedad(modelo, 'minutos')).toEqual({ type: 'integer', minimum: 1 });
    expect(deLaPropiedad(modelo, 'preguntas_cerradas')).toEqual({ type: 'integer', minimum: 0 });
  });

  it('la duración trae los minutos y si la propuso la IA', () => {
    const duracion = deLaPropiedad(conExamen, 'duracion');
    expect(propiedades(duracion)).toEqual(Object.keys(EXAMEN_COMPLETO.duracion ?? {}));
    expect(obligatorias(duracion)).toEqual(['minutos', 'propuesta_por_la_ia']);
    expect(deLaPropiedad(duracion, 'minutos')).toEqual({ type: 'integer', minimum: 1 });
    expect(deLaPropiedad(duracion, 'propuesta_por_la_ia')?.type).toBe('boolean');
  });

  it('las preguntas son cerradas o abiertas, cada una con su `tipo`', () => {
    expect(preguntas).toHaveLength(2);
    expect(deLaPropiedad(conExamen, 'preguntas')?.type).toBe('array');
    expect(deLaPropiedad(cerrada, 'tipo')?.enum).toEqual(['cerrada']);
    expect(deLaPropiedad(abierta, 'tipo')?.enum).toEqual(['abierta']);
  });

  it('una cerrada trae objetivo, enunciado, opciones y la correcta, todo obligatorio', () => {
    expect(propiedades(cerrada)).toEqual(Object.keys(cerradaDelEjemplo ?? {}));
    expect(obligatorias(cerrada)).toEqual(['tipo', 'id', 'objetivo', 'enunciado', 'opciones', 'correcta']);
    const opciones = deLaPropiedad(cerrada, 'opciones');
    expect(opciones?.type).toBe('array');
    expect(opciones?.minItems).toBe(1);
    expect(opciones?.items?.type).toBe('string');
  });

  it('@TARE-2.7 una abierta trae rúbrica, respuesta de referencia y ejemplos por nivel, todo obligatorio', () => {
    expect(propiedades(abierta)).toEqual(Object.keys(abiertaDelEjemplo ?? {}));
    expect(obligatorias(abierta)).toEqual([
      'tipo',
      'id',
      'objetivo',
      'enunciado',
      'rubrica',
      'respuesta_de_referencia',
      'ejemplos_por_nivel',
    ]);
    const ejemplos = deLaPropiedad(abierta, 'ejemplos_por_nivel');
    expect(ejemplos?.type).toBe('array');
    expect(propiedades(ejemplos?.items)).toEqual(['nivel', 'ejemplo']);
    expect(obligatorias(ejemplos?.items)).toEqual(['nivel', 'ejemplo']);
    expect(deLaPropiedad(ejemplos?.items, 'nivel')?.type).toBe('number');
  });

  it('@TARE-2.7 cada criterio de la rúbrica trae sus niveles y el nivel que basta', () => {
    const rubrica = deLaPropiedad(abierta, 'rubrica');
    const criterio = rubrica?.items;
    expect(rubrica?.type).toBe('array');
    expect(rubrica?.minItems).toBe(1);
    expect(propiedades(criterio)).toEqual(Object.keys(criterioDelEjemplo ?? {}));
    expect(obligatorias(criterio)).toEqual(['criterio', 'niveles', 'nivel_que_basta']);
    expect(deLaPropiedad(criterio, 'nivel_que_basta')?.type).toBe('number');
    const niveles = deLaPropiedad(criterio, 'niveles');
    expect(niveles?.type).toBe('array');
    expect(niveles?.minItems).toBe(1);
    expect(propiedades(niveles?.items)).toEqual(['nivel', 'descriptor']);
    expect(obligatorias(niveles?.items)).toEqual(['nivel', 'descriptor']);
  });
});

describe('ESQUEMA_DE_LA_CORRECCION', () => {
  const criterios = deLaPropiedad(correccion, 'criterios');
  const nota = criterios?.items;
  // Una pasada como la que lee `leerPasada` (`config/peticion-ia.md`, R2): con los campos de la nota, ni más ni menos.
  const NOTA_DE_EJEMPLO = { criterio: 'Argumento', nivel: 1, justificacion: 'Da un argumento.' };

  it('@TARE-4.2 es un objeto con la lista `criterios`, obligatoria y con al menos una nota', () => {
    expect(correccion.type).toBe('object');
    expect(propiedades(correccion)).toEqual(['criterios']);
    expect(correccion.required).toEqual(['criterios']);
    expect(criterios?.type).toBe('array');
    expect(criterios?.minItems).toBe(1);
    expect(nota?.type).toBe('object');
  });

  it('@TARE-4.2 cada nota trae el criterio, el nivel y la justificación, todos obligatorios', () => {
    expect(propiedades(nota)).toEqual(Object.keys(NOTA_DE_EJEMPLO));
    expect(obligatorias(nota)).toEqual(Object.keys(NOTA_DE_EJEMPLO));
  });

  it('@TARE-4.2 el criterio y la justificación son textos no vacíos y el nivel, un número', () => {
    expect(deLaPropiedad(nota, 'criterio')).toEqual({ type: 'string', minLength: 1 });
    expect(deLaPropiedad(nota, 'justificacion')).toEqual({ type: 'string', minLength: 1 });
    expect(deLaPropiedad(nota, 'nivel')).toEqual({ type: 'number' });
  });
});

/** Todos los trozos del esquema que dicen sus propiedades, con su camino: `anyOf`, `items` y `properties` incluidos. */
function conPropiedades(esquema: Esquema, camino: string): [string, Esquema][] {
  const hijos: [string, Esquema][] = [
    ...(esquema.anyOf ?? []).map((rama, posicion): [string, Esquema] => [`${camino}.anyOf[${String(posicion)}]`, rama]),
    ...(esquema.items === undefined ? [] : [[`${camino}.items`, esquema.items] as [string, Esquema]]),
    ...Object.entries(esquema.properties ?? {}).map(([nombre, hijo]): [string, Esquema] => [
      `${camino}.${nombre}`,
      hijo,
    ]),
  ];
  const propio: [string, Esquema][] = esquema.properties === undefined ? [] : [[camino, esquema]];
  return [...propio, ...hijos.flatMap(([caminoHijo, hijo]) => conPropiedades(hijo, caminoHijo))];
}

describe('los tres esquemas, enteros', () => {
  it.each([
    ['reconocimiento', reconocimiento],
    ['examen', examen],
    ['corrección', correccion],
  ])('cada trozo con propiedades del esquema de %s es de tipo `object`', (_nombre, esquema) => {
    const trozos = conPropiedades(esquema, '$');
    expect(trozos.length).toBeGreaterThan(1);
    expect(trozos.filter(([, trozo]) => trozo.type !== 'object').map(([camino]) => camino)).toEqual([]);
  });
});
