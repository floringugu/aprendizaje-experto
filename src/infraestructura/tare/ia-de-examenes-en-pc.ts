import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type {
  IaDeExamenes,
  LecturaDelDocumento,
  ModeloReconocido,
  PeticionDeCorreccion,
  PeticionDeExamen,
} from '../../aplicacion/comun/puertos.ts';
import { MS_PLAZO_REDACCION_CLAUDE_CODE } from '../../dominio/comun/unidades.ts';
import {
  EJECUTABLE_POR_DEFECTO,
  entregaDeClaudeCode,
  opcionesDeLaCli,
  type OpcionesClaudeCode,
} from '../mate/claude-code-en-pc.ts';
import { ESQUEMA_DE_LA_CORRECCION, ESQUEMA_DEL_EXAMEN, ESQUEMA_DEL_RECONOCIMIENTO } from './esquema-del-examen.ts';

// La IA del «Examen final» con Claude Code instalado en el PC (TARE-2, TARE-4): reconoce los exámenes del material,
// escribe el examen y corrige sus preguntas abiertas. Lanza el programa como la redacción del material (`entregaDeClaudeCode`), con las mismas
// opciones, y con la petición de `config/peticion-ia.md` entera, cuyas partes «Examen final» (F1-F9) y «Corregir una
// pregunta abierta» (R1-R4) son las que valen.

/**
 * Cada llamada crea una carpeta temporal, escribe ahí los documentos que recibe (`documento-<n>.pdf` con su `pdf` o
 * `documento-<n>.txt` con su `texto`, `n` desde 1 en su orden), lanza `<ejecutable> -p --tools <herramientas>
 * --allowedTools <herramientas> --no-session-persistence <--model y --effort> --output-format json --json-schema
 * <esquema>` con esa carpeta como directorio de trabajo y le pasa por la entrada el texto de `rutaPeticion`, una
 * línea en blanco y un bloque JSON con lo que pide. Borra la carpeta en todos los casos. Si `entregaDeClaudeCode`
 * rechaza, rechaza con el mismo error.
 * - **`reconocerExamenes(documentos)`**: sin documentos da `[]` sin lanzar nada. Herramientas: `Read`. Bloque:
 *   `{ "tarea": "reconocer_examenes", "documentos": [ { "documento", "fichero" }, … ] }`. Esquema
 *   `ESQUEMA_DEL_RECONOCIMIENTO`. Da los `examenes` de la entrega cuyo `documento` es uno de los recibidos y con
 *   `preguntas_cerradas` y `preguntas_abiertas` enteros ≥ 0 y `minutos`, si está, positivo, como
 *   `ModeloReconocido`, en su orden; los demás los descarta.
 * - **`escribirExamen(peticion)`**: escribe los `documentosDeLosModelos`. Herramientas: `Read` y, solo si
 *   `puedeBuscarEnInternet`, también `WebSearch` y `WebFetch` (separadas por comas). Bloque: `{ "tarea":
 *   "escribir_examen", "objetivos", "modelos": [ { "documento", "fichero", "preguntas_cerradas",
 *   "preguntas_abiertas", "minutos"? }, … ], "puede_buscar_en_internet", "enunciados_vistos" }`. Esquema
 *   `ESQUEMA_DEL_EXAMEN`. Da el `examen` de la entrega tal cual (`null` si la IA no encontró modelos, F9), sin
 *   validarlo: lo comprueba la aplicación.
 * - **`corregirRespuesta(peticion)`**: una pasada, una llamada (la aplicación pide las demás por separado, R1). Sin
 *   documentos. Herramientas: `Read`. Bloque: `{ "tarea": "corregir_respuesta", "pregunta", "rubrica",
 *   "respuesta_de_referencia", "ejemplos_por_nivel", "respuesta" }`, con los valores de `peticion`. Esquema
 *   `ESQUEMA_DE_LA_CORRECCION`. Da la entrega tal cual (`{ "criterios": [ { "criterio", "nivel", "justificacion" },
 *   … ] }`), sin validarla: la lee la aplicación (`leerPasada`).
 */
