// La marcha de un ticket (docs/plan.md §6, «El orquestador»): lanza «claude -p» en su carril con una
// cuenta que responda, y cuando la sesión termina aplica las reglas de parada (reglas-de-parada.ts):
// otra sesión, reanudar, otra cuenta o esperar al reinicio del límite, dejar el ticket en la cola del
// dueño o, si GitHub ha fusionado su PR, retirar el carril. Cada ticket lleva su marcha, a la vez que
// los demás.
import { setTimeout as esperar } from 'node:timers/promises';
import { leerRegistro } from '../comun/registro-stop.ts';
import type { Modelo } from '../comun/tickets.ts';
import { directorioDeWorktree, retirarWorktree } from '../comun/worktrees.ts';
import { agotada, cuentasDisponibles, entornoDelHijo, sinCuentaDisponible } from './cuentas.ts';
import { conCuenta, conTicket, sinTicket, ticketPropio } from './estado.ts';
import type { TicketPropio } from './estado.ts';
import { anotar } from './contexto.ts';
import type { Contexto } from './contexto.ts';
import { RAMA_DE_ORIGEN } from '../comun/ramas.ts';
import {
  cabeza,
  cambiosDelPr,
  fusionAutomatica,
  lanzarClaude,
  prActual,
  prDelCarril,
  sondear,
  transcriptsDelCarril,
} from './procesos.ts';
import { esParadaDeSesion, hayQueQuitarLaFusion, queHacer, SIN_ACTIVAR_LA_FUSION } from './reglas-de-parada.ts';
import type { AccionFinal, PrDelCarril } from './reglas-de-parada.ts';
import type { Clase } from './cola.ts';
import { estadoTrasElRelevo } from './estado-del-relevo.ts';
import { dudasDelCarril } from './carril.ts';
import { meterLasDudas } from './dudas.ts';
import { faltasDeLaRevision, leerLaSesion } from './revision.ts';
import { modeloDeLaMarcha } from './seleccion.ts';
import type { Fallo, LecturaDelStream } from './stream.ts';

const MINUTO = 60 * 1000;
/** Cuánto se espera para volver a probar las cuentas cuando ninguna responde por otra cosa que el límite. */
const PAUSA_SIN_RESPUESTA = 5 * MINUTO;
/** Tras esto sin ninguna cuenta que responda, el ticket va a la cola del dueño. */
const SIN_CUENTA_A_LA_COLA = 24 * 60 * MINUTO;

// La frase de la prueba de humo del 14-11-2026, la de los hijos del 04 al 11-12-2026; desde el ticket
// arnes-orquestador-revision, sin la fusión automática: la activa el orquestador cuando ve la revisión
// del PR (revision.ts); y desde arnes-orquestador-cola, las decisiones del dueño, como dudas del
// ticket (CLAUDE.md, «Dudas»), que el orquestador lleva a su cola (dudas.ts).
export const PETICION =
  `Haz el ticket de este carril hasta abrir su PR, ${SIN_ACTIVAR_LA_FUSION} cuando ve tus revisores ` +
  'y, si cambias pantallas, tus capturas de agent-browser. No hay ' +
  'nadie delante: no preguntes; si necesitas una decisión del dueño, escríbela como duda en tu ticket, ' +
  'commitea y sigue con lo que no dependa de ella; si no queda nada, termina: el orquestador se la ' +
  'pregunta al dueño y te reanuda con su respuesta.';
export const TRAS_EL_LIMITE = 'La sesión se cortó por el límite de la cuenta. Sigue con el encargo donde lo dejaste.';
const TRAS_LA_CUENTA = 'La sesión se cortó por un fallo de la cuenta. Sigue con el encargo donde lo dejaste.';

/**
 * La sesión que toca: una nueva, que empieza por leer el carril, o la misma, reanudada con una frase.
 * Una nueva puede llevar un `anexo` tras la petición: lo calcula siempre `conElEstadoDelRelevo` al lanzarla, no las reglas, y descarta el que ya trajera.
 */
export type Siguiente =
  | { readonly tipo: 'nueva'; readonly anexo?: string | undefined }
  | { readonly tipo: 'reanudar'; readonly frase: string };

