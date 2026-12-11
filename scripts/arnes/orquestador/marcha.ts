// La marcha de un ticket (docs/plan.md §6, «El orquestador»): lanza «claude -p» en su carril con una
// cuenta que responda, y cuando la sesión termina aplica las reglas de parada (reglas-de-parada.ts):
// otra sesión, reanudar, otra cuenta o esperar al reinicio del límite, dejar el ticket en la cola del
// dueño o, si GitHub ha fusionado su PR, retirar el carril. Cada ticket lleva su marcha, a la vez que
// los demás.
import type { ChildProcess } from 'node:child_process';
import { setTimeout as esperar } from 'node:timers/promises';
import { anotarEnElDiario } from '../comun/diario-noche.ts';
import type { Suceso } from '../comun/diario-noche.ts';
import { leerRegistro } from '../comun/registro-stop.ts';
import type { Modelo } from '../comun/tickets.ts';
import { directorioDeWorktree, retirarWorktree } from '../comun/worktrees.ts';
import { agotada, cuentasDisponibles, entornoDelHijo, sinCuentaDisponible } from './cuentas.ts';
import { conCuenta, conTicket, sinTicket } from './estado.ts';
import type { Almacen, TicketPropio } from './estado.ts';
import { cabeza, lanzarClaude, prDelCarril, sondear } from './procesos.ts';
import { esParadaDeSesion, queHacer } from './reglas-de-parada.ts';
import type { Accion } from './reglas-de-parada.ts';
import { modeloDeLaMarcha } from './seleccion.ts';
import type { Fallo, LecturaDelStream } from './stream.ts';

const MINUTO = 60 * 1000;
/** Cuánto se espera para volver a probar las cuentas cuando ninguna responde por otra cosa que el límite. */
const PAUSA_SIN_RESPUESTA = 5 * MINUTO;

// La frase de la prueba de humo del 14-11-2026, la de los hijos del 04 al 11-12-2026. Lo que sigue al
// PR (fusión automática y esperar a la CI) lo pide CLAUDE.md, «Al terminar».
export const PETICION =
  'Haz el ticket de este carril hasta abrir su PR. No hay nadie delante: no preguntes; si necesitas ' +
  'una decisión del dueño, termina con la marca de decisión pendiente del arnés.';
export const TRAS_EL_LIMITE = 'La sesión se cortó por el límite de la cuenta. Sigue con el encargo donde lo dejaste.';
const TRAS_LA_CUENTA = 'La sesión se cortó por un fallo de la cuenta. Sigue con el encargo donde lo dejaste.';

export interface Contexto {
  readonly principal: string;
  readonly almacen: Almacen;
  /** Las cuentas de los hijos con su token, en orden. */
  readonly tokens: ReadonlyMap<string, string>;
  /** Los «claude» en marcha, para pararlos si la batería se agota. */
  readonly procesos: Set<ChildProcess>;
  /** ¿Pide la batería parar las sesiones? */
  readonly hayQueParar: () => boolean;
  readonly decir: (texto: string) => void;
}

/** La sesión que toca: una nueva, que empieza por leer el carril, o la misma, reanudada con una frase. */
export type Siguiente = { readonly tipo: 'nueva' } | { readonly tipo: 'reanudar'; readonly frase: string };

function anotar(contexto: Contexto, suceso: Suceso): void {
  anotarEnElDiario(contexto.almacen.carpeta, suceso);
}

function propio(contexto: Contexto, id: string): TicketPropio | undefined {
  return contexto.almacen.leer().tickets.find((ticket) => ticket.id === id);
}

/**
 * Lleva el ticket `id`, cuyo carril abrió el orquestador, hasta que queda hecho o en la cola.
 * `delTicket` es su campo «modelo», si lo tiene.
 */
export async function llevarTicket(contexto: Contexto, id: string, delTicket: Modelo | undefined): Promise<void> {
  const directorio = directorioDeWorktree(contexto.principal, id);
  let siguiente: Siguiente = propio(contexto, id)?.sesion === undefined ? { tipo: 'nueva' } : reanudar('sigue');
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
    const proxima = aplicar(contexto, { id, cuenta, accion, avanzo: cabeza(directorio) !== antes });
    if (proxima === undefined) return;
    siguiente = proxima;
  }
}

function reanudar(frase: string): Siguiente {
  return { tipo: 'reanudar', frase };
}

// ---------------------------------------------------------------------------
// La cuenta
// ---------------------------------------------------------------------------

/**
 * Una cuenta que responde a la sonda, empezando por la de la última sesión del ticket. Sin ninguna,
 * espera a que la primera agotada se reinicie; si todas están caídas, deja el ticket en la cola y
 * devuelve undefined.
 */
async function elegirCuenta(contexto: Contexto, id: string): Promise<string | undefined> {
  const directorio = directorioDeWorktree(contexto.principal, id);
  for (;;) {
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
      aLaCola(contexto, id, 'no queda ninguna cuenta de los hijos que funcione');
      return undefined;
    }
    contexto.decir(`${id}: todas las cuentas agotadas; espero hasta las ${sin.hasta.toLocaleTimeString('es-ES')}.`);
    await esperar(Math.max(0, sin.hasta.getTime() - Date.now()) + MINUTO);
  }
}

