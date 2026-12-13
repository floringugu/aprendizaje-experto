// El estado de los tickets (tickets.ts), que no se guarda: sale de lo que hay en origin/main y de los
// carriles abiertos (docs/plan.md §6, «Tickets»).
//   hecho, descartado: el «estado» del ticket en origin/main;
//   en revisión: su carril está abierto y su rama tiene un PR abierto;
//   en curso: su carril está abierto;
//   listo: se puede abrir: todas sus dependencias están cumplidas, su «toca» no se solapa con ningún
//     carril abierto y su área vale para su fase (en un área cerrada, specs solo cuando no tiene
//     pendientes de otro cambio, y aceptacion e impl solo cuando los tiene; alcance.ts);
//   bloqueado: con las dependencias que faltan, el motivo del área y los carriles con que se solapa.
// La huella de un carril abierto es el «toca» de su ticket más lo que ya ha commiteado su rama. Un
// carril sin ticket solo cuenta por lo commiteado. Los ficheros COMPARTIDOS no cuentan como solape.
// Las dudas sin responder de un ticket (tickets.ts) son las de su rama si tiene carril abierto: el
// carril las apunta y las responde en ella, antes de que lleguen a origin/main.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { areaCumplida, areasCerradasEn, problemaDeAreaCerrada, tienePendientes } from './alcance.ts';
import { carrilesConRama, esArea, nombreDelCarril } from './checkout.ts';
import { git } from './git.ts';
import { estaFusionada, RAMA_DE_ORIGEN } from './ramas.ts';
import { dudasSinResponder, leerTicket, rutaDelTicket, ticketsDe } from './tickets.ts';
import type { Ticket } from './tickets.ts';

/**
 * Un ticket abierto con más de tantas rutas en «toca» es «grande». Dato: del 22-10 al 11-12-2026,
 * más de la mitad de los tickets de más de 10 rutas (54 % de 11 a 15, 73 % de 16 a 25) acabaron en
 * relevo; de 6 a 10, el 36 %. Solo avisa, no bloquea: el dueño decide al diseñar (docs/plan.md §6, «Tickets»).
 * No va en config/parametros/, que es para los parámetros del producto.
 */
const LIMITE_DE_RUTAS_DEL_TOCA = 10;

/** El aviso de un ticket abierto con más de LIMITE_DE_RUTAS_DEL_TOCA rutas en «toca»; undefined si no es grande. */
export function avisoDeTicketGrande(ticket: Ticket): string | undefined {
  if (ticket.estado !== 'abierto' || ticket.toca.length <= LIMITE_DE_RUTAS_DEL_TOCA) return undefined;
  return (
    `grande: ${String(ticket.toca.length)} rutas en «toca» (más de ${String(LIMITE_DE_RUTAS_DEL_TOCA)}); ` +
    'más de la mitad de los tickets de ese tamaño acabaron en relevo. Valora dividirlo.'
  );
}

export interface CarrilAbierto {
  readonly nombre: string;
  readonly rama: string | undefined;
  /** Los ficheros que ha cambiado su rama y aún no están en origin/main. */
  readonly commiteados: readonly string[];
  /** El número del PR abierto de su rama, si lo tiene. */
  readonly pr: number | undefined;
  /** Las dudas sin responder de su ticket commiteado en su rama; undefined si la rama está fusionada o no lo tiene. */
  readonly dudas: readonly string[] | undefined;
}

export interface Situacion {
  /** Los tickets de origin/main. */
  readonly tickets: readonly Ticket[];
  /** Los tickets de origin/main que no se han podido leer, con el motivo. */
  readonly problemas: readonly string[];
  /** Las áreas cerradas de origin/main. */
  readonly cerradas: readonly string[];
  /** Los pendientes de las áreas cerradas en origin/main (alcance.ts). */
  readonly pendientes: readonly string[];
  readonly carriles: readonly CarrilAbierto[];
  /** Los ficheros del árbol de origin/main. */
  readonly ficheros: readonly string[];
}

export interface Solape {
  readonly carril: string;
  readonly ficheros: readonly string[];
}

export type Estado =
  | { readonly tipo: 'hecho' | 'descartado'; readonly carrilSinRetirar: boolean }
  | { readonly tipo: 'revision'; readonly pr: number }
  | { readonly tipo: 'curso' }
  | { readonly tipo: 'listo' }
  | {
      readonly tipo: 'bloqueado';
      readonly faltan: readonly string[];
      /** Por qué su área no vale para su fase. */
      readonly area: string | undefined;
      readonly solapes: readonly Solape[];
    };