function propio(contexto: Contexto, id: string): TicketPropio | undefined {
  return ticketPropio(contexto.almacen.leer(), id);
}

/**
 * Lleva el ticket `id`, cuyo carril abrió el orquestador, hasta que queda hecho o en la cola.
 * `delTicket` es su campo «modelo», si lo tiene; `primera`, la sesión con que empieza (tras tus
 * respuestas, por ejemplo). Sin ella, una nueva o, si ya tenía, la misma con «sigue».
 */
export async function llevarTicket(
  contexto: Contexto,
  id: string,
  { delTicket, primera }: { readonly delTicket: Modelo | undefined; readonly primera?: Siguiente },
): Promise<void> {
  const directorio = directorioDeWorktree(contexto.principal, id);
  let siguiente: Siguiente =
    primera ?? (propio(contexto, id)?.sesion === undefined ? { tipo: 'nueva' } : reanudar('sigue'));
  for (;;) {
    while (contexto.hayQueParar()) await esperar(PAUSA_SIN_RESPUESTA);
    const cuenta = await elegirCuenta(contexto, id);
    if (cuenta === undefined) return;
    const antes = cabeza(directorio);
    const lectura = await lanzarSesion(contexto, { id, cuenta, delTicket, siguiente });
    if (contexto.hayQueParar()) {
      siguiente = reanudar('sigue');
      continue;
    }
    const accion = await alTerminar(contexto, id, lectura);
    const proxima = await aplicar(contexto, { id, cuenta, accion, avanzo: cabeza(directorio) !== antes });
    if (proxima === undefined) return;
    siguiente = proxima;
  }
}

export function reanudar(frase: string): Siguiente {
  return { tipo: 'reanudar', frase };
}

// ---------------------------------------------------------------------------
// La cuenta
// ---------------------------------------------------------------------------

/**
 * Una cuenta que responde a la sonda, empezando por la de la última sesión del ticket. Sin ninguna,
 * espera a que la primera agotada se reinicie; si todas están caídas o no responde ninguna en
 * SIN_CUENTA_A_LA_COLA, deja el ticket en la cola y devuelve undefined.
 */
async function elegirCuenta(contexto: Contexto, id: string): Promise<string | undefined> {
  const directorio = directorioDeWorktree(contexto.principal, id);
  const limite = Date.now() + SIN_CUENTA_A_LA_COLA;
  for (;;) {
    if (Date.now() >= limite) {
      aLaCola(contexto, id, { motivo: 'ninguna cuenta de los hijos ha respondido en 24 h' });
      return undefined;
    }
    const libres = disponibles(contexto, propio(contexto, id)?.cuenta);
    for (const cuenta of libres) {
      const { fallo } = await sondear(contexto.tokens.get(cuenta) ?? '', directorio);
      if (fallo === undefined) return cuenta;
      marcarCuenta(contexto, { id, cuenta, fallo });
    }
    if (disponibles(contexto, undefined).length > 0) {
      contexto.decir(`${id}: ninguna cuenta responde a la sonda; lo vuelvo a probar en 5 minutos.`);
      await esperar(PAUSA_SIN_RESPUESTA);
      continue;
    }
    const sin = sinCuentaDisponible([...contexto.tokens.keys()], contexto.almacen.leer().cuentas);
    if (sin.tipo === 'sin-cuentas') {
      aLaCola(contexto, id, { motivo: 'no queda ninguna cuenta de los hijos que funcione' });
      return undefined;
    }
    contexto.decir(`${id}: todas las cuentas agotadas; espero hasta las ${sin.hasta.toLocaleTimeString('es-ES')}.`);
    await esperar(Math.min(Math.max(0, sin.hasta.getTime() - Date.now()) + MINUTO, Math.max(0, limite - Date.now())));
  }
}

function disponibles(contexto: Contexto, preferida: string | undefined): string[] {
  const { cuentas } = contexto.almacen.leer();
  return cuentasDisponibles([...contexto.tokens.keys()], cuentas, { ahora: new Date(), preferida });
}

