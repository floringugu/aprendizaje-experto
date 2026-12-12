// Las órdenes de la conversación del día (docs/plan.md §6, «La cola del dueño»; el skill
// .claude/skills/orquestador/): «parte», «responder» y «vigilar». Ninguna escribe estado.json, que solo
// escribe el servicio: «responder» anota la respuesta en cola.jsonl, y el servicio reanuda al hijo
// cuando el ticket tiene todas sus entradas respondidas (orquestador.ts, pasarRespuestas).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';
import { leerDiario } from '../comun/diario-noche.ts';
import { estadoDeLosTickets, prsAbiertos, situacionDelRepositorio } from '../comun/estado-tickets.ts';
import type { Situacion } from '../comun/estado-tickets.ts';
import { traerOrigen } from '../comun/ramas.ts';
import {
  anotarEnLaCola,
  colaDe,
  entradasDesde,
  entradaQueSeResponde,
  leerCola,
  PASO_DE_LAS_RESPUESTAS_MS,
  textoDeLaEntrada,
} from './cola.ts';
import { abrirAlmacen, selloDeFecha } from './estado.ts';
import type { EstadoDelOrquestador } from './estado.ts';
import {
  cuotaDelStream,
  desdeCuando,
  gastoDelStream,
  listosNuevos,
  streamsDesde,
  textoDelParte,
  ultimoStreamDeCadaCuenta,
} from './parte.ts';
import type { CarrilDelParte, CuotaDeCuenta } from './parte.ts';
import { carpetaDeTokens, prsFusionadosDesde, servicioActivo, tokenDeGitHub, tokensDeLosHijos } from './procesos.ts';

/** Cada cuánto mira «vigilar» si ha entrado algo en la cola. */
const SONDEO_DE_LA_COLA_MS = 5000;

/** Un parte guardado en partes/<sello>.json. */
interface ParteGuardado {
  readonly fecha: string;
  /** Los tickets listos cuando se hizo, para saber cuáles han quedado listos después. */
  readonly listos: readonly string[];
  readonly texto: string;
}

function carpetaDePartes(carpeta: string): string {
  return path.join(carpeta, 'partes');
}

/** El último parte guardado; undefined si no hay ninguno o no se lee. */
function ultimoParte(carpeta: string): ParteGuardado | undefined {
  const partes = carpetaDePartes(carpeta);
  if (!existsSync(partes)) return undefined;
  const [ultimo] = readdirSync(partes)
    .filter((nombre) => nombre.endsWith('.json'))
    .toSorted()
    .toReversed();
  if (ultimo === undefined) return undefined;
  try {
    return JSON.parse(readFileSync(path.join(partes, ultimo), 'utf8')) as ParteGuardado;
  } catch {
    return undefined;
  }
}

function leerSiExiste(ruta: string): string {
  return existsSync(ruta) ? readFileSync(ruta, 'utf8') : '';
}

function carrilesDelParte(situacion: Situacion, estado: EstadoDelOrquestador): CarrilDelParte[] {
  return situacion.carriles.map(({ nombre, pr, commiteados }) => ({
    nombre,
    pr,
    commiteados: commiteados.length,
    propio: estado.tickets.find(({ id }) => id === nombre),
  }));
}

function cuotas(carpeta: string, estado: EstadoDelOrquestador): CuotaDeCuenta[] {
  const ultimos = ultimoStreamDeCadaCuenta(leerDiario(carpeta));
  const cuentas = [...new Set([...tokensDeLosHijos(carpetaDeTokens()).keys(), ...Object.keys(estado.cuentas)])];
  return cuentas.map((cuenta) => {
    const stream = ultimos.get(cuenta);
    return {
      cuenta,
      estado: estado.cuentas[cuenta],
      ventanas: stream === undefined ? {} : cuotaDelStream(leerSiExiste(stream)),
    };
  });
}

/**
 * gh con la cuenta de Claude, nunca con la del dueño que tenga por defecto: la de GH_TOKEN, que es la
 * suya (CLAUDE.md), o, si no está, la del llavero, como el servicio.
 */
