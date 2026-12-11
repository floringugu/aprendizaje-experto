// Los efectos del orquestador: lanzar «claude -p», la sonda de las cuentas, preguntar a GitHub por un
// PR, activar o quitar su fusión automática, leer lo que cambia el PR y los transcripts del carril,
// medir «make juguete», leer la batería, los tokens de los hijos y la llegada de los tickets a main. Las decisiones están en los módulos puros de esta carpeta.
import { spawn, spawnSync } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { appendFileSync, existsSync, openSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as esperar } from 'node:timers/promises';
import { git } from '../comun/git.ts';
import { RAMA_DE_ORIGEN } from '../comun/ramas.ts';
import { cuentasDeLosHijos, entornoDelHijo } from './cuentas.ts';
import { CAMPOS_DEL_PR, hayQueEsperarAlPr, leerPr } from './reglas-de-parada.ts';
import type { PrDelCarril } from './reglas-de-parada.ts';
import { leerCommits } from './revision.ts';
import type { CambiosDelPr } from './revision.ts';
import { llegadasDeLosTickets } from './seleccion.ts';
import type { Bateria } from './seleccion.ts';
import { eventoDeLaLinea, leerStream, sesionDe } from './stream.ts';
import type { LecturaDelStream } from './stream.ts';

const SEGUNDO = 1000;
const MINUTO = 60 * SEGUNDO;
/** Cada cuánto se pregunta a GitHub por el PR, y cuánto se espera como mucho a su CI y a su fusión. */
const PAUSA_DEL_PR = 30 * SEGUNDO;
const ESPERA_DEL_PR = 30 * MINUTO;

/** La cuenta de GitHub de los hijos: nunca la del dueño (CLAUDE.md, «Prohibido»). */
export const CUENTA_DE_GITHUB = 'floringugu757-lgtm';

export function carpetaDeTokens(): string {
  return path.join(homedir(), '.config', 'claude-hijos');
}

/** Las cuentas de los hijos con su token, en orden. */
export function tokensDeLosHijos(carpeta: string): Map<string, string> {
  if (!existsSync(carpeta)) return new Map();
  const cuentas = cuentasDeLosHijos(readdirSync(carpeta));
  return new Map(cuentas.map((cuenta) => [cuenta, readFileSync(path.join(carpeta, cuenta), 'utf8').trim()]));
}

/** El token de GitHub de los hijos, del llavero de gh; undefined si gh no lo tiene. */
export function tokenDeGitHub(): string | undefined {
  const resultado = spawnSync('gh', ['auth', 'token', '--user', CUENTA_DE_GITHUB], { encoding: 'utf8' });
  const token = resultado.stdout.trim();
  return resultado.status === 0 && token !== '' ? token : undefined;
}

export interface Lanzamiento {
  readonly directorio: string;
  readonly argumentos: readonly string[];
  readonly entorno: NodeJS.ProcessEnv;
  /** Donde se guarda el stream, cada evento con su hora delante. */
  readonly stream: string;
}

export interface Avisos {
  /** Con el session_id, en cuanto llega: si el orquestador se reinicia, la sesión se reanuda con él. */
  readonly alVerSesion: (sesion: string) => void;
  /** Con el proceso, para pararlo si la batería se agota. */
  readonly alLanzar: (proceso: ChildProcess) => void;
}

/** Lanza «claude» y espera a que termine. Guarda su stream sobre la marcha y devuelve lo que dice. */
export async function lanzarClaude(
  { directorio, argumentos, entorno, stream }: Lanzamiento,
  { alVerSesion, alLanzar }: Avisos,
): Promise<LecturaDelStream> {
  const proceso = spawn('claude', [...argumentos, '--output-format', 'stream-json', '--verbose'], {
    cwd: directorio,
    env: entorno,
    stdio: ['ignore', 'pipe', openSync(`${stream}.err`, 'a')],
  });
  alLanzar(proceso);
  const final = once(proceso, 'close');
  if (proceso.stdout === null) throw new Error('claude se ha lanzado sin salida que leer.');
  let vista = false;
  for await (const linea of createInterface({ input: proceso.stdout })) {
    appendFileSync(stream, `${new Date().toISOString()}\t${linea}\n`);
    const sesion = vista ? undefined : sesionDe(eventoDeLaLinea(linea));
    if (sesion !== undefined) {
      vista = true;
      alVerSesion(sesion);
    }
  }
  await final;
  return leerStream(readFileSync(stream, 'utf8'));
}

