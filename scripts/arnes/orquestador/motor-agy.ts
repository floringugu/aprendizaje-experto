// Los efectos del motor agy en el orquestador (ticket arnes-motor-agy): leer su cuota con «agy usage
// --json», lanzar una sesión de agy en el carril y lanzar los revisores en sesiones de agy aparte, de
// solo lectura, guardando sus informes. Las decisiones puras están en agy.ts; cuándo usar agy lo decide
// marcha.ts.
import { spawnSync } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { git } from '../comun/git.ts';
import { RAMA_DE_ORIGEN } from '../comun/ramas.ts';
import {
  capturasDeAgy,
  conversacionDe,
  cuentaDeAgy,
  argumentosDelRevisor,
  desdeDondeRevisar,
  grupoDeAgy,
  informeDelRevisor,
  leerStreamDeAgy,
  leerUsoDeAgy,
  MARCA_DE_VUELTA,
  MODELOS_DE_AGY,
  peticionDelRevisor,
} from './agy.ts';
import type { GrupoDeAgy, RevisionDeAgy, UsoDeAgy } from './agy.ts';
import { selloDeFecha } from './estado.ts';
import { cabeza, cambiosDelPr, correrProceso, transcriptsDelCarril } from './procesos.ts';
import type { Lanzamiento } from './procesos.ts';
import { esRevisor, leerLaSesion, primeraLinea, revisoresSinRevisar } from './revision.ts';
import type { LlamadaARevisor, LoQueHizoLaSesion, Revisor } from './revision.ts';
import type { LecturaDelStream } from './stream.ts';

/** Cuánto puede durar como mucho la sesión de un revisor antes de matarla. */
const TOPE_DEL_REVISOR_MS = 30 * 60 * 1000;
/** Cada cuánto comprueba el orquestador si vuelve una cuenta de Claude mientras trabaja agy. */
const VIGILANCIA_DE_CLAUDE_MS = 10 * 60 * 1000;
/** Cuánto se espera a «agy usage --json»: si agy no contesta, es como si no estuviera. */
const TOPE_DEL_USO_MS = 30 * 1000;

/**
 * El entorno de un proceso de agy: el del orquestador sin las variables de Claude Code (CLAUDE_CODE_OAUTH_TOKEN
 * y el resto, que agy no usa y que no tienen por qué heredar sus herramientas). Se queda GH_TOKEN: es la
 * cuenta de GitHub de los hijos (CLAUDE.md, «Prohibido») y con ella hacen su push y su PR.
 */
export function entornoDeAgy(base: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(base).filter(([nombre]) => !nombre.startsWith('CLAUDE')));
}

/** La cuota de agy según «agy usage --json» (leerUsoDeAgy); undefined si agy no está o no responde. */
export function usoDeAgy(): UsoDeAgy | undefined {
  const resultado = spawnSync('agy', ['usage', '--json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    timeout: TOPE_DEL_USO_MS,
  });
  // Sin agy instalado, spawnSync no lanza: deja el motivo en `error` y el estado en null.
  if (resultado.error !== undefined || resultado.status !== 0) return undefined;
  return leerUsoDeAgy(resultado.stdout);
}

/**
 * Lanza «agy» con los argumentos del lanzamiento (argumentosDeAgy) en su carril y espera a que termine,
 * como lanzarClaude: guarda el stream con la hora delante, avisa del conversation_id en cuanto llega
 * (conversacionDe) y devuelve leerStreamDeAgy del stream guardado. Mientras corre, el proceso está en
 * `procesos`.
 */
async function lanzarAgy(
  lanzamiento: Lanzamiento,
  alVerConversacion: (conversacion: string) => void,
  procesos: Set<ChildProcess>,
): Promise<LecturaDelStream> {
  let vista = false;
  await correrProceso(
    { ...lanzamiento, programa: 'agy' },
    {
      procesos,
      alLeer: (linea) => {
        // El id sale en el «init», pero también va dentro de los pasos: solo el primero se avisa.
        const conversacion = vista ? undefined : conversacionDe(linea);
        if (conversacion === undefined) return;
        vista = true;
        alVerConversacion(conversacion);
      },
    },
  );
  return leerStreamDeAgy(leerSiExiste(lanzamiento.stream));
}

