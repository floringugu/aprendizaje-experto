import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ESQUEMA_DEL_RECONOCIMIENTO } from '../../../../src/infraestructura/tare/esquema-del-examen.ts';
import {
  argumentosRegistrados,
  bytesATexto,
  despuesDe,
  enCarpeta,
  leer,
  temporalesDelAdaptador,
  usarCarpetaDePrueba,
} from '../mate/claude-code-de-prueba.ts';
import {
  bloqueDeLaEntrada,
  BYTES_PDF,
  crearIa,
  ficheroCopiado,
  PDF,
  pegaDeExamenes,
  responder,
  WEB,
} from './ia-de-examenes-de-prueba.ts';

// `reconocerExamenes` de la IA del «Examen final» con Claude Code (TARE-2.3): lo que se lanza y cómo se filtra lo que
// entrega. Los ayudantes comunes están en `ia-de-examenes-de-prueba.ts`; `escribirExamen`, en
// `ia-de-examenes-en-pc.test.ts`.

usarCarpetaDePrueba();

/** Un examen de `documento` con las cifras de `PDF`: 20 cerradas, 2 abiertas y 90 minutos. */
const examenDe = (documento: string, resto: Record<string, unknown> = {}) => ({
  documento,
  preguntas_cerradas: 20,
  preguntas_abiertas: 2,
  minutos: 90,
  ...resto,
});

/** Lo que `reconocerExamenes` da para el examen de `examenDe(PDF.documento)`. */
const MODELO_DEL_PDF = { documento: PDF.documento, preguntasCerradas: 20, preguntasAbiertas: 2, minutos: 90 };

/** Entrega `examenes` y reconoce los exámenes de `PDF` y `WEB`. */
async function reconocerCon(examenes: unknown) {
  responder({ examenes });
  return crearIa(pegaDeExamenes()).reconocerExamenes([PDF, WEB]);
}

describe('reconocerExamenes: lo que se lanza', () => {
  it('@TARE-2.3 lanza el programa con solo `Read`, el modelo y el esfuerzo de por defecto y el esquema del reconocimiento', async () => {
    await reconocerCon([]);
    expect(argumentosRegistrados()).toEqual([
      '-p',
      '--tools',
      'Read',
      '--allowedTools',
      'Read',
      '--no-session-persistence',
      '--model',
      'opus',
      '--effort',
      'low',
      '--output-format',
      'json',
      '--json-schema',
      JSON.stringify(ESQUEMA_DEL_RECONOCIMIENTO),
    ]);
  });

  it('con modelo y esfuerzo pedidos los lanza en `--model` y `--effort`', async () => {
    responder({ examenes: [] });
    await crearIa(pegaDeExamenes(), { modelo: 'sonnet', esfuerzo: 'high' }).reconocerExamenes([PDF]);
    expect(['--model', '--effort'].map(despuesDe)).toEqual(['sonnet', 'high']);
  });

  it('la entrada es la petición, una línea en blanco y el bloque de `reconocer_examenes`, con el fichero de cada documento', async () => {
    await reconocerCon([]);
    expect(bloqueDeLaEntrada()).toStrictEqual({
      tarea: 'reconocer_examenes',
      documentos: [
        { documento: PDF.documento, fichero: 'documento-1.pdf' },
        { documento: WEB.documento, fichero: 'documento-2.txt' },
      ],
    });
  });

  it('escribe cada documento con su contenido, numerados desde 1, y borra la carpeta temporal', async () => {
    await reconocerCon([]);
    expect(leer('listado.txt')).toBe('documento-1.pdf\ndocumento-2.txt\n');
    expect(Array.from(ficheroCopiado('documento-1.pdf'))).toEqual(Array.from(BYTES_PDF));
    expect(bytesATexto(ficheroCopiado('documento-2.txt'))).toBe(WEB.texto);
    expect(existsSync(leer('cwd.txt').trim())).toBe(false);
  });

  it('sin documentos da una lista vacía sin lanzar el programa ni crear una carpeta temporal', async () => {
    const previos = temporalesDelAdaptador();
    responder({ examenes: [examenDe(PDF.documento)] });
    expect(await crearIa(pegaDeExamenes()).reconocerExamenes([])).toStrictEqual([]);
    expect(existsSync(enCarpeta('args.txt'))).toBe(false);
    expect(temporalesDelAdaptador()).toEqual(previos);
  });
});

