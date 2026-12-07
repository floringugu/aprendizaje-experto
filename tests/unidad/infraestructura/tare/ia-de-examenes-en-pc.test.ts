import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LimiteDeUsoDeLaIa } from '../../../../src/aplicacion/mate/limite-de-uso.ts';
import { ESQUEMA_DEL_EXAMEN } from '../../../../src/infraestructura/tare/esquema-del-examen.ts';
import { crearIaDeExamenesEnPc } from '../../../../src/infraestructura/tare/ia-de-examenes-en-pc.ts';
import {
  argumentosRegistrados,
  bytesATexto,
  crearPega,
  enCarpeta,
  leer,
  noExiste,
  PETICION_DE_PRUEBA,
  SECRETO,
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
  PETICION_CON_MODELOS,
  PETICION_SIN_MODELOS,
  responder,
  WEB,
} from './ia-de-examenes-de-prueba.ts';

// La IA del «Examen final» con Claude Code (TARE-2): se prueba con programas de pega, scripts de `sh` reales que imitan a
// `claude`, sin dobles de `child_process`. Contra la CLI real no hay prueba: se contrasta a mano al cerrar el área.
// Lo que cada tarea entrega se prueba en `ia-de-examenes-en-pc-reconocer.test.ts`; los esquemas, en
// `esquema-del-examen.test.ts`.

usarCarpetaDePrueba();
afterEach(() => {
  vi.unstubAllEnvs();
});

const SOLO_LEER = 'Read';
const LEER_Y_BUSCAR = 'Read,WebSearch,WebFetch';
const EXAMEN_DE_LA_IA = { modelos: [], duracion: { minutos: 60, propuesta_por_la_ia: true }, preguntas: [] };

/** Los argumentos con que se lanza el programa, con `herramientas` y el esquema de la tarea. */
const argumentosEsperados = (herramientas: string, esquema: object, modeloYEsfuerzo = ['opus', 'low']) => [
  '-p',
  '--tools',
  herramientas,
  '--allowedTools',
  herramientas,
  '--no-session-persistence',
  '--model',
  modeloYEsfuerzo[0],
  '--effort',
  modeloYEsfuerzo[1],
  '--output-format',
  'json',
  '--json-schema',
  JSON.stringify(esquema),
];

