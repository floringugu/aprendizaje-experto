// El orquestador (docs/plan.md §6, «El orquestador»): un programa siempre encendido, servicio de
// usuario de systemd, que lleva los tickets listos de origin/main hasta su PR fusionado sin una
// conversación que lo vigile. Cada 5 minutos trae origin, retira los carriles propios cuyo PR ya está
// fusionado y abre y lanza los tickets listos que elige vuelta.ts; cada ticket lleva su marcha
// (orquestador/marcha.ts), a la vez que los demás. Solo toca los carriles que abrió él, que apunta en
// su estado (orquestador/estado.ts); al arrancar, reanuda los que estaban en marcha.
//
//   node scripts/arnes/orquestador.ts             la marcha de verdad (lo lanza el servicio)
//   node scripts/arnes/orquestador.ts --en-seco   qué lanzaría ahora, sin abrir ni escribir nada
//   node scripts/arnes/orquestador.ts instalar    escribe el servicio y lo (re)arranca
import type { ChildProcess } from 'node:child_process';
import { setTimeout as esperar } from 'node:timers/promises';
import { carpetaPrincipal } from './comun/checkout.ts';
import { anotarEnElDiario, carpetaDelOrquestador } from './comun/diario-noche.ts';
import { prsAbiertos, situacionDelRepositorio } from './comun/estado-tickets.ts';
import type { Situacion } from './comun/estado-tickets.ts';
import { traerOrigen } from './comun/ramas.ts';
import { RAIZ } from './comun/raiz.ts';
import type { Ticket } from './comun/tickets.ts';
import { abrirWorktree, directorioDeWorktree } from './comun/worktrees.ts';
import { abrirAlmacen, conTicket } from './orquestador/estado.ts';
import { llevarTicket, retirar } from './orquestador/marcha.ts';
import type { Contexto } from './orquestador/marcha.ts';
import {
  carpetaDeTokens,
  commitDeOrigen,
  leerBateria,
  llegadas,
  medirJuguete,
  prActual,
  tokenDeGitHub,
  tokensDeLosHijos,
} from './orquestador/procesos.ts';
import { politicaDeBateria } from './orquestador/seleccion.ts';
import { instalarServicio } from './orquestador/servicio.ts';
import {
  planDeLaVuelta,
  propiosEnLaCola,
  propiosEnMarcha,
  textoEnSeco,
  ticketRecienAbierto,
} from './orquestador/vuelta.ts';

const PRINCIPAL = carpetaPrincipal(RAIZ);
const VUELTA = 5 * 60 * 1000;

function decir(texto: string): void {
  console.log(`${new Date().toLocaleTimeString('es-ES')} ${texto}`);
}

function situacionDeAhora(): Situacion {
  const problema = traerOrigen(PRINCIPAL);
  if (problema !== undefined) decir(`Sigo con lo último que se trajo de origin. ${problema}`);
  return situacionDelRepositorio(PRINCIPAL, prsAbiertos(PRINCIPAL));
}

/** Lo que dura mientras el orquestador está en marcha, además del contexto de las marchas. */
interface Marcha {
  readonly contexto: Contexto;
  /** Los tickets cuya marcha corre en este proceso. */
  readonly enMarcha: Set<string>;
  bateria: ReturnType<typeof politicaDeBateria>;
  midiendoJuguete: boolean;
}

/** Arranca la marcha del ticket propio `id`; si falla, el ticket queda en la cola con el error. */
function arrancar(marcha: Marcha, id: string, ticket: Ticket | undefined): void {
  if (marcha.enMarcha.has(id)) return;
  marcha.enMarcha.add(id);
  const { almacen } = marcha.contexto;
  llevarTicket(marcha.contexto, id, ticket?.modelo)
    .catch((error: unknown) => {
      const motivo = `la marcha del orquestador falló: ${String(error)}`;
      almacen.cambiar((estado) => conTicket(estado, id, (propio) => ({ ...propio, situacion: 'cola', motivo })));
      almacen.aLaCola(id, motivo);
      decir(`${id}: ${motivo}`);
    })
    .finally(() => marcha.enMarcha.delete(id));
}

/** Abre el carril del ticket y lo lanza. Si no se abre, no se reintenta hasta que origin/main cambie. */
function abrirYLanzar(marcha: Marcha, ticket: Ticket, commit: string): void {
  const { almacen } = marcha.contexto;
  const abierto = abrirWorktree(PRINCIPAL, { nombre: ticket.id, fase: undefined, area: undefined });
  if (!abierto.ok) {
    const texto = `No se ha podido abrir su carril: ${abierto.mensajes.join(' ')}`;
    almacen.cambiar((estado) => ({ ...estado, vetados: { ...estado.vetados, [ticket.id]: commit } }));
    anotarEnElDiario(almacen.carpeta, { tipo: 'aviso', ticket: ticket.id, texto });
    decir(`${ticket.id}: ${texto}`);
    return;
  }
  almacen.cambiar((estado) => ({ ...estado, tickets: [...estado.tickets, ticketRecienAbierto(ticket)] }));
  arrancar(marcha, ticket.id, ticket);
}