/** Apunta que la cuenta está agotada o caída. Una caída se avisa en el diario, y el parte la enseña. Otro error no la marca. */
function marcarCuenta(
  contexto: Contexto,
  { id, cuenta, fallo }: { readonly id: string; readonly cuenta: string; readonly fallo: Fallo },
): void {
  if (fallo.tipo === 'limite') {
    contexto.almacen.cambiar((estado) => conCuenta(estado, cuenta, agotada(fallo.reinicio, new Date())));
    contexto.decir(`La cuenta ${cuenta} ha llegado a su límite.`);
  }
  if (fallo.tipo === 'cuenta') {
    contexto.almacen.cambiar((estado) => conCuenta(estado, cuenta, { caida: fallo.texto }));
    const motivo = `la cuenta ${cuenta} falla y la salto hasta que la arregles: ${fallo.texto}`;
    anotar(contexto, { tipo: 'aviso', ticket: id, texto: motivo });
  }
}

// ---------------------------------------------------------------------------
// La sesión
// ---------------------------------------------------------------------------

interface PeticionDeSesion {
  readonly id: string;
  readonly cuenta: string;
  readonly delTicket: Modelo | undefined;
  readonly siguiente: Siguiente;
}

/** Los argumentos de «claude»: la petición (con su anexo) o la reanudación, el modelo, esfuerzo high y el modo auto. */
export function argumentosDeLaSesion(siguiente: Siguiente, sesion: string | undefined, modelo: Modelo): string[] {
  const conLaPeticion = (texto: string | undefined): string =>
    texto === undefined ? PETICION : `${PETICION}\n\n${texto}`;
  if (siguiente.tipo === 'nueva') return ['-p', conLaPeticion(siguiente.anexo), ...resto(modelo)];
  // Sin sesión que reanudar, la frase va tras la petición: así no se pierde una respuesta del dueño.
  if (sesion === undefined) return ['-p', conLaPeticion(siguiente.frase), ...resto(modelo)];
  return ['-p', siguiente.frase, '--resume', sesion, ...resto(modelo)];
}

function resto(modelo: Modelo): string[] {
  return ['--model', modelo, '--effort', 'high', '--permission-mode', 'auto'];
}

/** Una sesión nueva lleva el estado del carril tras un relevo (si hay nota); una reanudación queda como está. */
export function conElEstadoDelRelevo(siguiente: Siguiente, directorio: string): Siguiente {
  return siguiente.tipo === 'nueva' ? { tipo: 'nueva', anexo: estadoTrasElRelevo(directorio) } : siguiente;
}

async function lanzarSesion(
  contexto: Contexto,
  { id, cuenta, delTicket, siguiente }: PeticionDeSesion,
): Promise<LecturaDelStream> {
  const actual = propio(contexto, id);
  const modelo = modeloDeLaMarcha(delTicket, { actual: actual?.modelo, sinAvanzar: actual?.sinAvanzar ?? 0 });
  const sesion = siguiente.tipo === 'reanudar' ? actual?.sesion : undefined;
  const stream = contexto.almacen.rutaDelStream(id);
  contexto.almacen.cambiar((estado) => conTicket(estado, id, (ticket) => ({ ...ticket, modelo, cuenta })));
  anotar(contexto, { tipo: 'sesion', ticket: id, stream, reanudada: sesion !== undefined, modelo, cuenta });
  contexto.decir(`${id}: ${sesion === undefined ? 'sesión nueva' : 'reanudo la sesión'} (${modelo}, ${cuenta}).`);
  const directorio = directorioDeWorktree(contexto.principal, id);
  // El estado se lee aquí, justo antes de lanzar: esperar una cuenta puede llevar horas y lo leído antes quedaría rancio.
  const conAnexo = conElEstadoDelRelevo(siguiente, directorio);
  const lanzamiento = {
    directorio,
    argumentos: argumentosDeLaSesion(conAnexo, sesion, modelo),
    entorno: entornoDelHijo(process.env, contexto.tokens.get(cuenta) ?? ''),
    stream,
  };
  return lanzarClaude(
    lanzamiento,
    (visto) => {
      contexto.almacen.cambiar((estado) => conTicket(estado, id, (ticket) => ({ ...ticket, sesion: visto })));
    },
    contexto.procesos,
  );
}

