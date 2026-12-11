// Qué lanza el orquestador en cada vuelta y con qué modelo (docs/plan.md §6, «El orquestador»). Solo
// funciones puras: los tickets con su estado los calcula estado-tickets.ts sobre origin/main, y la
// llegada de cada ticket, la batería y «make juguete» los mide procesos.ts.
import type { Estado } from '../comun/estado-tickets.ts';
import { seSolapan } from '../comun/estado-tickets.ts';
import type { Fase } from '../comun/fases.ts';
import type { Modelo, Ticket } from '../comun/tickets.ts';

/** Un ticket de origin/main con su estado y cuándo llegó a main (epoch en segundos; Infinity si no se sabe). */
export interface Candidato {
  readonly ticket: Ticket;
  readonly estado: Estado;
  readonly llegada: number;
}

export interface Vuelta {
  readonly candidatos: readonly Candidato[];
  /** Las fases de los carriles abiertos, también los que no abrió el orquestador. */
  readonly fasesAbiertas: readonly Fase[];
  /** Si «make juguete» acaba con ✓ sobre el origin/main de ahora; undefined si aún no se sabe. */
  readonly juguete: boolean | undefined;
  /** Los ficheros del árbol de origin/main, para los solapes de los «toca». */
  readonly ficheros: readonly string[];
}

export interface Lanzamientos {
  /** Los que se lanzan, en orden. */
  readonly lanzar: readonly Ticket[];
  /** Los que esperan porque su fase ya tiene un carril y «make juguete» no ha dado ✓. */
  readonly porFase: readonly Ticket[];
}

/**
 * Los tickets que se lanzan en esta vuelta. Solo los listos, que ya excluyen los que tienen carril y
 * los que se solapan con uno abierto. Primero los ARNES, que desbloquean al resto; después, el que
 * lleva más tiempo en main; a igualdad, por id. Sin tope: se salta el que se solapa en «toca» con uno
 * ya elegido, y el de una fase que ya tiene carril (abierto o elegido) salvo con «make juguete» en ✓.
 */
export function elegirLanzamientos({ candidatos, fasesAbiertas, juguete, ficheros }: Vuelta): Lanzamientos {
  const lanzar: Ticket[] = [];
  const porFase: Ticket[] = [];
  for (const ticket of enOrden(candidatos)) {
    if (lanzar.some((elegido) => seSolapan(elegido.toca, ticket.toca, ficheros).length > 0)) continue;
    const fases = [...fasesAbiertas, ...lanzar.map((elegido) => elegido.fase)];
    if (fases.includes(ticket.fase) && juguete !== true) porFase.push(ticket);
    else lanzar.push(ticket);
  }
  return { lanzar, porFase };
}

function enOrden(candidatos: readonly Candidato[]): Ticket[] {
  const arnesPrimero = (candidato: Candidato): number => (candidato.ticket.area === 'ARNES' ? 0 : 1);
  return candidatos
    .filter(({ estado }) => estado.tipo === 'listo')
    .toSorted(
      (a, b) => arnesPrimero(a) - arnesPrimero(b) || a.llegada - b.llegada || a.ticket.id.localeCompare(b.ticket.id),
    )
    .map(({ ticket }) => ticket);
}

/** Relevos seguidos sin avanzar (la rama del carril sin commits nuevos) tras los que un ticket sube a Opus. */
export const RELEVOS_SIN_AVANZAR_A_OPUS = 2;

/**
 * El modelo de la sesión siguiente de un ticket: el de su campo «modelo» si lo tiene; si no, Sonnet,
 * que sube a Opus tras RELEVOS_SIN_AVANZAR_A_OPUS relevos seguidos sin avanzar y ya no baja.
 * El esfuerzo es siempre high.
 */
export function modeloDeLaMarcha(
  delTicket: Modelo | undefined,
  { actual, sinAvanzar }: { readonly actual: Modelo | undefined; readonly sinAvanzar: number },
): Modelo {
  if (delTicket !== undefined) return delTicket;
  return actual === 'opus' || sinAvanzar >= RELEVOS_SIN_AVANZAR_A_OPUS ? 'opus' : 'sonnet';
}

/**
 * Cuándo llegó cada ticket a main, de «git log origin/main --diff-filter=A --format=%ct --name-only
 * -- docs/tickets/»: cada commit da su epoch y los ficheros que añadió. El log va del más reciente al
 * más antiguo, así que vale la última vez que aparece cada fichero.
 */
export function llegadasDeLosTickets(log: string): Map<string, number> {
  const llegadas = new Map<string, number>();
  let fecha = Number.POSITIVE_INFINITY;
  for (const linea of log.split('\n').map((texto) => texto.trim())) {
    if (/^\d+$/.test(linea)) fecha = Number(linea);
    const id = /^docs\/tickets\/([^/_][^/]*)\.md$/.exec(linea)?.[1];
    if (id !== undefined) llegadas.set(id, fecha);
  }
  return llegadas;
}

export interface Bateria {
  readonly porcentaje: number;
  readonly cargando: boolean;
}

/** Por debajo, sin cargador, no se lanza ningún ticket nuevo. */
export const BATERIA_SIN_NUEVOS = 30;
/** A esto o menos, sin cargador, se paran las sesiones y no se lanza nada (deja suspender). */
export const BATERIA_PARAR = 15;

/**
 * Las reglas de batería del 13-11-2026: «normal» con cargador o sin batería (undefined); sin cargador,
 * «sin-nuevos» por debajo del 30 % y «parar» al 15 % o menos.
 */
export function politicaDeBateria(bateria: Bateria | undefined): 'normal' | 'sin-nuevos' | 'parar' {
  if (bateria === undefined || bateria.cargando) return 'normal';
  if (bateria.porcentaje <= BATERIA_PARAR) return 'parar';
  return bateria.porcentaje < BATERIA_SIN_NUEVOS ? 'sin-nuevos' : 'normal';
}
