// Los efectos del orquestador: lanzar «claude -p», la sonda de las cuentas, preguntar a GitHub por un
// PR, activar o quitar su fusión automática, leer lo que cambia el PR y los transcripts del carril,
// medir «make juguete», leer la batería, los tokens de los hijos, la llegada de los tickets a main, los PR
// fusionados (el parte) y si el servicio está en marcha, y preparar una duda con un «claude -p» corto.
// Las decisiones están en los módulos puros de esta carpeta.
import { spawn, spawnSync } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { appendFileSync, closeSync, existsSync, openSync, readdirSync, readFileSync } from 'node:fs';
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
import type { Fusionado } from './parte.ts';
import { NOMBRE_DEL_SERVICIO } from './servicio.ts';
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

/**
 * Hace que gh use la cuenta de Claude, nunca la del dueño que tenga por defecto: respeta un GH_TOKEN
 * ya puesto, que en los carriles es el de CUENTA_DE_GITHUB (CLAUDE.md); si no lo hay, como en el
 * servicio, lo pone con el token del llavero de gh. false, y lo dice, si gh no tiene ese token.
 */
export function usarLaCuentaDeGitHubDeClaude(): boolean {
  if ((process.env['GH_TOKEN'] ?? '') !== '') return true;
  const resultado = spawnSync('gh', ['auth', 'token', '--user', CUENTA_DE_GITHUB], { encoding: 'utf8' });
  const token = resultado.stdout.trim();
  if (resultado.status !== 0 || token === '') {
    console.error(`gh no tiene el token de ${CUENTA_DE_GITHUB}: gh auth login con esa cuenta.`);
    return false;
  }
  process.env['GH_TOKEN'] = token;
  return true;
}

export interface Lanzamiento {
  readonly directorio: string;
  readonly argumentos: readonly string[];
  readonly entorno: NodeJS.ProcessEnv;
  /** Donde se guarda el stream, cada evento con su hora delante. */
  readonly stream: string;
  /** El programa que se lanza; «claude» si falta. «agy» es el motor de reserva (motor-agy.ts). */
  readonly programa?: 'claude' | 'agy';
}

/**
 * Lanza «claude» y espera a que termine. Guarda su stream sobre la marcha y devuelve lo que dice; avisa
 * del session_id en cuanto llega, para que la sesión se reanude con él si el orquestador se reinicia.
 * Mientras corre, el proceso está en `procesos`, para que la batería lo pare.
 */
export async function lanzarClaude(
  lanzamiento: Lanzamiento,
  alVerSesion: (sesion: string) => void,
  procesos: Set<ChildProcess>,
): Promise<LecturaDelStream> {
  let vista = false;
  const argumentos = [...lanzamiento.argumentos, '--output-format', 'stream-json', '--verbose'];
  await correrProceso(
    { ...lanzamiento, argumentos },
    {
      procesos,
      alLeer: (linea) => {
        const sesion = vista ? undefined : sesionDe(eventoDeLaLinea(linea));
        if (sesion === undefined) return;
        vista = true;
        alVerSesion(sesion);
      },
    },
  );
  return leerStream(readFileSync(lanzamiento.stream, 'utf8'));
}

export interface Corrida {
  /** Donde está el proceso mientras corre; sale al terminar, también si algo falla. */
  readonly procesos: Set<ChildProcess>;
  readonly alLeer: (linea: string) => void;
  /** Si lo hay, a los cuántos milisegundos se mata el proceso. */
  readonly topeMs?: number;
}

/**
 * Corre «claude» (o «agy», si el lanzamiento lo pide) en su directorio hasta que termina: cada línea de
 * su salida va a su stream con su hora delante y a `alLeer`; sus errores, a `<stream>.err`. Es el único
 * bucle de lectura: lanzarClaude y lanzarAgy no lo repiten.
 */