/**
 * Lanza una sesión de agy vigilando en paralelo si vuelve una cuenta de Claude (vigilarVueltaDeClaude):
 * en cuanto vuelve, crea MARCA_DE_VUELTA para que el adaptador avise a agy, y la borra al terminar.
 */
export async function lanzarAgyVigilando(
  lanzamiento: Omit<Lanzamiento, 'entorno' | 'programa'>,
  {
    alVerConversacion,
    procesos,
    vuelve,
  }: {
    readonly alVerConversacion: (conversacion: string) => void;
    readonly procesos: Set<ChildProcess>;
    readonly vuelve: () => Promise<boolean>;
  },
): Promise<LecturaDelStream> {
  const parar = vigilarVueltaDeClaude(lanzamiento.directorio, vuelve);
  try {
    return await lanzarAgy({ ...lanzamiento, entorno: entornoDeAgy(process.env) }, alVerConversacion, procesos);
  } finally {
    parar();
  }
}

/** El fichero con las revisiones que el orquestador lanzó para el ticket: <carpeta>/revisiones/<ticket>.jsonl. */
export function rutaDeLasRevisiones(carpeta: string, ticket: string): string {
  return path.join(carpeta, 'revisiones', `${ticket}.jsonl`);
}

/** Las revisiones guardadas del ticket, en orden; vacío si no hay fichero. Las líneas rotas se saltan. */
export function leerRevisiones(carpeta: string, ticket: string): RevisionDeAgy[] {
  return leerSiExiste(rutaDeLasRevisiones(carpeta, ticket))
    .split('\n')
    .flatMap((linea) => {
      const revision = leerRevision(linea);
      return revision === undefined ? [] : [revision];
    });
}

/** Una línea de revisiones/<ticket>.jsonl; undefined si no es JSON o le falta algún campo. */
function leerRevision(linea: string): RevisionDeAgy | undefined {
  try {
    const valor = JSON.parse(linea) as unknown;
    return esRevisionDeAgy(valor) ? valor : undefined;
  } catch {
    // Una línea rota (un fallo a mitad de escribir) no puede tirar la lectura de las demás.
    return undefined;
  }
}

/** Una revisión guardada: sin veredicto es que la sesión no devolvió informe, y JSON.stringify omite la clave. */
function esRevisionDeAgy(valor: unknown): valor is RevisionDeAgy {
  if (typeof valor !== 'object' || valor === null) return false;
  const { revisor, fecha, commit, veredicto, informe } = valor as Record<string, unknown>;
  const textos = [fecha, commit, informe].every((campo) => typeof campo === 'string');
  return esRevisor(revisor) && textos && (veredicto === undefined || typeof veredicto === 'string');
}

/** Lo que hace falta para lanzar un revisor. */
export interface EncargoDeRevision {
  readonly revisor: Revisor;
  readonly ticket: string;
  /** El carril, donde corre agy y de donde salen el diff y la definición del revisor. */
  readonly directorio: string;
  /** La carpeta del orquestador, donde se guardan el stream, el informe y la revisión. */
  readonly carpeta: string;
  readonly grupo: GrupoDeAgy;
}

/**
 * Lanza el revisor en una sesión de agy de solo lectura (argumentosDelRevisor) en el carril y guarda lo
 * que dice. El diff es «git diff <desde>..HEAD», con `desde` de desdeDondeRevisar (las revisiones
 * previas del ticket y si su commit está en la rama), o «git diff origin/main...HEAD» si es undefined.
 * La definición es .claude/agents/<revisor>.md del carril. El stream va a
 * <carpeta>/revisiones/<ticket>-<revisor>-<sello>.tsv y el informe entero, si lo hay
 * (informeDelRevisor), a <carpeta>/revisiones/<ticket>-<revisor>-<sello>.md. Añade la RevisionDeAgy (con
 * la fecha de cuando termina, el commit HEAD que revisó y la primera línea del informe como veredicto) a
 * rutaDeLasRevisiones y la devuelve. Mata la sesión a los TOPE_DEL_REVISOR_MS.
 */