export function crearIaDeExamenesEnPc(opciones: OpcionesClaudeCode): IaDeExamenes {
  const contexto: Contexto = {
    ejecutable: opciones.ejecutable ?? EJECUTABLE_POR_DEFECTO,
    plazoMs: opciones.plazoRedaccionMs ?? MS_PLAZO_REDACCION_CLAUDE_CODE,
    rutaPeticion: opciones.rutaPeticion,
    opcionesDeLaCli: opcionesDeLaCli(opciones),
  };
  return {
    async reconocerExamenes(documentos) {
      // Sin documentos no hay nada que reconocer: no se gasta una llamada a la IA.
      if (documentos.length === 0) return [];
      const ficheros = ficherosDe(documentos);
      const bloque = { tarea: 'reconocer_examenes', documentos: ficheros.map(sinContenido) };
      const entrega = await consultar(
        contexto,
        { herramientas: SOLO_LEER, esquema: ESQUEMA_DEL_RECONOCIMIENTO, bloque },
        ficheros,
      );
      return modelosReconocidos(entrega, documentos);
    },
    async escribirExamen(peticion) {
      const ficheros = ficherosDe(peticion.documentosDeLosModelos);
      const herramientas = peticion.puedeBuscarEnInternet ? LEER_Y_BUSCAR : SOLO_LEER;
      const bloque = bloqueDeEscribir(peticion, ficheros);
      const entrega = await consultar(contexto, { herramientas, esquema: ESQUEMA_DEL_EXAMEN, bloque }, ficheros);
      // Tal cual: `null` es «no encontré modelos» (F9), y lo demás lo comprueba la aplicación.
      return esObjeto(entrega) ? entrega['examen'] : undefined;
    },
    async corregirRespuesta(peticion) {
      // No hay documentos que escribir: todo lo que la IA necesita va en el bloque. La entrega va tal cual, sin
      // validar: la aplicación la lee con `leerPasada` y una pasada que no se lee no cuenta.
      const tarea = { herramientas: SOLO_LEER, esquema: ESQUEMA_DE_LA_CORRECCION, bloque: bloqueDeCorregir(peticion) };
      return consultar(contexto, tarea, []);
    },
  };
}

const SOLO_LEER = 'Read';
const LEER_Y_BUSCAR = 'Read,WebSearch,WebFetch';
const PREFIJO_DE_LA_CARPETA = 'claude-code-examen-';

type DocumentoLeido = LecturaDelDocumento & { readonly documento: string };

/** Lo que no cambia entre llamadas: el programa, su plazo, la petición y las opciones de la CLI. */
interface Contexto {
  readonly ejecutable: string;
  readonly plazoMs: number;
  readonly rutaPeticion: string;
  /** `--model` y `--effort`; van delante de `--output-format`. */
  readonly opcionesDeLaCli: readonly string[];
}

/** Lo que cambia entre las tareas: qué herramientas se abren, qué forma tiene la entrega y qué se pide. */
interface Tarea {
  readonly herramientas: string;
  readonly esquema: object;
  readonly bloque: object;
}

