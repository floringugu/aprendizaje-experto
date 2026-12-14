// Lo que decide cada vuelta del orquestador, sin efectos: qué tickets se lanzan, con qué modelo y
// con qué cuenta, y qué carriles propios hay que mirar para retirarlos. Lo usan la vuelta de verdad y
// el modo en seco, que lo enseña sin abrir nada.
import { leerNombreDeRama } from '../comun/checkout.ts';
import { estadoDeLosTickets } from '../comun/estado-tickets.ts';
import type { Situacion } from '../comun/estado-tickets.ts';
import type { Fase } from '../comun/fases.ts';
import type { Modelo, Ticket } from '../comun/tickets.ts';
import { grupoDeAgy, modeloDeAgy, NOMBRE_DEL_GRUPO } from './agy.ts';
import type { UsoDeAgy } from './agy.ts';
import { cuentasDisponibles } from './cuentas.ts';
import type { EstadoDelOrquestador, TicketPropio } from './estado.ts';
import { elegirLanzamientos, modeloDeLaMarcha } from './seleccion.ts';
import type { Lanzamientos } from './seleccion.ts';

export interface Medidas {
  /** El commit de origin/main de esta vuelta. */
  readonly commit: string;
  /** Cuándo llegó cada ticket a main (llegadasDeLosTickets). */
  readonly llegadas: ReadonlyMap<string, number>;
}

/**
 * Los tickets que se lanzan en esta vuelta (elegirLanzamientos). No entran los que el orquestador ya
 * lleva ni los que tienen carril (no están listos), ni los vetados con el mismo origin/main: su
 * carril no se pudo abrir, y se reintentan cuando main cambie. «make juguete» vale si se midió sobre
 * este mismo commit.
 */
export function planDeLaVuelta(
  situacion: Situacion,
  estado: EstadoDelOrquestador,
  { commit, llegadas }: Medidas,
): Lanzamientos {
  const propios = new Set(estado.tickets.map(({ id }) => id));
  const candidatos = estadoDeLosTickets(situacion)
    .filter(({ ticket }) => !propios.has(ticket.id) && estado.vetados[ticket.id] !== commit)
    .map(({ ticket, estado: delTicket }) => ({
      ticket,
      estado: delTicket,
      llegada: llegadas.get(ticket.id) ?? Number.POSITIVE_INFINITY,
    }));
  return elegirLanzamientos({
    candidatos,
    fasesAbiertas: fasesAbiertas(situacion),
    juguete: estado.juguete?.commit === commit ? estado.juguete.ok : undefined,
    ficheros: situacion.ficheros,
  });
}

/** Las fases de los carriles abiertos, según su rama: los del orquestador y los demás. */
export function fasesAbiertas(situacion: Situacion): Fase[] {
  return situacion.carriles.flatMap(({ rama }) => {
    const leida = rama === undefined ? undefined : leerNombreDeRama(rama);
    return leida === undefined ? [] : [leida.fase];
  });
}

/** El ticket propio recién abierto, con el modelo de su primera sesión. */
export function ticketRecienAbierto(ticket: Ticket): TicketPropio {
  return {
    id: ticket.id,
    fase: ticket.fase,
    modelo: modeloDeLaMarcha(ticket.modelo, { actual: undefined, sinAvanzar: 0 }),
    relevos: 0,
    reanudaciones: 0,
    revisiones: 0,
    sinAvanzar: 0,
    situacion: 'en-marcha',
  };
}

/** Los tickets propios que esperan al dueño: la vuelta mira si GitHub ya fusionó su PR, para retirar su carril. */
export function propiosEnLaCola(estado: EstadoDelOrquestador): TicketPropio[] {
  return estado.tickets.filter(({ situacion }) => situacion === 'cola');
}

/** Los tickets propios que estaban en marcha cuando el orquestador se paró: se reanudan al arrancar. */
export function propiosEnMarcha(estado: EstadoDelOrquestador): TicketPropio[] {
  return estado.tickets.filter(({ situacion }) => situacion === 'en-marcha');
}

/** El texto del modo en seco: qué lanzaría, en qué orden, con qué modelo y con qué cuenta (o agy si no queda de Claude). */
export function textoEnSeco(
  plan: Lanzamientos,
  estado: EstadoDelOrquestador,
  {
    cuentas,
    ahora,
    usoAgy,
  }: { readonly cuentas: readonly string[]; readonly ahora: Date; readonly usoAgy?: UsoDeAgy | undefined },
): string {
  const cuenta = cuentasDisponibles(cuentas, estado.cuentas, { ahora })[0];
  const grupo = cuenta === undefined ? grupoDeAgy(usoAgy, ahora) : undefined;
  const destino = (ticket: Ticket): string => {
    const nivel = modeloInicial(ticket.modelo);
    if (cuenta !== undefined) return `${nivel}, esfuerzo high, cuenta ${cuenta}`;
    if (grupo !== undefined) return `agy (${modeloDeAgy(grupo, nivel)}, grupo ${NOMBRE_DEL_GRUPO[grupo]})`;
    return `${nivel}, esfuerzo high, cuenta ninguna disponible`;
  };
  const linea = (ticket: Ticket, i: number): string =>
    `  ${String(i + 1)}. ${ticket.id} (${ticket.fase}/${ticket.area}): ${destino(ticket)}`;
  return [
    `Cuentas de los hijos: ${cuentas.length === 0 ? 'ninguna' : cuentas.join(', ')}.`,
    `Lanzaría (${String(plan.lanzar.length)}):`,
    ...plan.lanzar.map(linea),
    ...(plan.porFase.length === 0
      ? []
      : [
          `Esperan a «make juguete» (su fase ya tiene carril; ${textoDelJuguete(estado)}):`,
          ...plan.porFase.map((ticket) => `  ${ticket.id} (${ticket.fase}/${ticket.area})`),
        ]),
    `Tickets propios: ${estado.tickets.length === 0 ? 'ninguno' : estado.tickets.map(({ id, situacion }) => `${id} (${situacion})`).join(', ')}.`,
  ].join('\n');
}

function modeloInicial(delTicket: Modelo | undefined): Modelo {
  return modeloDeLaMarcha(delTicket, { actual: undefined, sinAvanzar: 0 });
}

function textoDelJuguete({ juguete }: EstadoDelOrquestador): string {
  if (juguete === undefined) return 'sin pasar: supongo ✗';
  return `la última medida, sobre ${juguete.commit.slice(0, 7)}, dio ${juguete.ok ? '✓' : '✗'}`;
}