describe('escribirExamen: lo que se lanza', () => {
  it('@TARE-2.3 con modelos en el material lanza el programa con `Read` y el esquema del examen', async () => {
    responder({ examen: EXAMEN_DE_LA_IA });
    await crearIa(pegaDeExamenes()).escribirExamen(PETICION_CON_MODELOS);
    expect(argumentosRegistrados()).toEqual(argumentosEsperados(SOLO_LEER, ESQUEMA_DEL_EXAMEN));
  });

  it('@TARE-2.4 sin modelos, solo si puede buscar en internet añade `WebSearch` y `WebFetch` a las dos listas', async () => {
    responder({ examen: EXAMEN_DE_LA_IA });
    await crearIa(pegaDeExamenes()).escribirExamen(PETICION_SIN_MODELOS);
    expect(argumentosRegistrados()).toEqual(argumentosEsperados(LEER_Y_BUSCAR, ESQUEMA_DEL_EXAMEN));
  });

  it('sin ejecutable busca `claude` en el PATH, y con modelo y esfuerzo pedidos los lanza en `--model` y `--effort`', async () => {
    const bin = enCarpeta('bin');
    mkdirSync(bin);
    copyFileSync(pegaDeExamenes(), path.join(bin, 'claude'));
    chmodSync(path.join(bin, 'claude'), 0o755);
    vi.stubEnv('PATH', `${bin}${path.delimiter}${process.env['PATH'] ?? ''}`);
    responder({ examen: EXAMEN_DE_LA_IA });
    writeFileSync(enCarpeta('peticion.md'), PETICION_DE_PRUEBA);
    const ia = crearIaDeExamenesEnPc({
      rutaPeticion: enCarpeta('peticion.md'),
      modelo: 'sonnet',
      esfuerzo: 'high',
    });
    await ia.escribirExamen(PETICION_CON_MODELOS);
    expect(argumentosRegistrados()).toEqual(argumentosEsperados(SOLO_LEER, ESQUEMA_DEL_EXAMEN, ['sonnet', 'high']));
  });

  it('la entrada es la petición, una línea en blanco y el bloque de `escribir_examen`, con el fichero de cada modelo', async () => {
    responder({ examen: EXAMEN_DE_LA_IA });
    await crearIa(pegaDeExamenes()).escribirExamen(PETICION_CON_MODELOS);
    // `toStrictEqual`: el modelo sin minutos no trae la clave `minutos`.
    expect(bloqueDeLaEntrada()).toStrictEqual({
      tarea: 'escribir_examen',
      objetivos: PETICION_CON_MODELOS.objetivos,
      modelos: [
        {
          documento: PDF.documento,
          fichero: 'documento-1.pdf',
          preguntas_cerradas: 3,
          preguntas_abiertas: 1,
          minutos: 90,
        },
        { documento: WEB.documento, fichero: 'documento-2.txt', preguntas_cerradas: 5, preguntas_abiertas: 0 },
      ],
      puede_buscar_en_internet: false,
      enunciados_vistos: PETICION_CON_MODELOS.enunciadosVistos,
    });
  });

  it('sin modelos el bloque lleva `puede_buscar_en_internet` verdadero y la carpeta de trabajo está vacía', async () => {
    responder({ examen: EXAMEN_DE_LA_IA });
    await crearIa(pegaDeExamenes()).escribirExamen(PETICION_SIN_MODELOS);
    expect(bloqueDeLaEntrada()).toStrictEqual({
      tarea: 'escribir_examen',
      objetivos: [{ id: 'O1', instruccion: 'Sumar fracciones' }],
      modelos: [],
      puede_buscar_en_internet: true,
      enunciados_vistos: [],
    });
    expect(leer('listado.txt')).toBe('');
  });

  it('escribe cada documento con su contenido, `.pdf` o `.txt`, numerados desde 1, en una carpeta temporal que borra', async () => {
    responder({ examen: EXAMEN_DE_LA_IA });
    await crearIa(pegaDeExamenes()).escribirExamen(PETICION_CON_MODELOS);
    expect(leer('listado.txt')).toBe('documento-1.pdf\ndocumento-2.txt\n');
    expect(Array.from(ficheroCopiado('documento-1.pdf'))).toEqual(Array.from(BYTES_PDF));
    expect(bytesATexto(ficheroCopiado('documento-2.txt'))).toBe(WEB.texto);
    const cwd = leer('cwd.txt').trim();
    expect(path.dirname(cwd)).toBe(tmpdir());
    expect(path.basename(cwd).startsWith('claude-code-examen-')).toBe(true);
    expect(existsSync(cwd)).toBe(false);
  });
});

describe('escribirExamen: lo que entrega', () => {
  it('da el `examen` de la entrega tal cual, sin validarlo', async () => {
    const raro = { modelos: 'no es una lista', preguntas: [1, 2], sobra: true };
    responder({ examen: raro, otra: 1 });
    expect(await crearIa(pegaDeExamenes()).escribirExamen(PETICION_CON_MODELOS)).toStrictEqual(raro);
  });

  it('@TARE-2.5 da `null` cuando la IA no encontró modelos', async () => {
    responder({ examen: null });
    expect(await crearIa(pegaDeExamenes()).escribirExamen(PETICION_SIN_MODELOS)).toBeNull();
  });

  it.each([
    ['una entrega sin `examen`', { otra: 1 }],
    ['una entrega que no es un objeto', ['examen']],
    ['una entrega de texto', 'examen'],
  ])('con %s da `undefined`: la aplicación lo comprobará y lo rechazará', async (_caso, entrega) => {
    responder(entrega);
    expect(await crearIa(pegaDeExamenes()).escribirExamen(PETICION_CON_MODELOS)).toBeUndefined();
  });
});

