// La cola del dueño (docs/plan.md §6, «La cola del dueño»): cola.jsonl, en la carpeta del orquestador,
// un registro de sucesos al que solo se añaden líneas. Entran tres clases de entradas: las dudas que
// un hijo escribe en su ticket, los fallos que el hijo no arregla y los PR que esperan tu visto bueno.
// «responder» anota la respuesta a la entrada más antigua del ticket; cuando el ticket ya no tiene
// ninguna sin responder, el orquestador le pasa las respuestas al hijo con «--resume» y lo apunta.
// Al retirar el carril, sus entradas salen de la cola. Escriben el servicio y la orden «responder»,
// cada uno su clase de línea: con líneas cortas añadidas, no se pisan. Lo que lee el dueño y la frase
// del hijo están en textos-de-la-cola.ts.
import path from 'node:path';
import { anotarLinea, leerLineas } from '../comun/jsonl.ts';

export type Clase = 'duda' | 'fallo' | 'visto-bueno';

/** Una opción de la pregunta que prepara el Opus (dudas.ts): la recomendada va primero. */
export interface Opcion {
  readonly texto: string;
  readonly porque: string;
  /** De dónde sale: un fichero:línea, una decisión del dueño con su fecha… */
  readonly fuente: string;
}

/** La pregunta de una duda, preparada para entenderse sola, con sus opciones (NUMERO_DE_OPCIONES, dudas.ts). */
export interface Pregunta {
  readonly pregunta: string;
  readonly opciones: readonly Opcion[];
}

export type SucesoDeLaCola =
  /** Una entrada nueva; `texto`, la duda tal cual la escribió el hijo o el motivo del fallo. */
  | {
      readonly tipo: 'entra';
      readonly id: string;
      readonly ticket: string;
      readonly clase: Clase;
      readonly texto: string;
      readonly pregunta?: Pregunta;
    }
  /** Tu respuesta a la entrada `id`. */
  | { readonly tipo: 'respuesta'; readonly id: string; readonly ticket: string; readonly texto: string }
  /** El orquestador ha pasado al hijo las respuestas del ticket. */
  | { readonly tipo: 'pasada'; readonly ticket: string }
  /** El carril del ticket se ha retirado: sus entradas salen de la cola. */
  | { readonly tipo: 'cerrada'; readonly ticket: string };

export type LineaDeLaCola = { readonly fecha: string } & SucesoDeLaCola;
export type EntradaDeLaCola = Extract<LineaDeLaCola, { readonly tipo: 'entra' }>;

export interface Respondida {
  readonly entrada: EntradaDeLaCola;
  readonly respuesta: string;
}

export interface Cola {
  /** Las entradas sin responder, de la más antigua a la más nueva. */
  readonly pendientes: readonly EntradaDeLaCola[];
  /** Las respondidas que aún no se han pasado al hijo, por ticket. */
  readonly respondidas: ReadonlyMap<string, readonly Respondida[]>;
}

/** La cola que queda tras los sucesos, en orden. */
export function colaDe(lineas: readonly LineaDeLaCola[]): Cola {
  let pendientes: EntradaDeLaCola[] = [];
  const respondidas = new Map<string, Respondida[]>();
  for (const linea of lineas) {
    if (linea.tipo === 'entra') pendientes.push(linea);
    if (linea.tipo === 'respuesta') {
      const entrada = pendientes.find(({ id }) => id === linea.id);
      if (entrada === undefined) continue;
      pendientes = pendientes.filter((otra) => otra !== entrada);
      respondidas.set(entrada.ticket, [
        ...(respondidas.get(entrada.ticket) ?? []),
        { entrada, respuesta: linea.texto },
      ]);
    }
    if (linea.tipo === 'pasada') respondidas.delete(linea.ticket);
    if (linea.tipo === 'cerrada') {
      pendientes = pendientes.filter(({ ticket }) => ticket !== linea.ticket);
      respondidas.delete(linea.ticket);
    }
  }
  return { pendientes, respondidas };
}

/** El id de la entrada siguiente: «c1», «c2»… */
export function siguienteId(lineas: readonly LineaDeLaCola[]): string {
  return `c${String(lineas.filter(({ tipo }) => tipo === 'entra').length + 1)}`;
}

/** Las dudas del ticket que aún no han entrado en la cola (desde la última vez que se retiró su carril). */
export function dudasNuevas(ticket: string, preguntas: readonly string[], lineas: readonly LineaDeLaCola[]): string[] {
  const desde = lineas.findLastIndex((linea) => linea.ticket === ticket && linea.tipo === 'cerrada');
  const vistas = new Set(
    lineas
      .slice(desde + 1)
      .flatMap((linea) =>
        linea.tipo === 'entra' && linea.ticket === ticket && linea.clase === 'duda' ? [linea.texto] : [],
      ),
  );
  return preguntas.filter((pregunta) => !vistas.has(pregunta));
}

/** La entrada que responde «responder <ticket>»: la más antigua del ticket sin responder. */
export function entradaQueSeResponde(cola: Cola, ticket: string): EntradaDeLaCola | undefined {
  return cola.pendientes.find((entrada) => entrada.ticket === ticket);
}

/** Los tickets cuyas respuestas toca pasar al hijo: las tienen todas respondidas y alguna sin pasar. */
export function ticketsPorReanudar(cola: Cola): string[] {
  const conPendientes = new Set(cola.pendientes.map(({ ticket }) => ticket));
  return [...cola.respondidas.keys()].filter((ticket) => !conPendientes.has(ticket));
}

/** Las entradas que han entrado tras las `vistas` primeras líneas («vigilar», ordenes.ts). */
export function entradasDesde(lineas: readonly LineaDeLaCola[], vistas: number): EntradaDeLaCola[] {
  return lineas.slice(vistas).filter((linea): linea is EntradaDeLaCola => linea.tipo === 'entra');
}

// ---------------------------------------------------------------------------
// cola.jsonl
// ---------------------------------------------------------------------------

function rutaDeLaCola(carpeta: string): string {
  return path.join(carpeta, 'cola.jsonl');
}

export function leerCola(carpeta: string): LineaDeLaCola[] {
  return leerLineas(rutaDeLaCola(carpeta), esLinea);
}

export function anotarEnLaCola(carpeta: string, suceso: SucesoDeLaCola): void {
  anotarLinea(rutaDeLaCola(carpeta), { fecha: new Date().toISOString(), ...suceso });
}

/** Las líneas de antes de este ticket (con «motivo» y sin «tipo») no son sucesos y se saltan. */
function esLinea(valor: unknown): valor is LineaDeLaCola {
  if (typeof valor !== 'object' || valor === null) return false;
  const { fecha, tipo, ticket } = valor as Record<string, unknown>;
  return typeof fecha === 'string' && typeof tipo === 'string' && typeof ticket === 'string';
}
