// Ayudantes comunes de los tests del orquestador (scripts/arnes/orquestador/): tickets propios, estados
// y la situación de origin/main con unos tickets y unos carriles abiertos.
import type { CarrilAbierto, Situacion } from '../../scripts/arnes/comun/estado-tickets.ts';
import { ESTADO_VACIO } from '../../scripts/arnes/orquestador/estado.ts';
import type { EstadoDelOrquestador, TicketPropio } from '../../scripts/arnes/orquestador/estado.ts';
import { situacion, ticket } from './tickets-de-prueba.ts';
import type { Frontmatter } from './tickets-de-prueba.ts';

/** Un ticket que el orquestador lleva: de impl, con Sonnet y sin ninguna cuenta gastada. */
export function propio(id: string, cambios: Partial<TicketPropio> = {}): TicketPropio {
  return {
    id,
    fase: 'impl',
    modelo: 'sonnet',
    relevos: 0,
    reanudaciones: 0,
    revisiones: 0,
    sinAvanzar: 0,
    situacion: 'en-marcha',
    ...cambios,
  };
}

export function estadoCon(cambios: Partial<EstadoDelOrquestador>): EstadoDelOrquestador {
  return { ...ESTADO_VACIO, ...cambios };
}

/** Lo que ve el orquestador de origin/main: los tickets (id → frontmatter), los carriles abiertos y los ficheros. */
export function repositorioCon(
  tickets: Readonly<Record<string, Frontmatter>>,
  carriles: readonly CarrilAbierto[],
  ficheros: readonly string[],
): Situacion {
  return situacion({
    tickets: Object.entries(tickets).map(([id, campos]) => ticket(id, campos)),
    carriles,
    ficheros,
  });
}