/**
 * Reúne lo que se sabe de la sesión que acaba de terminar y aplica las reglas hasta una acción final:
 * si la revisión del PR está completa, activa su fusión automática y espera a GitHub, y vuelve a mirar.
 * Si el ticket vuelve al hijo con la fusión automática activada, se la quita.
 */
async function alTerminar(contexto: Contexto, id: string, { sesion, fallo }: LecturaDelStream): Promise<AccionFinal> {
  const directorio = directorioDeWorktree(contexto.principal, id);
  // Los hooks del carril son los de la carpeta principal, y anotan en su registro (docs/plan.md §5).
  const paradas = leerRegistro(contexto.principal).filter((parada) => parada.sesion === sesion);
  const parada = paradas.map(({ resultado }) => resultado).findLast(esParadaDeSesion);
  const { relevos = 0, reanudaciones = 0, revisiones = 0 } = propio(contexto, id) ?? {};
  let pr = prActual(directorio);
  let esperado = false;
  let activada = false;
  for (;;) {
    const faltas = faltasDelCarril(directorio, pr);
    const dudas = dudasDelCarril(directorio, id);
    const accion = queHacer({ parada, pr, fallo, dudas, faltas, esperado, relevos, reanudaciones, revisiones });
    if (accion.tipo === 'esperar') {
      pr = await prDelCarril(directorio);
      esperado = true;
      continue;
    }
    anotar(contexto, { tipo: 'decision', ticket: id, accion });
    if (accion.tipo !== 'fusionar') {
      quitarLaFusionSiHaceFalta(contexto, { id, directorio, accion, pr });
      return accion;
    }
    const motivo = activada
      ? `GitHub no muestra la fusión automática del PR #${String(accion.pr)} tras activarla`
      : activarLaFusion(directorio, accion.pr);
    if (motivo !== undefined) {
      const enLaCola: AccionFinal = { tipo: 'cola', motivo };
      anotar(contexto, { tipo: 'decision', ticket: id, accion: enLaCola });
      return enLaCola;
    }
    activada = true;
    pr = prActual(directorio);
  }
}

/** Lo que le falta a la revisión del PR abierto del carril (revision.ts), con sus commits y sus transcripts. */
function faltasDelCarril(directorio: string, pr: PrDelCarril | undefined): string[] {
  if (pr?.estado !== 'abierto') return [];
  const cambios = cambiosDelPr(directorio, { base: RAMA_DE_ORIGEN, cabeza: 'HEAD' });
  return faltasDeLaRevision(cambios, leerLaSesion(transcriptsDelCarril(directorio)));
}

/** Activa la fusión automática del PR; si gh falla, devuelve el motivo para la cola. */
function activarLaFusion(directorio: string, pr: number): string | undefined {
  const { ok, texto } = fusionAutomatica(directorio, { pr, activar: true });
  return ok ? undefined : `no se pudo activar la fusión automática del PR #${String(pr)}: ${texto}`;
}

interface AlVolver {
  readonly id: string;
  readonly directorio: string;
  readonly accion: AccionFinal;
  readonly pr: PrDelCarril | undefined;
}

/** Si el ticket vuelve al hijo con la fusión automática activada, se la quita: así no se fusiona sin revisar lo nuevo. */
function quitarLaFusionSiHaceFalta(contexto: Contexto, al: AlVolver): void {
  const { id, directorio, accion, pr } = al;
  if (pr === undefined || !hayQueQuitarLaFusion(accion, pr)) return;
  const { ok, texto } = fusionAutomatica(directorio, { pr: pr.numero, activar: false });
  if (!ok) {
    anotar(contexto, {
      tipo: 'aviso',
      ticket: id,
      texto: `no se pudo quitar la fusión automática del PR #${String(pr.numero)}: ${texto}`,
    });
  }
}

// ---------------------------------------------------------------------------
// Lo que deciden las reglas
// ---------------------------------------------------------------------------

export interface Decidido {
  readonly id: string;
  readonly cuenta: string;
  readonly accion: AccionFinal;
  /** ¿Tiene la rama del carril commits nuevos tras la sesión? */
  readonly avanzo: boolean;
}