export async function correrProceso(
  { directorio, argumentos, entorno, stream, programa = 'claude' }: Lanzamiento,
  { procesos, alLeer, topeMs }: Corrida,
): Promise<void> {
  const errores = openSync(`${stream}.err`, 'a');
  let proceso: ChildProcess | undefined;
  let tope: NodeJS.Timeout | undefined;
  try {
    const lanzado = spawn(programa, [...argumentos], {
      cwd: directorio,
      env: entorno,
      stdio: ['ignore', 'pipe', errores],
    });
    proceso = lanzado;
    procesos.add(lanzado);
    if (topeMs !== undefined) tope = setTimeout(() => lanzado.kill('SIGTERM'), topeMs);
    const final = once(lanzado, 'close').catch(() => undefined);
    if (lanzado.stdout === null) throw new Error(`${programa} se ha lanzado sin salida que leer.`);
    for await (const linea of createInterface({ input: lanzado.stdout })) {
      appendFileSync(stream, `${new Date().toISOString()}\t${linea}\n`);
      alLeer(linea);
    }
    await final;
  } finally {
    clearTimeout(tope);
    if (proceso !== undefined) procesos.delete(proceso);
    closeSync(errores);
  }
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

/** Cuánto puede durar la preparación de una duda antes de matarla. */
const TOPE_DE_LA_PREPARACION_MS = 15 * MINUTO;

/**
 * Un «claude -p» corto que devuelve su salida, como el de la preparación de una duda (dudas.ts). Su
 * salida va al stream del lanzamiento, como la de las sesiones, para el gasto del parte. Mientras
 * corre está en `procesos`, para que la batería lo pare; a los 15 minutos se mata, y lo que haya
 * escrito para entonces es lo que devuelve.
 */
export async function prepararConClaude(lanzamiento: Lanzamiento, procesos: Set<ChildProcess>): Promise<string> {
  const lineas: string[] = [];
  await correrProceso(lanzamiento, {
    procesos,
    alLeer: (linea) => lineas.push(linea),
    topeMs: TOPE_DE_LA_PREPARACION_MS,
  });
  return lineas.join('\n');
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

/** El PR número `numero` y su rama, según gh (el modo en seco con --pr); undefined si gh falla. */
export function prPorNumero(directorio: string, numero: number): { pr: PrDelCarril; rama: string } | undefined {
  const argumentos = ['pr', 'view', String(numero), '--json', `${CAMPOS_DEL_PR},headRefName`];
  const resultado = spawnSync('gh', argumentos, { cwd: directorio, encoding: 'utf8' });
  if (resultado.status !== 0) return undefined;
  const valor = JSON.parse(resultado.stdout) as { headRefName?: unknown };
  const pr = leerPr(valor);
  return pr === undefined || typeof valor.headRefName !== 'string' ? undefined : { pr, rama: valor.headRefName };
}

/** El último commit del PR `numero` en GitHub (pull/<n>/head, que sigue ahí tras fusionarlo); undefined si no se trae. */
export function cabezaDelPr(directorio: string, numero: number): string | undefined {
  if (git(directorio, ['fetch', '--quiet', 'origin', `pull/${String(numero)}/head`]).codigo !== 0) return undefined;
  return git(directorio, ['rev-parse', 'FETCH_HEAD']).salida.trim();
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

/** Los PR fusionados desde `desde`, según gh (el parte); undefined si gh falla. */
export function prsFusionadosDesde(directorio: string, desde: Date): Fusionado[] | undefined {
  const busqueda = `merged:>=${desde.toISOString().replace(/\.\d+Z$/, 'Z')}`;
  const argumentos = [
    'pr',
    'list',
    '--state',
    'merged',
    '--search',
    busqueda,
    '--limit',
    '200',
    '--json',
    'number,title',
  ];
  const resultado = spawnSync('gh', argumentos, { cwd: directorio, encoding: 'utf8' });
  if (resultado.status !== 0) return undefined;
  return (JSON.parse(resultado.stdout) as { number: number; title: string }[]).map(({ number, title }) => ({
    numero: number,
    titulo: title,
  }));
}

/** ¿Está en marcha el servicio del orquestador? */
export function servicioActivo(): boolean {
  return spawnSync('systemctl', ['--user', 'is-active', '--quiet', NOMBRE_DEL_SERVICIO]).status === 0;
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
 * Los transcripts de las sesiones lanzadas en `directorio` (~/.claude/projects/, con la ruta escrita
 * como la escribe Claude Code), juntos: primero los de las sesiones y después los de sus subagentes
 * (<sesión>/subagents/), que a veces hacen las capturas (tare-practica-pantallas, 11-12-2026).
 */
export function transcriptsDelCarril(
  directorio: string,
  proyectos = path.join(homedir(), '.claude', 'projects'),
): string {
  const carpeta = path.join(proyectos, directorio.replaceAll(/[^a-zA-Z0-9]/g, '-'));
  if (!existsSync(carpeta)) return '';
  const entradas = readdirSync(carpeta, { withFileTypes: true });
  const sesiones = entradas
    .filter((e) => e.isFile() && e.name.endsWith('.jsonl'))
    .map((e) => path.join(carpeta, e.name));
  const subagentes = entradas
    .filter((e) => e.isDirectory())
    .map((e) => path.join(carpeta, e.name, 'subagents'))
    .filter((ruta) => existsSync(ruta))
    .flatMap((ruta) =>
      readdirSync(ruta)
        .filter((nombre) => nombre.endsWith('.jsonl'))
        .map((nombre) => path.join(ruta, nombre)),
    );
  return [...sesiones, ...subagentes].map((ruta) => readFileSync(ruta, 'utf8')).join('\n');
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
