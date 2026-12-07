import { describe, expect, it } from 'vitest';
import type { Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { CriterioCorregido } from '../../../../src/dominio/tare/correccion-abierta.ts';
import type { PreguntaCorregida } from '../../../../src/dominio/tare/examen-final.ts';
import { abiertaComprobada, cerradaComprobada, examenComprobado, modelo } from '../../dominio/tare/examen-auxiliar.ts';
import { entornoDePrueba, exportar as exportarFichero } from './csv-de-prueba.ts';

// examenes_finales.csv (INST-1.1, INST-1.4, INST-2.1): una fila por pregunta cerrada y otra por criterio de cada
// pregunta abierta corregida, de los exámenes entregados y corregidos del todo. `acierto_examen` y `aprobado` salen de
// `aciertoDelExamen` con el parámetro `acierto_examen_final`.

const CABECERA =
  'fecha,dominio,examen,pregunta,objetivo,tipo,enunciado,respuesta,criterio,nota_1,nota_2,nota_3,mediana,dudosa,acertada,acierto_examen,aprobado\n';
const ENTREGA = new Date('2026-05-04T11:30:00Z');
const ENTREGA_EN_CSV = '2026-05-04T11:30:00';

const parametros = (minimo: number) => ({ acierto_examen_final: { valor: minimo } });
const exportar = (entorno: Entorno): string => exportarFichero(entorno, 'examenes_finales.csv');

/** Una pregunta cerrada de O1 acertada, con la respuesta «b»; `cambios` la cambia. */
const cerrada = (id: string, cambios: Partial<PreguntaCorregida> = {}): PreguntaCorregida => ({
  id,
  objetivo: 'O1',
  tipo: 'cerrada',
  enunciado: `Enunciado de ${id}`,
  respuesta: 'b',
  resultado: 'acertada',
  ...cambios,
});

/** Una pregunta abierta de O2 fallada con la respuesta «Porque C.»; `cambios` la cambia. */
const abierta = (id: string, cambios: Partial<PreguntaCorregida> = {}): PreguntaCorregida =>
  cerrada(id, { objetivo: 'O2', tipo: 'abierta', respuesta: 'Porque C.', resultado: 'fallada', ...cambios });

/** Un criterio corregido con sus `notas` y su `mediana`; el resto de campos no se exporta. */
const criterio = (nombre: string, notas: readonly number[], mediana: number): CriterioCorregido => ({
  criterio: nombre,
  notas,
  mediana,
  justificacion: 'Porque sí.',
  descriptorDeLaMediana: 'da un argumento',
  descriptorDelNivelMasAlto: 'lo apoya en la teoría',
  dudosa: false,
});

/** Un entorno con el dominio «ficticio» y un examen entregado el 2026-05-04 a las 11:30 con esas preguntas. */
function entornoConExamen(preguntas: readonly PreguntaCorregida[], minimo = 0.85): Entorno {
  const entorno = entornoDePrueba(parametros(minimo));
  entorno.persona.estadoDe('ficticio').examen.registrar({ entregadoEn: ENTREGA, preguntas });
  return entorno;
}

/** Las filas de datos del CSV de `entorno`, sin la cabecera ni el salto de línea final. */
const filas = (entorno: Entorno): string[] => exportar(entorno).split('\n').slice(1, -1);

describe('examenes_finales.csv: la cabecera y los exámenes ausentes', () => {
  it('@INST-1.1 tiene la cabecera fija, con las tres columnas de notas', () => {
    expect(exportar(entornoDePrueba())).toBe(CABECERA);
  });

  it('@INST-2.1 sin ningún examen final solo lleva la cabecera, y no necesita el parámetro', () => {
    const entorno = entornoDePrueba();
    entorno.persona.estadoDe('ficticio');
    expect(exportar(entorno)).toBe(CABECERA);
  });

  it('@INST-2.1 un dominio con examen en curso pero ninguno entregado tampoco añade filas', () => {
    const entorno = entornoDePrueba();
    const examen = examenComprobado([modelo({ documento: 'final.pdf' })], { minutos: 60, propuesta_por_la_ia: false }, [
      cerradaComprobada('C1', 'O1'),
    ]);
    entorno.persona.estadoDe('ficticio').examen.empezar(examen, ENTREGA);
    expect(exportar(entorno)).toBe(CABECERA);
  });

  it('@INST-1.4 el examen por corregir no se exporta: aún no es un examen entregado, y no lee el parámetro', () => {
    const entorno = entornoDePrueba();
    const examen = examenComprobado([modelo({ documento: 'final.pdf' })], { minutos: 60, propuesta_por_la_ia: false }, [
      abiertaComprobada('A1', 'O2'),
    ]);
    const porCorregir = {
      examen,
      empezadoEn: ENTREGA,
      respuestas: new Map([['A1', 'Mi respuesta']]),
      entregadoEn: ENTREGA,
    };
    entorno.persona.estadoDe('ficticio').examen.restaurar(undefined, [], porCorregir);
    expect(exportar(entorno)).toBe(CABECERA);
  });

  it('@INST-1.4 con un examen entregado y otro por corregir, solo salen las filas del entregado', () => {
    const entorno = entornoConExamen([cerrada('P1')]);
    const { examen } = entorno.persona.estadoDe('ficticio');
    const enunciado = examenComprobado(
      [modelo({ documento: 'final.pdf' })],
      { minutos: 60, propuesta_por_la_ia: false },
      [abiertaComprobada('A1', 'O2')],
    );
    examen.restaurar(undefined, examen.entregados, {
      examen: enunciado,
      empezadoEn: ENTREGA,
      respuestas: new Map(),
      entregadoEn: new Date('2026-05-05T11:30:00Z'),
    });
    expect(filas(entorno)).toStrictEqual([
      `${ENTREGA_EN_CSV},ficticio,1,P1,O1,cerrada,Enunciado de P1,b,,,,,,false,true,1,true`,
    ]);
  });

  it('@INST-1.4 un dominio con examen sin la configuración del parámetro rechaza, nombrando el parámetro', () => {
    const entorno = entornoDePrueba();
    entorno.persona.estadoDe('ficticio').examen.registrar({ entregadoEn: ENTREGA, preguntas: [cerrada('P1')] });
    expect(() => exportar(entorno)).toThrow(/acierto_examen_final/);
  });
});

describe('examenes_finales.csv: las filas de un examen', () => {
  it('@INST-1.4 una cerrada ocupa una fila, y una abierta, una por criterio, con sus tres notas y la mediana', () => {
    const entorno = entornoConExamen([
      cerrada('P1', { enunciado: '¿Qué es A?' }),
      abierta('P2', {
        enunciado: 'Argumenta B.',
        criterios: [criterio('Argumento', [1, 1, 2], 1), criterio('Ejemplo', [1, 1, 0], 1)],
      }),
    ]);
    expect(exportar(entorno)).toBe(
      [
        CABECERA.trim(),
        `${ENTREGA_EN_CSV},ficticio,1,P1,O1,cerrada,¿Qué es A?,b,,,,,,false,true,0.5,false`,
        `${ENTREGA_EN_CSV},ficticio,1,P2,O2,abierta,Argumenta B.,Porque C.,Argumento,1,1,2,1,false,false,0.5,false`,
        `${ENTREGA_EN_CSV},ficticio,1,P2,O2,abierta,Argumenta B.,Porque C.,Ejemplo,1,1,0,1,false,false,0.5,false`,
        '',
      ].join('\n'),
    );
  });

  it('@INST-1.4 la mediana y las notas son las del criterio, no las de otro: cada fila lleva las suyas', () => {
    const entorno = entornoConExamen([
      abierta('P2', { criterios: [criterio('A', [3, 0, 2], 2), criterio('B', [5, 5, 5], 5)] }),
    ]);
    expect(filas(entorno).map((fila) => fila.split(',').slice(8, 13))).toStrictEqual([
      ['A', '3', '0', '2', '2'],
      ['B', '5', '5', '5', '5'],
    ]);
  });

  it.each([
    ['una sola pasada', [2], ',2,,,1,'],
    ['dos pasadas', [2, 1], ',2,1,,1,'],
    ['tres pasadas', [2, 1, 0], ',2,1,0,1,'],
    ['más de tres pasadas, solo las tres primeras', [2, 1, 0, 3], ',2,1,0,1,'],
  ])('@INST-1.4 con %s las notas que no hay quedan vacías', (_caso, notas, esperado) => {
    const entorno = entornoConExamen([abierta('P2', { criterios: [criterio('Argumento', notas, 1)] })]);
    // Tras el criterio vienen `nota_1` a `nota_3` y `mediana`, y luego `dudosa`.
    expect(filas(entorno)[0]).toContain(`,Porque C.,Argumento${esperado}false,`);
  });

  it('@INST-1.4 una abierta sin criterios (la IA no la corrigió) ocupa una fila, dudosa y sin criterio', () => {
    const entorno = entornoConExamen([cerrada('P1'), abierta('P2', { resultado: 'dudosa' })]);
    expect(filas(entorno)).toStrictEqual([
      `${ENTREGA_EN_CSV},ficticio,1,P1,O1,cerrada,Enunciado de P1,b,,,,,,false,true,1,true`,
      `${ENTREGA_EN_CSV},ficticio,1,P2,O2,abierta,Enunciado de P2,Porque C.,,,,,,true,false,1,true`,
    ]);
  });

  it('@INST-1.4 una abierta con la lista de criterios vacía también ocupa una fila, para no perder la pregunta', () => {
    const entorno = entornoConExamen([abierta('P2', { resultado: 'dudosa', criterios: [] }), cerrada('P1')]);
    expect(filas(entorno)[0]).toBe(
      `${ENTREGA_EN_CSV},ficticio,1,P2,O2,abierta,Enunciado de P2,Porque C.,,,,,,true,false,1,true`,
    );
  });

  it('@INST-1.4 una pregunta sin responder lleva la respuesta vacía y cuenta como fallada', () => {
    const entorno = entornoConExamen([cerrada('P1'), cerrada('P2', { respuesta: undefined, resultado: 'fallada' })]);
    expect(filas(entorno)[1]).toBe(
      `${ENTREGA_EN_CSV},ficticio,1,P2,O1,cerrada,Enunciado de P2,,,,,,,false,false,0.5,false`,
    );
  });

  it('@INST-1.4 `dudosa` y `acertada` son de la pregunta: una abierta dudosa de un criterio no es acertada', () => {
    const dudosa = { ...criterio('Argumento', [0, 2, 0], 0), dudosa: true };
    const entorno = entornoConExamen([abierta('P2', { resultado: 'dudosa', criterios: [dudosa] }), cerrada('P1')]);
    expect(filas(entorno)[0]).toContain(',Argumento,0,2,0,0,true,false,');
  });

  it('@INST-1.4 un acierto que no es exacto sale con todos sus decimales, y con otro mínimo, otro `aprobado`', () => {
    const preguntas = [cerrada('P1'), cerrada('P2', { resultado: 'fallada' }), cerrada('P3', { resultado: 'fallada' })];
    expect(filas(entornoConExamen(preguntas, 0.3))[0]?.endsWith(',0.3333333333333333,true')).toBe(true);
    expect(filas(entornoConExamen(preguntas, 0.34))[0]?.endsWith(',0.3333333333333333,false')).toBe(true);
  });

  it.each([
    [0.5, 'true'],
    [0.51, 'false'],
    [0.49, 'true'],
  ])('@INST-1.4 con un acierto mínimo de %s, un examen con la mitad acertada sale aprobado=%s', (minimo, aprobado) => {
    const entorno = entornoConExamen([cerrada('P1'), cerrada('P2', { resultado: 'fallada' })], minimo);
    expect(filas(entorno)[0]?.endsWith(`,0.5,${aprobado}`)).toBe(true);
  });

  it('@INST-1.4 las preguntas dudosas no cuentan en `acierto_examen`', () => {
    const entorno = entornoConExamen([cerrada('P1'), abierta('P2', { resultado: 'dudosa' })]);
    expect(filas(entorno).map((fila) => fila.split(',').slice(-2))).toStrictEqual([
      ['1', 'true'],
      ['1', 'true'],
    ]);
  });

  it('@INST-1.4 si ninguna pregunta cuenta, `acierto_examen` queda vacío y el examen no está aprobado', () => {
    const entorno = entornoConExamen([abierta('P1', { resultado: 'dudosa' }), abierta('P2', { resultado: 'dudosa' })]);
    expect(filas(entorno).map((fila) => fila.split(',').slice(-2))).toStrictEqual([
      ['', 'false'],
      ['', 'false'],
    ]);
  });

  it('@INST-1.4 un examen sin preguntas no añade filas', () => {
    expect(filas(entornoConExamen([]))).toStrictEqual([]);
  });

  it('@INST-1.6 el enunciado y la respuesta con comas, comillas o saltos de línea van entre comillas dobles', () => {
    const entorno = entornoConExamen([
      cerrada('P1', { enunciado: '¿Qué es "A", y por qué?', respuesta: 'Primera\nSegunda' }),
    ]);
    expect(filas(entorno)[0]).toBe(`${ENTREGA_EN_CSV},ficticio,1,P1,O1,cerrada,"¿Qué es ""A"", y por qué?","Primera`);
    expect(exportar(entorno).endsWith('Segunda",,,,,,false,true,1,true\n')).toBe(true);
  });
});

describe('examenes_finales.csv: varios exámenes y dominios', () => {
  it('@INST-1.4 `examen` es la posición del examen en el dominio, y cada uno lleva su acierto y su fecha', () => {
    const entorno = entornoDePrueba(parametros(0.5));
    const { examen } = entorno.persona.estadoDe('ficticio');
    examen.registrar({
      entregadoEn: new Date('2026-05-04T11:30:00Z'),
      preguntas: [cerrada('P1', { resultado: 'fallada' })],
    });
    examen.registrar({ entregadoEn: new Date('2026-06-04T09:15:30Z'), preguntas: [cerrada('P1')] });
    expect(filas(entorno)).toStrictEqual([
      '2026-05-04T11:30:00,ficticio,1,P1,O1,cerrada,Enunciado de P1,b,,,,,,false,false,0,false',
      '2026-06-04T09:15:30,ficticio,2,P1,O1,cerrada,Enunciado de P1,b,,,,,,false,true,1,true',
    ]);
  });

  it('@INST-1.4 cada dominio cuenta sus exámenes desde 1, y las filas salen juntas en orden cronológico', () => {
    const entorno = entornoDePrueba(parametros(0.5));
    entorno.persona
      .estadoDe('ficticio')
      .examen.registrar({ entregadoEn: new Date('2026-05-04T11:30:00Z'), preguntas: [cerrada('P1')] });
    entorno.persona
      .estadoDe('otro')
      .examen.registrar({ entregadoEn: new Date('2026-05-03T10:00:00Z'), preguntas: [cerrada('Q1')] });
    entorno.persona
      .estadoDe('ficticio')
      .examen.registrar({ entregadoEn: new Date('2026-05-05T08:00:00.250Z'), preguntas: [cerrada('P9')] });
    expect(filas(entorno).map((fila) => fila.split(',').slice(0, 4))).toStrictEqual([
      ['2026-05-03T10:00:00', 'otro', '1', 'Q1'],
      ['2026-05-04T11:30:00', 'ficticio', '1', 'P1'],
      ['2026-05-05T08:00:00.250', 'ficticio', '2', 'P9'],
    ]);
  });
});