/** Aplica la acción y devuelve la sesión siguiente; undefined si el ticket queda hecho o en la cola. */
export async function aplicar(
  contexto: Contexto,
  { id, cuenta, accion, avanzo }: Decidido,
): Promise<Siguiente | undefined> {
  const cambiar = (cambio: (ticket: TicketPropio) => TicketPropio): void => {
    contexto.almacen.cambiar((estado) => conTicket(estado, id, cambio));
  };
  switch (accion.tipo) {
    case 'hecho':
      retirar(contexto, id, accion.pr);
      return undefined;
    case 'cola':
      aLaCola(contexto, id, { motivo: accion.motivo });
      return undefined;
    case 'visto-bueno':
      aLaCola(contexto, id, { motivo: `el PR #${String(accion.pr)} espera tu aprobación`, clase: 'visto-bueno' });
      return undefined;
    case 'dudas':
      // Primero las entradas: si el servicio se reinicia a mitad, el ticket sigue en marcha y vuelve a las dudas.
      await meterLasDudas(contexto, { id, preguntas: accion.preguntas });
      marcarEnLaCola(contexto, id, `espera tus respuestas a sus dudas (${String(accion.preguntas.length)})`);
      return undefined;
    case 'sesion-nueva':
      cambiar((t) => ({ ...t, relevos: t.relevos + 1, sinAvanzar: avanzo ? 0 : t.sinAvanzar + 1 }));
      return { tipo: 'nueva' };
    case 'reanudar':
      cambiar((t) => ({ ...t, reanudaciones: t.reanudaciones + 1 }));
      return reanudar(accion.frase);
    case 'revisar':
      cambiar((t) => ({ ...t, revisiones: t.revisiones + 1 }));
      return reanudar(accion.frase);
    case 'limite':
      marcarCuenta(contexto, { id, cuenta, fallo: { tipo: 'limite', reinicio: accion.reinicio } });
      return reanudar(TRAS_EL_LIMITE);
    case 'cuenta-caida':
      marcarCuenta(contexto, { id, cuenta, fallo: { tipo: 'cuenta', texto: accion.motivo } });
      return reanudar(TRAS_LA_CUENTA);
  }
}

/** El ticket espera al dueño, con su carril abierto, y entra en su cola como `clase`. */
export function aLaCola(
  contexto: Contexto,
  id: string,
  { motivo, clase = 'fallo' }: { motivo: string; clase?: Clase },
): void {
  marcarEnLaCola(contexto, id, motivo);
  contexto.almacen.entrar({ ticket: id, clase, texto: motivo });
}

/** Pone el ticket en la situación «cola», con su motivo, sin entrada nueva en la cola del dueño. */
function marcarEnLaCola(contexto: Contexto, id: string, motivo: string): void {
  contexto.almacen.cambiar((estado) => conTicket(estado, id, (ticket) => ({ ...ticket, situacion: 'cola', motivo })));
  contexto.decir(`${id}: a la cola; ${motivo}.`);
}

/**
 * Retira el carril del ticket hecho, con lo mismo que «make retirar», y lo olvida. Si no se deja, lo
 * avisa en el diario y lo deja en la cola: la vuelta siguiente lo vuelve a intentar.
 */
export function retirar(contexto: Contexto, id: string, pr: number): void {
  const { ok, mensajes } = retirarWorktree(contexto.principal, id);
  contexto.decir(
    `${id}: PR #${String(pr)} fusionado; ${ok ? 'carril retirado' : 'el carril no se ha podido retirar'}.`,
  );
  if (ok) {
    contexto.almacen.cambiar((estado) => sinTicket(estado, id));
    contexto.almacen.anotarEnLaCola({ tipo: 'cerrada', ticket: id });
    return;
  }
  const motivo = `El carril no se ha retirado: ${mensajes.join(' ')}`;
  anotar(contexto, { tipo: 'aviso', ticket: id, texto: motivo });
  contexto.almacen.cambiar((estado) => conTicket(estado, id, (ticket) => ({ ...ticket, situacion: 'cola', motivo })));
}
