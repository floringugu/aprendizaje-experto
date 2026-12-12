// La vuelta del hijo tras las respuestas del dueño (docs/plan.md §6, «La cola del dueño»). La orden
// «responder» solo anota en cola.jsonl; el servicio, el único que escribe estado.json, mira la cola
// cada PASO_DE_LAS_RESPUESTAS_MS y reanuda la sesión de cada ticket que ya tiene todas sus entradas
// respondidas, con esas respuestas.
import type { Ticket } from '../comun/tickets.ts';
import { directorioDeWorktree } from '../comun/worktrees.ts';
import { ticketDelCarril } from './carril.ts';
import { colaDe, ticketsPorReanudar } from './cola.ts';
import { anotar } from './contexto.ts';
import type { Contexto } from './contexto.ts';
import { conTicket, ticketPropio } from './estado.ts';
import { fraseDeLaRespuesta } from './textos-de-la-cola.ts';

/** Cada cuánto mira el servicio si el dueño ha respondido todo lo de un ticket. */
export const PASO_DE_LAS_RESPUESTAS_MS = 30 * 1000;

/** Lo que pone en marcha al hijo; lo da el servicio (orquestador.ts), que lleva las marchas. */
export interface Marchas {
  /** ¿Corre ya la marcha del ticket en este proceso? */
  readonly corre: (id: string) => boolean;
  /** Arranca la marcha del ticket reanudando su sesión con `frase`. */
  readonly reanudar: (id: string, { ticket, frase }: { ticket: Ticket | undefined; frase: string }) => void;
}

/**
 * Pasa al hijo las respuestas del dueño: cada ticket con todas sus entradas respondidas y alguna sin
 * pasar vuelve a la marcha, con todos sus contadores a cero (las respuestas pueden ser justo a lo que
 * los agotó), reanudando su sesión con las respuestas. Si el ticket ya no es del orquestador, las
 * respuestas se dan por pasadas y se avisa en el diario.
 *
 * «pasada» se anota antes de arrancar: si el servicio cae entre medias, el hijo se reanuda con
 * «sigue» y sin las respuestas, que siguen en cola.jsonl. Se acepta: es una ventana de milisegundos.
 */
export function pasarRespuestas(contexto: Contexto, marchas: Marchas, ahora: Date): void {
  const { almacen } = contexto;
  const cola = colaDe(almacen.leerLaCola());
  for (const id of ticketsPorReanudar(cola)) {
    if (marchas.corre(id)) continue;
    almacen.anotarEnLaCola({ tipo: 'pasada', ticket: id });
    if (ticketPropio(almacen.leer(), id) === undefined) {
      const texto = 'El dueño respondió a su cola, pero el ticket ya no es del orquestador: no hay hijo que reanudar.';
      anotar(contexto, { tipo: 'aviso', ticket: id, texto });
      continue;
    }
    almacen.cambiar((estado) =>
      conTicket(estado, id, (propio) => ({
        ...propio,
        situacion: 'en-marcha',
        reanudaciones: 0,
        revisiones: 0,
        relevos: 0,
        sinAvanzar: 0,
      })),
    );
    contexto.decir(`${id}: el dueño ha respondido; lo reanudo con sus respuestas.`);
    const frase = fraseDeLaRespuesta(cola.respondidas.get(id) ?? [], ahora);
    marchas.reanudar(id, { ticket: ticketDelCarril(directorioDeWorktree(contexto.principal, id), id), frase });
  }
}