/** ¿Casa la ruta con la entrada de un «toca»? Una carpeta (acaba en «/») por prefijo; un patrón con «*», como glob. */
function casa(ruta: string, entrada: string): boolean {
  if (entrada.endsWith('/')) return ruta.startsWith(entrada);
  return entrada.includes('*') ? path.posix.matchesGlob(ruta, entrada) : ruta === entrada;
}

/**
 * Ficheros que escriben casi todos los carriles, cada uno en su parte: sus partidas y su línea en
 * docs/deuda-diseno.md. Si contaran, un carril abierto bloquearía casi todos los tickets; el choque en
 * git, si llega, es de pocas líneas y se resuelve en el rebase. Las áreas cerradas y los escenarios
 * en rojo no lo necesitan: van en un fichero cada uno (alcance.ts).
 */
const COMPARTIDOS: readonly string[] = ['docs/deuda-diseno.md'];

/**
 * Las rutas que casan con una entrada de cada huella, ordenadas y sin las COMPARTIDOS: los ficheros
 * de `ficheros` (el árbol de origin/main) y las rutas sin «*» de las dos huellas, para los ficheros
 * que aún no existen.
 */
export function seSolapan(a: readonly string[], b: readonly string[], ficheros: readonly string[]): string[] {
  const candidatas = new Set([...ficheros, ...[...a, ...b].filter((entrada) => !entrada.includes('*'))]);
  return [...candidatas]
    .filter((ruta) => !COMPARTIDOS.includes(ruta))
    .filter((ruta) => a.some((entrada) => casa(ruta, entrada)) && b.some((entrada) => casa(ruta, entrada)))
    .toSorted((x, y) => x.localeCompare(y));
}

function huellaDelCarril(carril: CarrilAbierto, tickets: readonly Ticket[]): readonly string[] {
  const toca = tickets.find((ticket) => ticket.id === carril.nombre)?.toca ?? [];
  return [...toca, ...carril.commiteados];
}

/** Los carriles abiertos, salvo `excepto`, con los que se solapa `huella`. */
function solapesCon(huella: readonly string[], situacion: Situacion, excepto: string): Solape[] {
  return situacion.carriles
    .filter((carril) => carril.nombre !== excepto)
    .map((carril) => ({
      carril: carril.nombre,
      ficheros: seSolapan(huella, huellaDelCarril(carril, situacion.tickets), situacion.ficheros),
    }))
    .filter((solape) => solape.ficheros.length > 0);
}

/** La huella del carril `nombre` abierto (el «toca» de su ticket y lo commiteado) y sus solapes con los demás. */
export function solapesDelCarril(nombre: string, situacion: Situacion): Solape[] {
  const carril = situacion.carriles.find((abierto) => abierto.nombre === nombre);
  if (carril === undefined) return [];
  return solapesCon(huellaDelCarril(carril, situacion.tickets), situacion, nombre);
}

function dependenciasQueFaltan(ticket: Ticket, situacion: Situacion): string[] {
  return ticket.depende.filter((nombre) =>
    esArea(nombre)
      ? !areaCumplida(situacion, nombre)
      : situacion.tickets.find((otro) => otro.id === nombre)?.estado !== 'hecho',
  );
}

/**
 * Por qué el área del ticket no vale para su fase, o undefined si vale. specs tampoco empieza en un
 * área cerrada con pendientes: serían dos cambios a la vez en sus escenarios en rojo.
 */
function motivoDelArea({ fase, area }: Ticket, situacion: Situacion): string | undefined {
  if (fase === 'specs') {
    return situacion.cerradas.includes(area) && tienePendientes(situacion, area)
      ? `${area} tiene pendientes de otro cambio`
      : undefined;
  }
  return problemaDeAreaCerrada(situacion, fase, area) === undefined
    ? undefined
    : `${area} está cerrada y no tiene pendientes`;
}

export function estadoDelTicket(ticket: Ticket, situacion: Situacion): Estado {
  const carril = situacion.carriles.find((abierto) => abierto.nombre === ticket.id);
  if (ticket.estado !== 'abierto') return { tipo: ticket.estado, carrilSinRetirar: carril !== undefined };
  if (carril !== undefined) return carril.pr === undefined ? { tipo: 'curso' } : { tipo: 'revision', pr: carril.pr };
  const faltan = dependenciasQueFaltan(ticket, situacion);
  const area = motivoDelArea(ticket, situacion);
  const solapes = solapesCon(ticket.toca, situacion, ticket.id);
  if (faltan.length === 0 && area === undefined && solapes.length === 0) return { tipo: 'listo' };
  return { tipo: 'bloqueado', faltan, area, solapes };
}