/** Retira el carril de los tickets propios de la cola cuyo PR ha fusionado GitHub (el dueño, por ejemplo). */
function retirarFusionados(marcha: Marcha): void {
  for (const { id } of propiosEnLaCola(marcha.contexto.almacen.leer())) {
    const pr = prActual(directorioDeWorktree(PRINCIPAL, id));
    if (pr?.estado === 'fusionado') retirar(marcha.contexto, id, pr.numero);
  }
}

/** Mide «make juguete» sobre `commit`, en segundo plano, si no está medido ni midiéndose. */
function medirElJuguete(marcha: Marcha, commit: string): void {
  const { almacen } = marcha.contexto;
  if (marcha.midiendoJuguete || almacen.leer().juguete?.commit === commit) return;
  marcha.midiendoJuguete = true;
  decir('Mido make juguete: hay tickets que esperan porque su fase ya tiene carril.');
  void medirJuguete(PRINCIPAL)
    .then((ok) => {
      almacen.cambiar((estado) => ({ ...estado, juguete: { commit, ok } }));
    })
    .finally(() => {
      marcha.midiendoJuguete = false;
    });
}

/** Una vuelta: batería, retirar lo fusionado y lanzar lo que toque. */
function vuelta(marcha: Marcha): void {
  marcha.bateria = politicaDeBateria(leerBateria());
  if (marcha.bateria === 'parar') {
    if (marcha.contexto.procesos.size > 0) decir('Batería al 15 % o menos: paro las sesiones.');
    for (const proceso of marcha.contexto.procesos) proceso.kill('SIGTERM');
    return;
  }
  const situacion = situacionDeAhora();
  retirarFusionados(marcha);
  if (marcha.bateria === 'sin-nuevos') return;
  const commit = commitDeOrigen(PRINCIPAL);
  const plan = planDeLaVuelta(situacion, marcha.contexto.almacen.leer(), { commit, llegadas: llegadas(PRINCIPAL) });
  if (plan.porFase.length > 0) medirElJuguete(marcha, commit);
  for (const ticket of plan.lanzar) abrirYLanzar(marcha, ticket, commit);
}

/** Anota el inicio, apunta el final si systemd lo para y reanuda los tickets propios que estaban en marcha. */
function alArrancar(marcha: Marcha): void {
  const { almacen, tokens } = marcha.contexto;
  process.on('SIGTERM', () => {
    anotarEnElDiario(almacen.carpeta, { tipo: 'fin', motivo: 'systemd lo ha parado' });
    process.exit(0);
  });
  anotarEnElDiario(almacen.carpeta, { tipo: 'inicio' });
  decir(`Orquestador en marcha, con las cuentas ${[...tokens.keys()].join(', ') || '(ninguna)'}.`);
  const { tickets } = situacionDeAhora();
  for (const { id } of propiosEnMarcha(almacen.leer())) {
    arrancar(
      marcha,
      id,
      tickets.find((ticket) => ticket.id === id),
    );
  }
}

async function enMarcha(): Promise<number> {
  const token = tokenDeGitHub();
  if (token === undefined) {
    console.error('gh no tiene el token de floringugu757-lgtm: gh auth login con esa cuenta.');
    return 1;
  }
  process.env['GH_TOKEN'] = token;
  const almacen = abrirAlmacen(carpetaDelOrquestador(), true);
  const procesos = new Set<ChildProcess>();
  const marcha: Marcha = {
    contexto: {
      principal: PRINCIPAL,
      almacen,
      tokens: tokensDeLosHijos(carpetaDeTokens()),
      procesos,
      hayQueParar: () => marcha.bateria === 'parar',
      decir,
    },
    enMarcha: new Set(),
    bateria: 'normal',
    midiendoJuguete: false,
  };
  alArrancar(marcha);
  for (;;) {
    try {
      vuelta(marcha);
    } catch (error) {
      decir(`La vuelta ha fallado: ${String(error)}`);
    }
    await esperar(VUELTA);
  }
}

/** Qué lanzaría ahora, con el origin/main real, sin abrir carriles ni escribir el estado. */
function enSeco(): number {
  const situacion = situacionDeAhora();
  const estado = abrirAlmacen(carpetaDelOrquestador(), false).leer();
  const plan = planDeLaVuelta(situacion, estado, { commit: commitDeOrigen(PRINCIPAL), llegadas: llegadas(PRINCIPAL) });
  const cuentas = [...tokensDeLosHijos(carpetaDeTokens()).keys()];
  console.log(
    `En seco, con origin/main en ${commitDeOrigen(PRINCIPAL).slice(0, 7)}; batería: ${politicaDeBateria(leerBateria())}.`,
  );
  console.log(textoEnSeco(plan, estado, { cuentas, ahora: new Date() }));
  return 0;
}

async function principal(): Promise<number> {
  const [orden = ''] = process.argv.slice(2);
  if (orden === 'instalar') {
    return instalarServicio({ principal: PRINCIPAL, node: process.execPath, path: process.env['PATH'] ?? '' });
  }
  if (orden === '--en-seco') return enSeco();
  if (orden !== '') {
    console.error('Uso: node scripts/arnes/orquestador.ts [--en-seco | instalar]');
    return 1;
  }
  if (process.env['CLAUDECODE'] !== undefined) {
    console.error(
      'El orquestador lo lanza su servicio (make orquestador-instalar), no Claude Code; en seco, sí: make orquestador EN_SECO=1.',
    );
    return 1;
  }
  return enMarcha();
}

process.exitCode = await principal();