async function revisarConAgy(encargo: EncargoDeRevision, procesos: Set<ChildProcess>): Promise<RevisionDeAgy> {
  const { revisor, ticket, directorio, carpeta, grupo } = encargo;
  // El commit se mide antes de lanzar: es el que revisa el diff aunque el carril cambie mientras tanto.
  const commit = cabeza(directorio);
  const previas = leerRevisiones(carpeta, ticket);
  const desde = desdeDondeRevisar(revisor, previas, (previo) => estaEnLaRama(directorio, previo));
  const peticion = peticionDelRevisor(revisor, {
    definicion: leerSiExiste(path.join(directorio, '.claude', 'agents', `${revisor}.md`)),
    diff: git(directorio, ['diff', desde === undefined ? 'origin/main...HEAD' : `${desde}..HEAD`]).salida,
    desde,
  });
  const base = path.join(carpeta, 'revisiones', `${ticket}-${revisor}-${selloDeFecha(new Date())}`);
  mkdirSync(path.dirname(base), { recursive: true });
  await correrProceso(
    {
      directorio,
      argumentos: argumentosDelRevisor(peticion, grupo),
      entorno: entornoDeAgy(process.env),
      stream: `${base}.tsv`,
      programa: 'agy',
    },
    { procesos, alLeer: () => undefined, topeMs: TOPE_DEL_REVISOR_MS },
  );
  const revision = guardarElInforme(base, { revisor, commit, informe: informeDelRevisor(leerSiExiste(`${base}.tsv`)) });
  mkdirSync(path.dirname(rutaDeLasRevisiones(carpeta, ticket)), { recursive: true });
  appendFileSync(rutaDeLasRevisiones(carpeta, ticket), `${JSON.stringify(revision)}\n`);
  return revision;
}

/** ¿El commit está en la historia de HEAD? Tras un rebase o un amend de otro carril, no. */
function estaEnLaRama(directorio: string, commit: string): boolean {
  return git(directorio, ['merge-base', '--is-ancestor', commit, 'HEAD']).codigo === 0;
}

/**
 * Guarda el informe entero en <base>.md y arma la revisión. Sin informe (la sesión murió, la mató el
 * tope o no devolvió nada), no hay .md ni veredicto, y el hijo recibe como «informe» el stream, donde se
 * ve qué pasó.
 */
function guardarElInforme(
  base: string,
  { revisor, commit, informe }: { revisor: Revisor; commit: string; informe: string | undefined },
): RevisionDeAgy {
  if (informe !== undefined) writeFileSync(`${base}.md`, informe);
  return {
    revisor,
    fecha: new Date().toISOString(),
    commit,
    veredicto: informe === undefined ? undefined : primeraLinea(informe),
    informe: informe === undefined ? `${base}.tsv` : `${base}.md`,
  };
}

/** Las revisiones guardadas como llamadas a revisor, para faltasDeLaRevision: con su fecha, su veredicto y su informe. */
export function llamadasDeLasRevisiones(revisiones: readonly RevisionDeAgy[]): LlamadaARevisor[] {
  return revisiones.map(({ revisor, fecha, veredicto, informe }) => ({
    revisor,
    fecha: new Date(fecha),
    veredicto,
    informe,
  }));
}

/** Las capturas de agent-browser de las sesiones de agy del ticket: capturasDeAgy de cada <carpeta>/streams/<ticket>-*.tsv. */
export function capturasDelTicket(carpeta: string, ticket: string): Date[] {
  const streams = path.join(carpeta, 'streams');
  if (!existsSync(streams)) return [];
  return readdirSync(streams)
    .filter((nombre) => esStreamDelTicket(nombre, ticket))
    .flatMap((nombre) => capturasDeAgy(readFileSync(path.join(streams, nombre), 'utf8')));
}

/**
 * ¿Es «<ticket>-<sello>.tsv»? No basta con el prefijo: «arnes-motor» sería también prefijo de los streams
 * de «arnes-motor-agy». El sello (selloDeFecha) siempre es de 8 cifras, «T» y 6 cifras.
 */
function esStreamDelTicket(nombre: string, ticket: string): boolean {
  return nombre.startsWith(`${ticket}-`) && /^\d{8}T\d{6}\.tsv$/.test(nombre.slice(ticket.length + 1));
}