function disponibles(contexto: Contexto, preferida: string | undefined): string[] {
  const { cuentas } = contexto.almacen.leer();
  return cuentasDisponibles([...contexto.tokens.keys()], cuentas, { ahora: new Date(), preferida });
}

/** Apunta que la cuenta está agotada o caída. Una caída va además a la cola del dueño. Otro error no la marca. */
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
    contexto.almacen.aLaCola(id, motivo);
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

/** Los argumentos de «claude»: la petición o la reanudación, el modelo, esfuerzo high y el modo auto. */
export function argumentosDeLaSesion(siguiente: Siguiente, sesion: string | undefined, modelo: Modelo): string[] {
  const peticion =
    siguiente.tipo === 'reanudar' && sesion !== undefined ? [siguiente.frase, '--resume', sesion] : [PETICION];
  return ['-p', ...peticion, '--model', modelo, '--effort', 'high', '--permission-mode', 'auto'];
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
  const lanzamiento = {
    directorio: directorioDeWorktree(contexto.principal, id),
    argumentos: argumentosDeLaSesion(siguiente, sesion, modelo),
    entorno: entornoDelHijo(process.env, contexto.tokens.get(cuenta) ?? ''),
    stream,
  };
  let proceso: ChildProcess | undefined;
  const lectura = await lanzarClaude(lanzamiento, {
    alVerSesion: (visto) => {
      contexto.almacen.cambiar((estado) => conTicket(estado, id, (ticket) => ({ ...ticket, sesion: visto })));
    },
    alLanzar: (lanzado) => {
      proceso = lanzado;
      contexto.procesos.add(lanzado);
    },
  });
  if (proceso !== undefined) contexto.procesos.delete(proceso);
  return lectura;
}

/** Reúne lo que se sabe de la sesión que acaba de terminar y aplica las reglas. */
async function alTerminar(contexto: Contexto, id: string, { sesion, fallo }: LecturaDelStream): Promise<Accion> {
  // Los hooks del carril son los de la carpeta principal, y anotan en su registro (docs/plan.md §5).
  const paradas = leerRegistro(contexto.principal).filter((parada) => parada.sesion === sesion);
  const parada = paradas.map(({ resultado }) => resultado).findLast(esParadaDeSesion);
  const pr = await prDelCarril(directorioDeWorktree(contexto.principal, id));
  const { relevos = 0, reanudaciones = 0 } = propio(contexto, id) ?? {};
  const accion = queHacer({ parada, pr, fallo, relevos, reanudaciones });
  anotar(contexto, { tipo: 'decision', ticket: id, accion });
  return accion;
}

// ---------------------------------------------------------------------------
// Lo que deciden las reglas
// ---------------------------------------------------------------------------

interface Decidido {
  readonly id: string;
  readonly cuenta: string;
  readonly accion: Accion;
  /** ¿Tiene la rama del carril commits nuevos tras la sesión? */
  readonly avanzo: boolean;
}

/** Aplica la acción y devuelve la sesión siguiente; undefined si el ticket queda hecho o en la cola. */
function aplicar(contexto: Contexto, { id, cuenta, accion, avanzo }: Decidido): Siguiente | undefined {
  const cambiar = (cambio: (ticket: TicketPropio) => TicketPropio): void => {
    contexto.almacen.cambiar((estado) => conTicket(estado, id, cambio));
  };
  switch (accion.tipo) {
    case 'hecho':
      retirar(contexto, id, accion.pr);
      return undefined;
    case 'cola':
      aLaCola(contexto, id, accion.motivo);
      return undefined;
    case 'sesion-nueva':
      cambiar((t) => ({ ...t, relevos: t.relevos + 1, sinAvanzar: avanzo ? 0 : t.sinAvanzar + 1 }));
      return { tipo: 'nueva' };
    case 'reanudar':
      cambiar((t) => ({ ...t, reanudaciones: t.reanudaciones + 1 }));
      return reanudar('sigue');
    case 'limite':
      marcarCuenta(contexto, { id, cuenta, fallo: { tipo: 'limite', reinicio: accion.reinicio } });
      return reanudar(TRAS_EL_LIMITE);
    case 'cuenta-caida':
      marcarCuenta(contexto, { id, cuenta, fallo: { tipo: 'cuenta', texto: accion.motivo } });
      return reanudar(TRAS_LA_CUENTA);
  }
}

/** El ticket espera al dueño, con su carril abierto. */
function aLaCola(contexto: Contexto, id: string, motivo: string): void {
  contexto.almacen.cambiar((estado) => conTicket(estado, id, (ticket) => ({ ...ticket, situacion: 'cola', motivo })));
  contexto.almacen.aLaCola(id, motivo);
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
    return;
  }
  const motivo = `El carril no se ha retirado: ${mensajes.join(' ')}`;
  anotar(contexto, { tipo: 'aviso', ticket: id, texto: motivo });
  contexto.almacen.cambiar((estado) => conTicket(estado, id, (ticket) => ({ ...ticket, situacion: 'cola', motivo })));
}
