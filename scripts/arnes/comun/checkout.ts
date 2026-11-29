// El checkout: el directorio principal del repositorio o uno de sus worktrees («make abrir»), los
// carriles. Cada uno lleva su fase y su área en curso, su reports/ y su árbol de trabajo. Un carril
// lleva la fase y el área en el nombre de su rama (nombreDeRama); la carpeta principal, que sigue en
// main, en su .claude/settings.local.json. Los hooks trabajan sobre el checkout del cwd de la
// conversación o sobre el del fichero que se toca; los scripts, sobre el suyo. Los hooks se cargan
// siempre desde la carpeta principal (raiz.ts), así que el carril de la conversación solo sale de su
// entrada.
import { realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { entornoDeAjustesLocales, RUTA_AJUSTES_LOCALES } from './ajustes-locales.ts';
import { campoTexto } from './entrada-hook.ts';
import { esFase, FASES } from './fases.ts';
import type { Fase } from './fases.ts';
import { git } from './git.ts';

/** ¿Es un prefijo de área, como MATE? */
export function esArea(valor: string): boolean {
  return /^[A-Z]{2,6}$/.test(valor);
}

/** Raíz del checkout que contiene `ruta` (un fichero o un directorio, exista o no), o undefined fuera de un repositorio. */
export function raizDelCheckout(ruta: string): string | undefined {
  const { codigo, salida } = git(directorioExistente(path.resolve(ruta)), ['rev-parse', '--show-toplevel']);
  return codigo === 0 ? salida.trim() : undefined;
}

/** `ruta` si es un directorio; si no, el antecesor más cercano que lo es. */
function directorioExistente(ruta: string): string {
  let actual = ruta;
  while (statSync(actual, { throwIfNoEntry: false })?.isDirectory() !== true) actual = path.dirname(actual);
  return actual;
}

/**
 * El checkout que contiene `ruta`, solo si es de este repositorio, el de `raiz`: comparten el
 * directorio común de git. undefined fuera de un repositorio o en otro, como un clon del scratchpad.
 */
export function checkoutDelRepositorio(raiz: string, ruta: string): string | undefined {
  const checkout = raizDelCheckout(ruta);
  if (checkout === undefined) return undefined;
  return directorioComun(checkout) === directorioComun(raiz) ? checkout : undefined;
}

/** El checkout del cwd de la entrada de un hook, si es de este repositorio; si no, `raiz`. */
export function checkoutDeLaEntrada(raiz: string, entrada: unknown): string {
  const cwd = campoTexto(entrada, 'cwd');
  return (cwd === undefined ? undefined : checkoutDelRepositorio(raiz, cwd)) ?? raiz;
}

/**
 * `ruta`, de la entrada de un hook, como la ve la conversación: si es relativa, contra el cwd de la
 * entrada, que en un carril es el carril; sin cwd, contra `raiz`.
 */
export function rutaDeLaEntrada(raiz: string, entrada: unknown, ruta: string): string {
  return path.resolve(campoTexto(entrada, 'cwd') ?? raiz, ruta);
}

function directorioComun(checkout: string): string {
  return git(checkout, ['rev-parse', '--path-format=absolute', '--git-common-dir']).salida.trim();
}

export interface FaseYArea {
  readonly fase: Fase;
  /** El área en curso, si el dueño la fijó. */
  readonly area: string | undefined;
}

/**
 * La fase y el área en curso del checkout. Si su rama sigue el formato de nombreDeRama, como la de un
 * carril, salen de su nombre: las ponen «make abrir» y «make rama», y un carril no cambia de fase. Si
 * no (la carpeta principal, en main; un HEAD suelto, como a mitad de un rebase o en la CI), salen de
 * su .claude/settings.local.json, que escriben «make fase» y, en la CI, «ci.ts ajustes»: sin fase,
 * impl; sin área, ninguna. Se niega a una fase o un área no válidas en los ajustes.
 */
export function faseYAreaDelCheckout(raiz: string): FaseYArea {
  const rama = leerNombreDeRama(ramaDelCheckout(raiz));
  return rama === undefined ? faseYAreaDeLosAjustes(raiz) : { fase: rama.fase, area: rama.area };
}

/** La rama del checkout; vacía en un HEAD suelto o fuera de un repositorio. */
function ramaDelCheckout(raiz: string): string {
  const { codigo, salida } = git(raiz, ['branch', '--show-current']);
  return codigo === 0 ? salida.trim() : '';
}

function faseYAreaDeLosAjustes(raiz: string): FaseYArea {
  const entorno = entornoDeAjustesLocales(raiz);
  const fase = entorno['ARNES_FASE'] ?? 'impl';
  if (typeof fase !== 'string' || !esFase(fase)) {
    throw new Error(
      `${RUTA_AJUSTES_LOCALES}: env.ARNES_FASE=${JSON.stringify(fase)} no es válida. Usa ${FASES.join(', ')}.`,
    );
  }
  const area = entorno['ARNES_AREA'];
  if (area === undefined || area === '') return { fase, area: undefined };
  if (typeof area !== 'string' || !esArea(area)) {
    throw new Error(
      `${RUTA_AJUSTES_LOCALES}: env.ARNES_AREA=${JSON.stringify(area)} no es un prefijo de área. Usa, por ejemplo, MATE.`,
    );
  }
  return { fase, area };
}

/** Una rama de carril por partes (ramas.ts): «<fase>/<ÁREA>/<carril>» la primera, y «-2», «-3»… las siguientes. */
export interface Rama {
  readonly fase: Fase;
  readonly area: string;
  readonly carril: string;
  /** 1 en la primera rama del carril, que no lleva sufijo. */
  readonly numero: number;
}

// Cada tramo entre guiones empieza por una letra: así el «-2» del final siempre es el número.
const CARRIL = '[a-z][a-z0-9]*(?:-[a-z][a-z0-9]*)*';
const LARGO_MAXIMO_DE_CARRIL = 31;

/** ¿Vale como nombre de carril? Minúsculas, números y guiones, y cada tramo empieza por una letra. */
export function esNombreDeCarril(nombre: string): boolean {
  return nombre.length <= LARGO_MAXIMO_DE_CARRIL && new RegExp(`^${CARRIL}$`).test(nombre);
}

export function nombreDeRama({ fase, area, carril, numero }: Rama): string {
  return `${fase}/${area}/${carril}${numero === 1 ? '' : `-${String(numero)}`}`;
}

/** La rama que nombra `nombre`, o undefined si no sigue el formato de nombreDeRama. */
export function leerNombreDeRama(nombre: string): Rama | undefined {
  const partes = new RegExp(`^([a-z]+)/([A-Z]+)/(${CARRIL})(?:-([2-9]|[1-9][0-9]+))?$`).exec(nombre);
  const [, fase = '', area = '', carril = '', numero = '1'] = partes ?? [];
  if (!esFase(fase) || !esArea(area) || !esNombreDeCarril(carril)) return undefined;
  return { fase, area, carril, numero: Number(numero) };
}

/** El directorio principal del repositorio del checkout: el que tiene el directorio común de git. */
export function carpetaPrincipal(raiz: string): string {
  return path.dirname(directorioComun(raiz));
}

export interface CheckoutsDelRepositorio {
  /** El directorio principal (carpetaPrincipal). */
  readonly principal: string;
  /** Los worktrees: los carriles de «make abrir» y los de EnterWorktree, en .claude/worktrees/. */
  readonly carriles: readonly string[];
}

/** Los checkouts del repositorio de `raiz`, según git worktree list. Lanza si git falla. */
export function checkoutsDelRepositorio(raiz: string): CheckoutsDelRepositorio {
  const [principal = raiz, ...carriles] = listarCheckouts(raiz).map(({ ruta }) => ruta);
  return { principal, carriles };
}

export interface CarrilConRama {
  readonly ruta: string;
  /** La rama local del carril; undefined si está en un HEAD suelto. */
  readonly rama: string | undefined;
}

/** Los carriles (checkoutsDelRepositorio) con su rama, leída de los refs sin entrar en ellos. Lanza si git falla. */
export function carrilesConRama(raiz: string): CarrilConRama[] {
  return listarCheckouts(raiz).slice(1);
}

function listarCheckouts(raiz: string): CarrilConRama[] {
  const { codigo, salida, errores } = git(raiz, ['worktree', 'list', '--porcelain']);
  if (codigo !== 0) throw new Error(`git worktree list ha fallado:\n${errores}`);
  // Cada checkout empieza con una línea «worktree <ruta>», y el directorio principal va primero.
  // Si no está en un HEAD suelto, lleva después una línea «branch refs/heads/<rama>».
  const checkouts: { ruta: string; rama: string | undefined }[] = [];
  for (const linea of salida.split('\n')) {
    if (linea.startsWith('worktree ')) checkouts.push({ ruta: linea.slice('worktree '.length), rama: undefined });
    const ultimo = checkouts.at(-1);
    if (ultimo !== undefined && linea.startsWith('branch refs/heads/')) {
      ultimo.rama = linea.slice('branch refs/heads/'.length);
    }
  }
  return checkouts;
}

/**
 * Nombre del carril del checkout: undefined en el directorio principal (carpetaPrincipal); en un
 * worktree, el nombre de su carpeta sin el prefijo «<principal>-» de «make abrir».
 */
export function nombreDelCarril(raiz: string): string | undefined {
  const principal = carpetaPrincipal(raiz);
  const carpeta = realpathSync(raiz);
  if (carpeta === principal) return undefined;
  const prefijo = `${path.basename(principal)}-`;
  const nombre = path.basename(carpeta);
  return nombre.startsWith(prefijo) ? nombre.slice(prefijo.length) : nombre;
}