/** Un documento tal como queda en la carpeta temporal: su nombre en el material, su fichero y lo que contiene. */
interface FicheroDelDocumento {
  readonly documento: string;
  readonly fichero: string;
  readonly contenido: Uint8Array | string;
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

// ---------------------------------------------------------------------------------------------------------
// La carpeta temporal y la orden
// ---------------------------------------------------------------------------------------------------------

/** `documento-<n>.pdf` o `documento-<n>.txt`, con `n` desde 1 en el orden recibido. */
function ficherosDe(documentos: readonly DocumentoLeido[]): readonly FicheroDelDocumento[] {
  return documentos.map((lectura, indice) => ({
    documento: lectura.documento,
    fichero: `documento-${String(indice + 1)}.${lectura.pdf === undefined ? 'txt' : 'pdf'}`,
    contenido: lectura.pdf ?? lectura.texto,
  }));
}

const sinContenido = ({ documento, fichero }: FicheroDelDocumento) => ({ documento, fichero });

/**
 * Escribe los documentos en una carpeta temporal nueva, lanza Claude Code ahí y devuelve su entrega. La carpeta se
 * borra pase lo que pase, también si la IA rechaza: los documentos de la persona no se quedan en el disco.
 */
async function consultar(contexto: Contexto, tarea: Tarea, ficheros: readonly FicheroDelDocumento[]): Promise<unknown> {
  const temporal = await mkdtemp(path.join(tmpdir(), PREFIJO_DE_LA_CARPETA));
  try {
    await Promise.all(ficheros.map(({ fichero, contenido }) => writeFile(path.join(temporal, fichero), contenido)));
    const textoDeLaPeticion = await readFile(contexto.rutaPeticion, 'utf8');
    return await entregaDeClaudeCode({
      ejecutable: contexto.ejecutable,
      argumentos: argumentosDe(contexto, tarea),
      plazoMs: contexto.plazoMs,
      cwd: temporal,
      entrada: componerEntrada(textoDeLaPeticion, tarea.bloque),
    });
  } finally {
    await rm(temporal, { recursive: true, force: true });
  }
}

/** Las herramientas se piden dos veces: `--tools` las ofrece y `--allowedTools` las deja usar sin preguntar. */
function argumentosDe({ opcionesDeLaCli: modeloYEsfuerzo }: Contexto, tarea: Tarea): readonly string[] {
  return [
    '-p',
    '--tools',
    tarea.herramientas,
    '--allowedTools',
    tarea.herramientas,
    '--no-session-persistence',
    ...modeloYEsfuerzo,
    '--output-format',
    'json',
    '--json-schema',
    JSON.stringify(tarea.esquema),
  ];
}

/** El texto de la petición, una línea en blanco y el bloque JSON con lo que cambia en cada petición. */
function componerEntrada(textoDeLaPeticion: string, bloque: object): string {
  const cierre = textoDeLaPeticion.endsWith('\n') ? '\n' : '\n\n';
  return `${textoDeLaPeticion}${cierre}${JSON.stringify(bloque)}`;
}

// ---------------------------------------------------------------------------------------------------------
// Escribir el examen
// ---------------------------------------------------------------------------------------------------------

/** El bloque de `escribir_examen`: cada modelo con el fichero donde está su documento (el de su nombre). */
function bloqueDeEscribir(peticion: PeticionDeExamen, ficheros: readonly FicheroDelDocumento[]): object {
  return {
    tarea: 'escribir_examen',
    objetivos: peticion.objetivos,
    modelos: peticion.modelos.map((modelo) => ({
      documento: modelo.documento,
      fichero: ficheros.find(({ documento }) => documento === modelo.documento)?.fichero,
      preguntas_cerradas: modelo.preguntasCerradas,
      preguntas_abiertas: modelo.preguntasAbiertas,
      // `undefined` no sale en el JSON: sin minutos, el modelo no trae el campo.
      minutos: modelo.minutos,
    })),
    puede_buscar_en_internet: peticion.puedeBuscarEnInternet,
    enunciados_vistos: peticion.enunciadosVistos,
  };
}

// ---------------------------------------------------------------------------------------------------------
// Corregir una respuesta
// ---------------------------------------------------------------------------------------------------------

/** El bloque de `corregir_respuesta`: lo que pide la aplicación, con los nombres del formato de la IA. */
function bloqueDeCorregir(peticion: PeticionDeCorreccion): object {
  return {
    tarea: 'corregir_respuesta',
    pregunta: peticion.pregunta,
    rubrica: peticion.rubrica,
    respuesta_de_referencia: peticion.respuestaDeReferencia,
    ejemplos_por_nivel: peticion.ejemplosPorNivel,
    respuesta: peticion.respuesta,
  };
}

// ---------------------------------------------------------------------------------------------------------
// Reconocer los exámenes
// ---------------------------------------------------------------------------------------------------------

const esEnteroNoNegativo = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isInteger(valor) && valor >= 0;
const esPositivo = (valor: unknown): valor is number => typeof valor === 'number' && valor > 0;

/**
 * Los `examenes` de la entrega que valen como modelo: de un documento que se envió y con cifras válidas. Una entrega
 * sin lista de `examenes` no reconoce ninguno. Los demás se descartan; no se rechaza por ellos.
 */
function modelosReconocidos(entrega: unknown, documentos: readonly DocumentoLeido[]): readonly ModeloReconocido[] {
  const examenes = esObjeto(entrega) ? entrega['examenes'] : undefined;
  if (!Array.isArray(examenes)) return [];
  const enviados = new Set(documentos.map(({ documento }) => documento));
  return examenes.flatMap((examen: unknown) => {
    const modelo = comoModeloReconocido(examen, enviados);
    return modelo === undefined ? [] : [modelo];
  });
}

function comoModeloReconocido(examen: unknown, enviados: ReadonlySet<string>): ModeloReconocido | undefined {
  if (!esObjeto(examen)) return undefined;
  const { documento, preguntas_cerradas: cerradas, preguntas_abiertas: abiertas, minutos } = examen;
  if (typeof documento !== 'string' || !enviados.has(documento)) return undefined;
  if (!esEnteroNoNegativo(cerradas) || !esEnteroNoNegativo(abiertas)) return undefined;
  const cifras = { documento, preguntasCerradas: cerradas, preguntasAbiertas: abiertas };
  // `minutos` es opcional (el documento puede no decir cuánto dura), pero si viene tiene que ser positivo.
  if (minutos === undefined) return cifras;
  return esPositivo(minutos) ? { ...cifras, minutos } : undefined;
}