/** La sonda de una cuenta: una pregunta barata en Haiku, para saber si la cuenta responde antes de lanzar. */
export async function sondear(token: string, directorio: string): Promise<LecturaDelStream> {
  const argumentos = ['-p', 'Responde solo: ok', '--model', 'haiku', '--output-format', 'stream-json', '--verbose'];
  const proceso = spawn('claude', argumentos, {
    cwd: directorio,
    env: entornoDelHijo(process.env, token),
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const lineas: string[] = [];
  for await (const linea of createInterface({ input: proceso.stdout })) lineas.push(linea);
  await once(proceso, 'close').catch(() => undefined);
  return leerStream(lineas.join('\n'));
}

/** El commit de la rama actual del checkout. */
export function cabeza(directorio: string): string {
  return git(directorio, ['rev-parse', 'HEAD']).salida.trim();
}

export function commitDeOrigen(principal: string): string {
  return git(principal, ['rev-parse', RAMA_DE_ORIGEN]).salida.trim();
}

/** Cuándo llegó cada ticket a origin/main (llegadasDeLosTickets). */
export function llegadas(principal: string): Map<string, number> {
  const argumentos = ['log', RAMA_DE_ORIGEN, '--diff-filter=A', '--format=%ct', '--name-only', '--', 'docs/tickets/'];
  return llegadasDeLosTickets(git(principal, argumentos).salida);
}

/** El PR más reciente de la rama, según gh; undefined si no tiene o gh falla. */
function prDeLaRama(directorio: string, rama: string): PrDelCarril | undefined {
  const argumentos = ['pr', 'list', '--head', rama, '--state', 'all', '--limit', '1', '--json', CAMPOS_DEL_PR];
  const resultado = spawnSync('gh', argumentos, { cwd: directorio, encoding: 'utf8' });
  if (resultado.status !== 0) return undefined;
  return leerPr((JSON.parse(resultado.stdout) as unknown[])[0]);
}

/** El PR de la rama actual del carril, sin esperar. */
export function prActual(directorio: string): PrDelCarril | undefined {
  return prDeLaRama(directorio, git(directorio, ['branch', '--show-current']).salida.trim());
}

/** El PR de la rama actual del carril, tras esperar a que su CI termine y, si se fusiona solo, a que GitHub lo fusione. */
export async function prDelCarril(directorio: string): Promise<PrDelCarril | undefined> {
  const limite = Date.now() + ESPERA_DEL_PR;
  let pr = prActual(directorio);
  while (pr !== undefined && hayQueEsperarAlPr(pr) && Date.now() < limite) {
    await esperar(PAUSA_DEL_PR);
    pr = prActual(directorio);
  }
  return pr;
}

/** Activa (`activar: true`) o quita la fusión automática del PR, con rebase, con la cuenta de los hijos. */
export function fusionAutomatica(
  directorio: string,
  { pr, activar }: { readonly pr: number; readonly activar: boolean },
): { readonly ok: boolean; readonly texto: string } {
  const opciones = activar ? ['--auto', '--rebase'] : ['--disable-auto'];
  const resultado = spawnSync('gh', ['pr', 'merge', String(pr), ...opciones], { cwd: directorio, encoding: 'utf8' });
  return { ok: resultado.status === 0, texto: `${resultado.stdout}${resultado.stderr}`.trim() };
}

/** Los ficheros y los commits de `cabeza` respecto a `base`, en el checkout `directorio`. */
export function cambiosDelPr(
  directorio: string,
  { base, cabeza }: { readonly base: string; readonly cabeza: string },
): CambiosDelPr {
  const ficheros = git(directorio, ['diff', '--name-only', `${base}...${cabeza}`])
    .salida.split('\n')
    .filter((linea) => linea !== '');
  const commits = leerCommits(git(directorio, ['log', '--format=%x00%cI', '--name-only', `${base}..${cabeza}`]).salida);
  return { ficheros, commits };
}

/**
 * Los transcripts de las sesiones principales lanzadas en `directorio` (~/.claude/projects/, con la
 * ruta escrita como la escribe Claude Code), juntos. Los de sus subagentes, no.
 */
export function transcriptsDelCarril(
  directorio: string,
  proyectos = path.join(homedir(), '.claude', 'projects'),
): string {
  const carpeta = path.join(proyectos, directorio.replaceAll(/[^a-zA-Z0-9]/g, '-'));
  if (!existsSync(carpeta)) return '';
  const transcripts = readdirSync(carpeta).filter((nombre) => nombre.endsWith('.jsonl'));
  return transcripts.map((nombre) => readFileSync(path.join(carpeta, nombre), 'utf8')).join('\n');
}

/**
 * ¿Acaba «make juguete» con ✓ (código 0) en la carpeta principal? Tarda como make check. Va por sh,
 * como ejecutarObjetivo (comun/make.ts), pero sin bloquear la vuelta.
 */
export async function medirJuguete(principal: string): Promise<boolean> {
  const proceso = spawn('sh', ['-c', 'make --no-print-directory juguete'], { cwd: principal, stdio: 'ignore' });
  const [codigo] = (await once(proceso, 'close')) as [number | null];
  return codigo === 0;
}

/** La batería del portátil (/sys/class/power_supply/BAT*); undefined si no tiene. */
export function leerBateria(carpeta = '/sys/class/power_supply'): Bateria | undefined {
  if (!existsSync(carpeta)) return undefined;
  const bateria = readdirSync(carpeta).find((nombre) => nombre.startsWith('BAT'));
  if (bateria === undefined) return undefined;
  const leer = (fichero: string): string => readFileSync(path.join(carpeta, bateria, fichero), 'utf8').trim();
  return { porcentaje: Number(leer('capacity')), cargando: leer('status') !== 'Discharging' };
}