/** Los tickets de origin/main con su estado, en el orden de la situación. */
export function estadoDeLosTickets(situacion: Situacion): { ticket: Ticket; estado: Estado }[] {
  return situacion.tickets.map((ticket) => ({ ticket, estado: estadoDelTicket(ticket, situacion) }));
}

/** Las preguntas de las dudas sin responder del ticket: las de su rama si tiene carril abierto y está en ella; si no, las de origin/main. */
export function dudasDelTicket(ticket: Ticket, situacion: Situacion): readonly string[] {
  const carril = situacion.carriles.find((abierto) => abierto.nombre === ticket.id);
  return carril?.dudas ?? dudasSinResponder(ticket);
}

/** «carril (fichero, fichero)». */
export function textoDeSolape({ carril, ficheros }: Solape): string {
  return `${carril} (${ficheros.join(', ')})`;
}

/** Por qué espera un ticket bloqueado, o qué hace uno en revisión; vacío en los demás estados. */
export function detalle(estado: Estado): string {
  if (estado.tipo === 'revision') return `PR #${String(estado.pr)}`;
  if (estado.tipo !== 'bloqueado') return '';
  const faltan = estado.faltan.length > 0 ? [`falta ${estado.faltan.join(', ')}`] : [];
  const area = estado.area === undefined ? [] : [estado.area];
  const solapes = estado.solapes.length > 0 ? [`se solapa con ${estado.solapes.map(textoDeSolape).join('; ')}`] : [];
  return [...faltan, ...area, ...solapes].join('; ');
}

/**
 * Lo que hay ahora, con lo último que trajo git fetch: tickets, áreas cerradas con sus pendientes y
 * árbol de origin/main, y los carriles abiertos de `raiz`, con lo que ha commiteado cada rama sin
 * fusionar y las dudas de su ticket en ella. `prs` son los PR abiertos por rama (prsAbiertos). Lo lee
 * por refs, sin entrar en los carriles.
 */
export function situacionDelRepositorio(raiz: string, prs: ReadonlyMap<string, number>): Situacion {
  const { tickets, problemas } = ticketsDe(raiz, RAMA_DE_ORIGEN);
  const carriles = carrilesConRama(raiz)
    .filter(({ ruta }) => existsSync(ruta))
    .map((checkout) => carrilAbierto(raiz, prs, checkout));
  const ficheros = lineas(git(raiz, ['ls-tree', '-r', '--name-only', RAMA_DE_ORIGEN]).salida);
  return { tickets, problemas, ...areasCerradasEn(raiz, RAMA_DE_ORIGEN), carriles, ficheros };
}

function lineas(texto: string): string[] {
  return texto.split('\n').filter((linea) => linea !== '');
}

/**
 * El carril del checkout `ruta`. Lo commiteado y las dudas solo salen de una rama sin fusionar: con la
 * rama fusionada, lo suyo ya está en origin/main, que además puede ser más nuevo.
 */
function carrilAbierto(
  raiz: string,
  prs: ReadonlyMap<string, number>,
  { ruta, rama }: { ruta: string; rama: string | undefined },
): CarrilAbierto {
  const nombre = nombreDelCarril(ruta) ?? ruta;
  const pr = rama === undefined ? undefined : prs.get(rama);
  if (rama === undefined || estaFusionada(raiz, rama)) return { nombre, rama, commiteados: [], pr, dudas: undefined };
  const commiteados = lineas(git(raiz, ['diff', '--name-only', `${RAMA_DE_ORIGEN}...${rama}`]).salida);
  return { nombre, rama, commiteados, pr, dudas: dudasEnLaRama(raiz, rama, nombre) };
}

/** Las dudas sin responder del ticket `nombre` commiteado en `rama`; undefined si no está o no se lee. */
function dudasEnLaRama(raiz: string, rama: string, nombre: string): readonly string[] | undefined {
  const { codigo, salida } = git(raiz, ['show', `${rama}:${rutaDelTicket(nombre)}`]);
  if (codigo !== 0) return undefined;
  const ticket = leerTicket(nombre, salida);
  return 'problema' in ticket ? undefined : dudasSinResponder(ticket);
}

/** Los PR abiertos del repositorio, por el nombre de su rama, según gh. Ninguno si gh falla o no está. */
export function prsAbiertos(raiz: string): Map<string, number> {
  const argumentos = ['pr', 'list', '--state', 'open', '--limit', '100', '--json', 'number,headRefName'];
  const resultado = spawnSync('gh', argumentos, { cwd: raiz, encoding: 'utf8' });
  if (resultado.status !== 0) return new Map();
  const lista = JSON.parse(resultado.stdout) as { number: number; headRefName: string }[];
  return new Map(lista.map(({ number, headRefName }) => [headRefName, number]));
}
