import { describe, expect, it } from 'vitest';
import { falloDeLaPiezaSuelta } from '../../../../src/aplicacion/comun/formato-contenido.ts';
import {
  comprobarFallos,
  criterio,
  enRespuesta,
  falloDe,
  item,
  ITEM,
  nivel,
  sin,
  type Pieza,
} from './formato-contenido-piezas.ts';

// Una pregunta abierta (@RECU-7) lleva en `respuesta` la `rubrica`, la `referencia` y los `ejemplos`: un criterio
// con sus niveles y el `nivel_que_basta`, un texto de referencia y un ejemplo por cada nivel de cada criterio.
const NIVELES_DE_LA_ABIERTA = [nivel({ nivel: 0 }), nivel({ nivel: 1 }), nivel({ nivel: 2 })];

function criterioDeAbierta(cambios: Pieza = {}): Pieza {
  return criterio({ niveles: NIVELES_DE_LA_ABIERTA, nivel_que_basta: 2, ...cambios });
}

function ejemploDeNivel(criterioDelEjemplo: string, nivelDelEjemplo: number): Pieza {
  return {
    criterio: criterioDelEjemplo,
    nivel: nivelDelEjemplo,
    ejemplo: `Respuesta de nivel ${String(nivelDelEjemplo)}`,
  };
}

const EJEMPLOS_DE_LA_ABIERTA = [0, 1, 2].map((numero) => ejemploDeNivel('Planteamiento', numero));

function abierta(cambios: Pieza = {}): Pieza {
  return {
    rubrica: [criterioDeAbierta()],
    referencia: 'Respuesta de referencia',
    ejemplos: EJEMPLOS_DE_LA_ABIERTA,
    ...cambios,
  };
}

const enAbierta = (cambios: Pieza): Pieza => enRespuesta(abierta(cambios));
const enRubricaDeAbierta = (...criterios: Pieza[]): Pieza => enAbierta({ rubrica: criterios });
const conEjemplos = (...ejemplos: unknown[]): Pieza => enAbierta({ ejemplos });
// Un segundo criterio con solo dos niveles: sus ejemplos son aparte de los del primero.
const OTRO_CRITERIO = criterioDeAbierta({
  criterio: 'Estructura',
  niveles: [nivel({ nivel: 0 }), nivel({ nivel: 1 })],
  nivel_que_basta: 1,
});
const EJEMPLOS_DEL_OTRO_CRITERIO = [0, 1].map((numero) => ejemploDeNivel('Estructura', numero));