describe('la petición y los rechazos', () => {
  it('lee la petición en cada llamada, y deja una línea en blanco aunque no acabe en salto de línea', async () => {
    responder({ examen: null });
    const ia = crearIa(pegaDeExamenes());
    writeFileSync(enCarpeta('peticion.md'), 'Sin salto final');
    await ia.escribirExamen(PETICION_SIN_MODELOS);
    expect(leer('stdin.txt').startsWith('Sin salto final\n\n{')).toBe(true);
  });

  it('con la petición real de config/ la entrada empieza por su contenido, entero', async () => {
    const real = path.resolve(import.meta.dirname, '../../../../config/peticion-ia.md');
    responder({ examen: null });
    await crearIaDeExamenesEnPc({ rutaPeticion: real, ejecutable: pegaDeExamenes() }).escribirExamen(
      PETICION_SIN_MODELOS,
    );
    expect(leer('stdin.txt').startsWith(readFileSync(real, 'utf8'))).toBe(true);
    expect(leer('stdin.txt')).toContain('# Examen final');
  });

  it('rechaza, y no deja carpeta temporal, si no se puede leer el texto de la petición', async () => {
    const previos = temporalesDelAdaptador();
    const ia = crearIaDeExamenesEnPc({ rutaPeticion: noExiste(), ejecutable: pegaDeExamenes() });
    await expect(ia.escribirExamen(PETICION_CON_MODELOS)).rejects.toThrow();
    await expect(ia.reconocerExamenes([PDF])).rejects.toThrow();
    expect(temporalesDelAdaptador()).toEqual(previos);
  });

  const casosDeRechazo: [string, string[], RegExp][] = [
    ['sale con un código distinto de 0', [`echo ${SECRETO}`, 'exit 3'], /código 3/],
    ['dice is_error', [`echo '{"is_error":true,"result":"${SECRETO}"}'`], /error/],
    ['no trae structured_output', [`echo '{"is_error":false}'`], /structured_output/],
  ];

  it.each(casosDeRechazo)(
    'rechaza con el error del adaptador, y borra la carpeta, si %s',
    async (_caso, cuerpo, patron) => {
      const previos = temporalesDelAdaptador();
      const ia = crearIa(crearPega(cuerpo));
      for (const pedir of [() => ia.escribirExamen(PETICION_CON_MODELOS), () => ia.reconocerExamenes([PDF, WEB])]) {
        const error: unknown = await pedir().catch((causa: unknown) => causa);
        expect(error).toBeInstanceOf(Error);
        expect((error as Error).message).toMatch(patron);
        expect((error as Error).message).not.toContain(SECRETO);
        expect(existsSync(leer('cwd.txt').trim())).toBe(false);
        expect(temporalesDelAdaptador()).toEqual(previos);
      }
    },
  );

  it('rechaza con `LimiteDeUsoDeLaIa` si la cuenta llegó a su límite', async () => {
    const salida = JSON.stringify({ is_error: true, result: "You've hit your 5-hour limit · resets 10pm" });
    const ia = crearIa(crearPega([`echo '${salida.replaceAll("'", `'\\''`)}'`, 'exit 1']));
    await expect(ia.escribirExamen(PETICION_CON_MODELOS)).rejects.toBeInstanceOf(LimiteDeUsoDeLaIa);
  });

  it('rechaza, y no deja carpeta temporal, si el programa no existe', async () => {
    const previos = temporalesDelAdaptador();
    const ia = crearIa(noExiste());
    await expect(ia.escribirExamen(PETICION_CON_MODELOS)).rejects.toThrow(/lanzar Claude Code/);
    expect(temporalesDelAdaptador()).toEqual(previos);
  });

  it('al pasar el plazo corta al programa, rechaza y borra la carpeta temporal', async () => {
    const previos = temporalesDelAdaptador();
    const ia = crearIa(crearPega(['sleep 30']), { plazoRedaccionMs: 300 });
    await expect(ia.escribirExamen(PETICION_CON_MODELOS)).rejects.toThrow(/plazo/);
    expect(existsSync(leer('cwd.txt').trim())).toBe(false);
    expect(temporalesDelAdaptador()).toEqual(previos);
  });

  it('`corregirRespuesta` rechaza siempre, sin lanzar el programa: la corrección es de otro ticket', async () => {
    const ia = crearIa(pegaDeExamenes());
    const peticion = { pregunta: 'A1', rubrica: [], respuestaDeReferencia: 'r', ejemplosPorNivel: [], respuesta: 'x' };
    await expect(ia.corregirRespuesta(peticion)).rejects.toThrow(/tare-examen-correccion/);
    expect(existsSync(enCarpeta('args.txt'))).toBe(false);
  });
});
