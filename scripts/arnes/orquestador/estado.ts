// El estado del orquestador, en su carpeta (carpetaDelOrquestador, en comun/diario-noche.ts), fuera
// del repositorio: estado.json (los tickets que lleva, las cuentas, la última medida de «make
// juguete» y los tickets cuyo carril no se pudo abrir), cola.jsonl (lo que espera al dueño, cola.ts),
// los streams de las sesiones en streams/ y los partes en partes/ (parte.ts). Con él, el orquestador sabe tras reiniciarse qué carriles abrió
// él: los demás no los toca.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Fase } from '../comun/fases.ts';
import type { Modelo } from '../comun/tickets.ts';
import { anotarEnLaCola, leerCola, siguienteId } from './cola.ts';
import type { EntradaDeLaCola, LineaDeLaCola, SucesoDeLaCola } from './cola.ts';
import type { EstadoDeCuenta, EstadosDeCuentas } from './cuentas.ts';

/** Un ticket cuyo carril abrió el orquestador. */
export interface TicketPropio {
  readonly id: string;
  readonly fase: Fase;
  /** El modelo de su última sesión. */
  readonly modelo: Modelo;
  /** El session_id de su última sesión, para «--resume». */
  readonly sesion?: string;
  /** La cuenta de su última sesión. */
  readonly cuenta?: string;
  readonly relevos: number;
  readonly reanudaciones: number;
  /** Las veces que se le ha pedido lo que le falta a la revisión de su PR. */
  readonly revisiones: number;
  /** Relevos seguidos sin commits nuevos en la rama del carril. */
  readonly sinAvanzar: number;
  /** «en-marcha»: el orquestador lo lleva; «cola»: espera al dueño, con su carril abierto. */
  readonly situacion: 'en-marcha' | 'cola';
  readonly motivo?: string;
}

export interface EstadoDelOrquestador {
  readonly tickets: readonly TicketPropio[];
  readonly cuentas: EstadosDeCuentas;
  /** La última medida de «make juguete»: el commit de origin/main y si acabó con ✓. */
  readonly juguete?: { readonly commit: string; readonly ok: boolean };
  /** Tickets cuyo carril no se pudo abrir, con el commit de origin/main de entonces: no se reintentan hasta que cambie. */
  readonly vetados: Readonly<Record<string, string>>;
}

export const ESTADO_VACIO: EstadoDelOrquestador = { tickets: [], cuentas: {}, vetados: {} };

/** El ticket `id` con `cambio` aplicado; los demás, igual. */
export function conTicket(
  estado: EstadoDelOrquestador,
  id: string,
  cambio: (ticket: TicketPropio) => TicketPropio,
): EstadoDelOrquestador {
  return { ...estado, tickets: estado.tickets.map((ticket) => (ticket.id === id ? cambio(ticket) : ticket)) };
}

/** El ticket propio `id`; undefined si no es del orquestador. */
export function ticketPropio(estado: EstadoDelOrquestador, id: string): TicketPropio | undefined {
  return estado.tickets.find((ticket) => ticket.id === id);
}

export function sinTicket(estado: EstadoDelOrquestador, id: string): EstadoDelOrquestador {
  return { ...estado, tickets: estado.tickets.filter((ticket) => ticket.id !== id) };
}

export function conCuenta(estado: EstadoDelOrquestador, cuenta: string, valor: EstadoDeCuenta): EstadoDelOrquestador {
  return { ...estado, cuentas: { ...estado.cuentas, [cuenta]: valor } };
}

/** El estado en memoria y, salvo en seco, en estado.json, que se reescribe en cada cambio. */
export interface Almacen {
  readonly carpeta: string;
  leer: () => EstadoDelOrquestador;
  cambiar: (cambio: (estado: EstadoDelOrquestador) => EstadoDelOrquestador) => void;
  /** Mete una entrada en la cola del dueño (cola.jsonl), con el id siguiente. */
  entrar: (entrada: Omit<EntradaDeLaCola, 'tipo' | 'id' | 'fecha'>) => void;
  /** Anota otro suceso en la cola: que se pasaron las respuestas o que se retiró el carril. */
  anotarEnLaCola: (suceso: SucesoDeLaCola) => void;
  leerLaCola: () => LineaDeLaCola[];
  /** La ruta del stream de una sesión nueva del ticket. */
  rutaDelStream: (ticket: string) => string;
}

/**
 * Lee estado.json de `carpeta`. Si no se puede leer, empieza vacío y aparta el fichero roto como
 * estado.json.roto, para mirarlo. `escribir: false` (en seco) no escribe nada en disco.
 */
export function abrirAlmacen(carpeta: string, escribir: boolean): Almacen {
  const ruta = path.join(carpeta, 'estado.json');
  if (escribir) mkdirSync(path.join(carpeta, 'streams'), { recursive: true });
  let estado = leerEstado(ruta, escribir);
  return {
    carpeta,
    leer: () => estado,
    cambiar: (cambio) => {
      estado = cambio(estado);
      if (escribir) writeFileSync(ruta, `${JSON.stringify(estado, undefined, 2)}\n`);
    },
    entrar: (entrada) => {
      if (escribir) anotarEnLaCola(carpeta, { tipo: 'entra', id: siguienteId(leerCola(carpeta)), ...entrada });
    },
    anotarEnLaCola: (suceso) => {
      if (escribir) anotarEnLaCola(carpeta, suceso);
    },
    leerLaCola: () => leerCola(carpeta),
    rutaDelStream: (ticket) => {
      return path.join(carpeta, 'streams', `${ticket}-${selloDeFecha(new Date())}.tsv`);
    },
  };
}

/** La fecha como sello para el nombre de un fichero: 20261212T001500. */
export function selloDeFecha(fecha: Date): string {
  return fecha.toISOString().replaceAll(/[-:]|\.\d+Z$/g, '');
}

function leerEstado(ruta: string, apartarSiEstaRoto: boolean): EstadoDelOrquestador {
  if (!existsSync(ruta)) return ESTADO_VACIO;
  try {
    const valor = JSON.parse(readFileSync(ruta, 'utf8')) as Partial<EstadoDelOrquestador>;
    if (!Array.isArray(valor.tickets)) throw new Error('sin «tickets»');
    // Los tickets de antes del ticket arnes-orquestador-revision no traen «revisiones».
    const tickets = (valor.tickets as (Omit<TicketPropio, 'revisiones'> & { revisiones?: number })[]).map((ticket) => ({
      ...ticket,
      revisiones: ticket.revisiones ?? 0,
    }));
    return { ...ESTADO_VACIO, ...valor, tickets };
  } catch (error) {
    console.error(`No se puede leer ${ruta} (${String(error)}): empiezo vacío.`);
    if (apartarSiEstaRoto) renameSync(ruta, `${ruta}.roto`);
    return ESTADO_VACIO;
  }
}