describe('validarContenido: pregunta abierta', () => {
  comprobarFallos([
    // Una abierta solo la corrige la IA: no trae nada de lo que se compara. Los grupos anteriores se comprueban
    // antes (opciones, aceptadas, numérica), así que mal formados fallan con su propio nombre.
    ['@RECU-7 con opciones', enAbierta({ opciones: ['a', 'b'], correcta: 'a' }), ITEM, 'respuesta'],
    ['@RECU-7 con aceptadas', enAbierta({ aceptadas: ['x'] }), ITEM, 'respuesta'],
    ['@RECU-7 con un valor', enAbierta({ valor: 12 }), ITEM, 'respuesta'],
    [
      '@RECU-7 con valor, unidades y tolerancia',
      enAbierta({ valor: 12, unidades: ['kg'], tolerancia: 0.1 }),
      ITEM,
      'respuesta',
    ],
    ['@RECU-7 con unas opciones vacías falla antes en opciones', enAbierta({ opciones: [] }), ITEM, 'opciones'],
    ['@RECU-7 con unas aceptadas vacías falla antes en aceptadas', enAbierta({ aceptadas: [] }), ITEM, 'aceptadas'],
    ['@RECU-7 con un valor que no es un número falla antes en valor', enAbierta({ valor: 'a' }), ITEM, 'valor'],
    ['@RECU-7 con solo unas unidades falla antes en valor', enAbierta({ unidades: ['kg'] }), ITEM, 'valor'],
    // La rúbrica: lo que dice `faltaDeLaRubrica`, con la rúbrica de una tarea.
    ['@RECU-7 sin rúbrica', enRespuesta(sin(abierta(), 'rubrica')), ITEM, 'rubrica'],
    ['@RECU-7 con una rúbrica vacía', enAbierta({ rubrica: [] }), ITEM, 'rubrica'],
    ['@RECU-7 con una rúbrica que no es una lista', enAbierta({ rubrica: 'a' }), ITEM, 'rubrica'],
    ['@RECU-7 con un criterio que no es un objeto', enAbierta({ rubrica: ['Planteamiento'] }), ITEM, 'rubrica'],
    ['@RECU-7 con un criterio sin texto', enRubricaDeAbierta(criterioDeAbierta({ criterio: '' })), ITEM, 'criterio'],
    ['@RECU-7 con un criterio sin niveles', enRubricaDeAbierta(criterioDeAbierta({ niveles: [] })), ITEM, 'niveles'],
    [
      '@RECU-7 con un nivel que no es un objeto',
      enRubricaDeAbierta(criterioDeAbierta({ niveles: [0, 1, 2] })),
      ITEM,
      'niveles',
    ],
    [
      '@RECU-7 con un nivel cuyo número es un texto',
      enRubricaDeAbierta(criterioDeAbierta({ niveles: [nivel({ nivel: '0' })] })),
      ITEM,
      'nivel',
    ],
    [
      '@RECU-7 con un nivel sin descriptor',
      enRubricaDeAbierta(criterioDeAbierta({ niveles: [nivel({ descriptor: '' })] })),
      ITEM,
      'descriptor',
    ],
    [
      '@RECU-7 con una rúbrica mal formada falla antes que el nivel_que_basta',
      enRubricaDeAbierta(criterioDeAbierta({ niveles: [nivel({ descriptor: '' })], nivel_que_basta: 5 })),
      ITEM,
      'descriptor',
    ],
    // El nivel que basta es uno de los niveles de su criterio.
    [
      '@RECU-7 con un criterio sin nivel_que_basta',
      enRubricaDeAbierta(sin(criterioDeAbierta(), 'nivel_que_basta')),
      ITEM,
      'nivel_que_basta',
    ],
    [
      '@RECU-7 con un nivel_que_basta escrito como texto',
      enRubricaDeAbierta(criterioDeAbierta({ nivel_que_basta: '2' })),
      ITEM,
      'nivel_que_basta',
    ],
    [
      '@RECU-7 con un nivel_que_basta que no es ningún nivel',
      enRubricaDeAbierta(criterioDeAbierta({ nivel_que_basta: 3 })),
      ITEM,
      'nivel_que_basta',
    ],
    [
      '@RECU-7 con un nivel_que_basta entre dos niveles',
      enRubricaDeAbierta(criterioDeAbierta({ nivel_que_basta: 1.5 })),
      ITEM,
      'nivel_que_basta',
    ],
    [
      '@RECU-7 con un nivel_que_basta que es nivel de otro criterio y no del suyo',
      enRubricaDeAbierta(criterioDeAbierta(), { ...OTRO_CRITERIO, nivel_que_basta: 2 }),
      ITEM,
      'nivel_que_basta',
    ],
    [
      '@RECU-7 con un nivel_que_basta que falla antes que la referencia',
      enAbierta({ rubrica: [criterioDeAbierta({ nivel_que_basta: 5 })], referencia: '' }),
      ITEM,
      'nivel_que_basta',
    ],
    // La respuesta de referencia.
    ['@RECU-7 sin referencia', enRespuesta(sin(abierta(), 'referencia')), ITEM, 'referencia'],
    ['@RECU-7 con una referencia vacía', enAbierta({ referencia: '' }), ITEM, 'referencia'],
    ['@RECU-7 con una referencia que no es un texto', enAbierta({ referencia: 3 }), ITEM, 'referencia'],
    [
      '@RECU-7 con una referencia vacía falla antes que los ejemplos',
      enAbierta({ referencia: '', ejemplos: [] }),
      ITEM,
      'referencia',
    ],
    // Los ejemplos: bien formados (cada uno se prueba junto a los que cubren la rúbrica) y uno por nivel.
    ['@RECU-7 sin ejemplos', enRespuesta(sin(abierta(), 'ejemplos')), ITEM, 'ejemplos'],
    ['@RECU-7 con unos ejemplos que no son una lista', enAbierta({ ejemplos: 'a' }), ITEM, 'ejemplos'],
    ['@RECU-7 con unos ejemplos vacíos', conEjemplos(), ITEM, 'ejemplos'],
    ['@RECU-7 con un ejemplo que no es un objeto', conEjemplos(...EJEMPLOS_DE_LA_ABIERTA, 'a'), ITEM, 'ejemplos'],
    [
      '@RECU-7 con un ejemplo sin criterio',
      conEjemplos(...EJEMPLOS_DE_LA_ABIERTA, { nivel: 0, ejemplo: 'x' }),
      ITEM,
      'ejemplos',
    ],
    [
      '@RECU-7 con un ejemplo de criterio vacío',
      conEjemplos(...EJEMPLOS_DE_LA_ABIERTA, { criterio: '', nivel: 0, ejemplo: 'x' }),
      ITEM,
      'ejemplos',
    ],
    [
      '@RECU-7 con un ejemplo cuyo nivel es un texto',
      conEjemplos(...EJEMPLOS_DE_LA_ABIERTA, { criterio: 'Planteamiento', nivel: '1', ejemplo: 'x' }),
      ITEM,
      'ejemplos',
    ],
    [
      '@RECU-7 con un ejemplo sin texto',
      conEjemplos(...EJEMPLOS_DE_LA_ABIERTA, { criterio: 'Planteamiento', nivel: 1 }),
      ITEM,
      'ejemplos',
    ],
    [
      '@RECU-7 con un ejemplo de texto vacío',
      conEjemplos(...EJEMPLOS_DE_LA_ABIERTA, { criterio: 'Planteamiento', nivel: 1, ejemplo: '' }),
      ITEM,
      'ejemplos',
    ],
    [
      '@RECU-7 con un nivel sin su ejemplo',
      conEjemplos(ejemploDeNivel('Planteamiento', 0), ejemploDeNivel('Planteamiento', 2)),
      ITEM,
      'ejemplos',
    ],
    [
      '@RECU-7 con un ejemplo de otro criterio en lugar del suyo',
      conEjemplos(...EJEMPLOS_DE_LA_ABIERTA.slice(0, 2), ejemploDeNivel('Otro criterio', 2)),
      ITEM,
      'ejemplos',
    ],
    [
      '@RECU-7 con un ejemplo de un nivel que la rúbrica no tiene en lugar del suyo',
      conEjemplos(...EJEMPLOS_DE_LA_ABIERTA.slice(0, 2), ejemploDeNivel('Planteamiento', 3)),
      ITEM,
      'ejemplos',
    ],
    [
      '@RECU-7 con un segundo criterio sin ejemplos',
      enAbierta({ rubrica: [criterioDeAbierta(), OTRO_CRITERIO] }),
      ITEM,
      'ejemplos',
    ],
    [
      '@RECU-7 con un segundo criterio al que solo le falta un nivel',
      enAbierta({
        rubrica: [criterioDeAbierta(), OTRO_CRITERIO],
        ejemplos: [...EJEMPLOS_DE_LA_ABIERTA, ejemploDeNivel('Estructura', 0)],
      }),
      ITEM,
      'ejemplos',
    ],
  ]);

  it.each([
    ['@RECU-7 una abierta con un criterio, referencia y un ejemplo por nivel', abierta()],
    [
      '@RECU-7 una abierta con dos criterios y los ejemplos de cada uno',
      abierta({
        rubrica: [criterioDeAbierta(), OTRO_CRITERIO],
        ejemplos: [...EJEMPLOS_DE_LA_ABIERTA, ...EJEMPLOS_DEL_OTRO_CRITERIO],
      }),
    ],
    ['@RECU-7 unos ejemplos en otro orden', abierta({ ejemplos: [...EJEMPLOS_DE_LA_ABIERTA].reverse() })],
    [
      '@RECU-7 unos ejemplos de más: de otro criterio, de otro nivel y repetidos',
      abierta({
        ejemplos: [
          ...EJEMPLOS_DE_LA_ABIERTA,
          ejemploDeNivel('Otro criterio', 0),
          ejemploDeNivel('Planteamiento', 3),
          ejemploDeNivel('Planteamiento', 1),
        ],
      }),
    ],
    // Basta cualquiera de los niveles del criterio, también el más bajo.
    [
      '@RECU-7 un nivel_que_basta que es el primer nivel',
      abierta({ rubrica: [criterioDeAbierta({ nivel_que_basta: 0 })] }),
    ],
    [
      '@RECU-7 un nivel_que_basta que es el nivel de en medio',
      abierta({ rubrica: [criterioDeAbierta({ nivel_que_basta: 1 })] }),
    ],
    [
      '@RECU-7 propiedades de una cerrada que valen undefined cuentan como ausentes',
      abierta({
        opciones: undefined,
        aceptadas: undefined,
        valor: undefined,
        unidades: undefined,
        tolerancia: undefined,
      }),
    ],
    ['@RECU-7 una propiedad de más se ignora', abierta({ comentario: 'x' })],
  ])('D16 %s vale', (_descripcion, respuesta) => {
    expect(falloDe(enRespuesta(respuesta))).toBeUndefined();
  });

  it('@RECU-7 una pieza suelta de tipo ítem abierta mal formada falla igual', () => {
    const mal = item({ respuesta: abierta({ referencia: '' }) });
    expect(falloDeLaPiezaSuelta('item', mal)).toStrictEqual({ pieza: ITEM, falta: 'referencia' });
  });

  it('@RECU-7 una pieza suelta de tipo ítem abierta bien formada cumple el formato', () => {
    expect(falloDeLaPiezaSuelta('item', item({ respuesta: abierta() }))).toBeUndefined();
  });
});