describe('reconocerExamenes: lo que da', () => {
  it('@TARE-2.3 da los exámenes como `ModeloReconocido`, en el orden de la entrega y sin lo que sobra', async () => {
    const entrega = [
      examenDe(WEB.documento, { preguntas_cerradas: 0, preguntas_abiertas: 5, minutos: undefined, nota: 'sobra' }),
      examenDe(PDF.documento),
    ];
    expect(await reconocerCon(entrega)).toStrictEqual([
      { documento: WEB.documento, preguntasCerradas: 0, preguntasAbiertas: 5 },
      MODELO_DEL_PDF,
    ]);
  });

  it('un documento puede traer dos exámenes: se dan los dos', async () => {
    const segundo = examenDe(PDF.documento, { preguntas_cerradas: 10, minutos: 60 });
    expect(await reconocerCon([examenDe(PDF.documento), segundo])).toStrictEqual([
      MODELO_DEL_PDF,
      { documento: PDF.documento, preguntasCerradas: 10, preguntasAbiertas: 2, minutos: 60 },
    ]);
  });

  it.each([
    ['un documento que no se envió', examenDe('ajeno.pdf')],
    ['un documento que no es un texto', examenDe(PDF.documento, { documento: 7 })],
    ['sin documento', { preguntas_cerradas: 20, preguntas_abiertas: 2 }],
    ['unas cerradas negativas', examenDe(PDF.documento, { preguntas_cerradas: -1 })],
    ['unas abiertas negativas', examenDe(PDF.documento, { preguntas_abiertas: -1 })],
    ['unas cerradas que no son enteras', examenDe(PDF.documento, { preguntas_cerradas: 2.5 })],
    ['unas abiertas que no son enteras', examenDe(PDF.documento, { preguntas_abiertas: 0.5 })],
    ['unas cerradas de texto', examenDe(PDF.documento, { preguntas_cerradas: '20' })],
    ['unas abiertas de texto', examenDe(PDF.documento, { preguntas_abiertas: '2' })],
    ['unas cerradas que faltan', examenDe(PDF.documento, { preguntas_cerradas: undefined })],
    ['unas abiertas que faltan', examenDe(PDF.documento, { preguntas_abiertas: undefined })],
    ['0 minutos', examenDe(PDF.documento, { minutos: 0 })],
    ['unos minutos negativos', examenDe(PDF.documento, { minutos: -30 })],
    ['unos minutos de texto', examenDe(PDF.documento, { minutos: '90' })],
    ['unos minutos nulos', examenDe(PDF.documento, { minutos: null })],
    ['un valor que no es un objeto', 'parcial-2024.pdf'],
    ['un valor nulo', null],
    ['una lista', [PDF.documento]],
  ])('descarta el examen con %s, y se queda con el bueno que lo acompaña', async (_caso, descartado) => {
    expect(await reconocerCon([descartado, examenDe(PDF.documento)])).toStrictEqual([MODELO_DEL_PDF]);
  });

  it('acepta 0 preguntas cerradas y 0 abiertas, y unos minutos que no son enteros pero son positivos', async () => {
    const vacio = examenDe(WEB.documento, { preguntas_cerradas: 0, preguntas_abiertas: 0, minutos: 0.5 });
    expect(await reconocerCon([vacio])).toStrictEqual([
      { documento: WEB.documento, preguntasCerradas: 0, preguntasAbiertas: 0, minutos: 0.5 },
    ]);
  });

  it.each([
    ['una entrega sin `examenes`', { otra: [examenDe(PDF.documento)] }],
    ['unos `examenes` que no son una lista', { examenes: examenDe(PDF.documento) }],
  ])('con %s no reconoce ninguno', async (_caso, entrega) => {
    responder(entrega);
    expect(await crearIa(pegaDeExamenes()).reconocerExamenes([PDF])).toStrictEqual([]);
  });

  it('con una entrega que no es un objeto no reconoce ninguno', async () => {
    responder('no hay exámenes');
    expect(await crearIa(pegaDeExamenes()).reconocerExamenes([PDF])).toStrictEqual([]);
  });
});