function ghConLaCuentaDeClaude(): boolean {
  if ((process.env['GH_TOKEN'] ?? '') !== '') return true;
  const token = tokenDeGitHub();
  if (token === undefined) {
    console.error('gh no tiene el token de floringugu757-lgtm: gh auth login con esa cuenta.');
    return false;
  }
  process.env['GH_TOKEN'] = token;
  return true;
}

/** «parte [--en-seco]»: calcula el parte, lo imprime y, salvo en seco, lo guarda en partes/. */
export function ordenParte({
  principal,
  carpeta,
  enSeco,
}: {
  principal: string;
  carpeta: string;
  enSeco: boolean;
}): number {
  if (!ghConLaCuentaDeClaude()) return 1;
  const ahora = new Date();
  const anterior = ultimoParte(carpeta);
  const desde = desdeCuando(anterior?.fecha, ahora);
  const problema = traerOrigen(principal);
  if (problema !== undefined) console.log(`Sigo con lo último que se trajo de origin. ${problema}`);
  const situacion = situacionDelRepositorio(principal, prsAbiertos(principal));
  const estado = abrirAlmacen(carpeta, false).leer();
  const listos = estadoDeLosTickets(situacion).flatMap(({ ticket, estado: { tipo } }) =>
    tipo === 'listo' ? [ticket.id] : [],
  );
  const fusionados = prsFusionadosDesde(principal, desde);
  if (fusionados === undefined) console.log('gh no ha podido listar los PR fusionados.');
  const texto = textoDelParte({
    ahora,
    desde,
    fusionados: fusionados ?? [],
    carriles: carrilesDelParte(situacion, estado),
    listos: listosNuevos(listos, anterior?.listos),
    pendientes: colaDe(leerCola(carpeta)).pendientes,
    gastos: streamsDesde(leerDiario(carpeta), desde).map(({ ticket, stream }) => ({
      ticket,
      usd: gastoDelStream(leerSiExiste(stream)),
    })),
    cuotas: cuotas(carpeta, estado),
  });
  console.log(texto);
  if (!enSeco) guardarElParte(carpeta, { fecha: ahora.toISOString(), listos, texto });
  return 0;
}

function guardarElParte(carpeta: string, parte: ParteGuardado): void {
  const partes = carpetaDePartes(carpeta);
  mkdirSync(partes, { recursive: true });
  writeFileSync(
    path.join(partes, `${selloDeFecha(new Date(parte.fecha))}.json`),
    `${JSON.stringify(parte, undefined, 2)}\n`,
  );
}

/**
 * «responder <ticket> <texto>»: anota la respuesta a la entrada más antigua del ticket sin responder.
 * La reanudación del hijo es cosa del servicio, cuando el ticket ya no tiene ninguna sin responder.
 */
export function ordenResponder({ carpeta, ticket, texto }: { carpeta: string; ticket: string; texto: string }): number {
  const cola = colaDe(leerCola(carpeta));
  const entrada = entradaQueSeResponde(cola, ticket);
  if (entrada === undefined) {
    console.error(`${ticket} no tiene nada sin responder en la cola.`);
    return 1;
  }
  anotarEnLaCola(carpeta, { tipo: 'respuesta', id: entrada.id, ticket, texto });
  const quedan = cola.pendientes.filter((otra) => otra.ticket === ticket && otra !== entrada).length;
  console.log(
    quedan > 0
      ? `Respuesta anotada a ${entrada.id}. A ${ticket} le quedan ${String(quedan)} por responder; el hijo sigue cuando las respondas todas.`
      : `Respuesta anotada a ${entrada.id}. El orquestador reanuda a ${ticket} en ${String(PASO_DE_LAS_RESPUESTAS_MS / 1000)} segundos como mucho.`,
  );
  if (!servicioActivo())
    console.log('Aviso: el servicio del orquestador no está en marcha; el hijo seguirá cuando arranque.');
  return 0;
}

/** «vigilar»: imprime cada entrada que entra en la cola desde que arranca; no termina. */
export async function ordenVigilar(carpeta: string): Promise<number> {
  let vistas = leerCola(carpeta).length;
  for (;;) {
    await esperar(SONDEO_DE_LA_COLA_MS);
    const lineas = leerCola(carpeta);
    for (const entrada of entradasDesde(lineas, vistas)) console.log(textoDeLaEntrada(entrada, new Date()));
    vistas = lineas.length;
  }
}