/**
 * Lo que hicieron las sesiones del carril, sumando Claude (transcripts) y agy (revisiones guardadas y
 * capturas de sus streams): así un carril que pasa de un motor a otro conserva sus revisiones y capturas.
 */
export function sesionDelCarril(carpeta: string, ticket: string, directorio: string): LoQueHizoLaSesion {
  const deClaude = leerLaSesion(transcriptsDelCarril(directorio));
  return {
    llamadas: [...deClaude.llamadas, ...llamadasDeLasRevisiones(leerRevisiones(carpeta, ticket))],
    capturas: [...deClaude.capturas, ...capturasDelTicket(carpeta, ticket)],
  };
}

/**
 * Mientras corre una sesión de agy, comprueba cada `cadaMs` si vuelve una cuenta de Claude (`vuelve`).
 * Borra antes cualquier marca vieja; en cuanto `vuelve` dice sí, crea `MARCA_DE_VUELTA` en el carril para
 * que el adaptador avise a agy. Devuelve la función que para el reloj y borra la marca al terminar.
 */
export function vigilarVueltaDeClaude(
  directorio: string,
  vuelve: () => Promise<boolean>,
  cadaMs = VIGILANCIA_DE_CLAUDE_MS,
): () => void {
  const marca = path.join(directorio, MARCA_DE_VUELTA);
  rmSync(marca, { force: true });
  let parado = false;
  let reloj: NodeJS.Timeout | undefined;
  const programar = (): void => {
    if (parado) return;
    reloj = setTimeout(() => {
      void comprobar();
    }, cadaMs);
  };
  const comprobar = async (): Promise<void> => {
    try {
      if (await vuelve()) {
        if (parado) return;
        mkdirSync(path.dirname(marca), { recursive: true });
        writeFileSync(marca, '');
        return;
      }
    } catch {
      // Un fallo de la sonda no tira la sesión de agy; se vuelve a probar en el turno siguiente.
    }
    programar();
  };
  programar();
  return () => {
    parado = true;
    if (reloj !== undefined) clearTimeout(reloj);
    rmSync(marca, { force: true });
  };
}

export interface RevisionPendiente {
  readonly carpeta: string;
  readonly ticket: string;
  readonly directorio: string;
  readonly procesos: Set<ChildProcess>;
  readonly hayQueParar: () => boolean;
  readonly decir: (texto: string) => void;
  /** Solo para tests: por defecto consulta «agy usage --json» y lanza revisarConAgy. */
  readonly elegirGrupo?: () => GrupoDeAgy | undefined;
  readonly lanzar?: (encargo: EncargoDeRevision, procesos: Set<ChildProcess>) => Promise<RevisionDeAgy>;
}

/**
 * Lanza con agy los revisores que el PR del carril pide y no tienen llamada vigente (revisoresSinRevisar).
 * Si se agota la cuota de agy o la batería pide parar, deja de lanzar los que falten.
 */
export async function revisarPendientesDeAgy(datos: RevisionPendiente): Promise<RevisionDeAgy[]> {
  const { carpeta, ticket, directorio, procesos, hayQueParar, decir } = datos;
  const elegirGrupo = datos.elegirGrupo ?? (() => grupoDeAgy(usoDeAgy(), new Date()));
  const lanzar = datos.lanzar ?? revisarConAgy;
  const cambios = cambiosDelPr(directorio, { base: RAMA_DE_ORIGEN, cabeza: 'HEAD' });
  const pendientes = revisoresSinRevisar(cambios, sesionDelCarril(carpeta, ticket, directorio));
  const hechas: RevisionDeAgy[] = [];
  for (const revisor of pendientes) {
    if (hayQueParar()) break;
    const grupo = elegirGrupo();
    if (grupo === undefined) {
      decir(`${ticket}: sin cuota en agy para lanzar ${revisor}.`);
      break;
    }
    decir(`${ticket}: lanzo ${revisor} con agy (${MODELOS_DE_AGY[grupo].ligero}, ${cuentaDeAgy(grupo)}).`);
    hechas.push(await lanzar({ revisor, ticket, directorio, carpeta, grupo }, procesos));
  }
  return hechas;
}

function leerSiExiste(ruta: string): string {
  return existsSync(ruta) ? readFileSync(ruta, 'utf8') : '';
}
