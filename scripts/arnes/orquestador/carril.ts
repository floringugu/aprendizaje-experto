// El ticket de un carril del orquestador, leído de su árbol de trabajo y no de origin/main: es donde
// el hijo escribe sus dudas (CLAUDE.md, «Dudas») antes de que lleguen a main.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { dudasSinResponder, leerTicket, rutaDelTicket } from '../comun/tickets.ts';
import type { Ticket } from '../comun/tickets.ts';

/** El ticket del carril, de su árbol de trabajo; undefined si no se lee. */
export function ticketDelCarril(directorio: string, id: string): Ticket | undefined {
  try {
    const ticket = leerTicket(id, readFileSync(path.join(directorio, rutaDelTicket(id)), 'utf8'));
    return 'problema' in ticket ? undefined : ticket;
  } catch {
    return undefined;
  }
}

/** Las dudas sin responder del ticket del carril, en su árbol de trabajo; ninguna si no se lee. */
export function dudasDelCarril(directorio: string, id: string): string[] {
  const ticket = ticketDelCarril(directorio, id);
  return ticket === undefined ? [] : dudasSinResponder(ticket);
}
