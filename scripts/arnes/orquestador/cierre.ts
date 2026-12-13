// Lo que hace el orquestador cuando termina una sesión de un ticket (marcha.ts): si la sesión corrió
// con agy y el PR está abierto sin bloqueo previo, lanza los revisores pendientes en sesiones de agy
// aparte; después reúne la parada del hook Stop, las faltas de la revisión y las dudas del ticket,
// aplica reglas-de-parada.ts y gestiona la fusión automática del PR.
import { RAMA_DE_ORIGEN } from '../comun/ramas.ts';
import { leerRegistro } from '../comun/registro-stop.ts';
import { directorioDeWorktree } from '../comun/worktrees.ts';
import { esCuentaDeAgy } from './agy.ts';
import { dudasDelCarril } from './carril.ts';
import { anotar } from './contexto.ts';
import type { Contexto } from './contexto.ts';
import { ticketPropio } from './estado.ts';
import { revisarPendientesDeAgy, sesionDelCarril } from './motor-agy.ts';
import { cambiosDelPr, fusionAutomatica, prActual, prDelCarril } from './procesos.ts';
import { esParadaDeSesion, hayQueQuitarLaFusion, queHacer } from './reglas-de-parada.ts';
import type { AccionFinal, ParadaDeSesion, PrDelCarril } from './reglas-de-parada.ts';
import { faltasDeLaRevision } from './revision.ts';
import type { Fallo, LecturaDelStream } from './stream.ts';

export interface TerminoDeSesion {
  readonly id: string;
  readonly cuenta: string;
  readonly lectura: LecturaDelStream;
}

/**
 * Reúne lo que se sabe de la sesión que acaba de terminar y aplica las reglas hasta una acción final:
 * con agy lanza antes los revisores que falten; si la revisión está completa, activa la fusión automática
 * y espera a GitHub; si el ticket vuelve al hijo con la fusión activada, se la quita.
 */
export async function alTerminar(contexto: Contexto, { id, cuenta, lectura }: TerminoDeSesion): Promise<AccionFinal> {
  const directorio = directorioDeWorktree(contexto.principal, id);
  const parada = paradaDeLaSesion(contexto.principal, lectura.sesion);
  const { relevos = 0, reanudaciones = 0, revisiones = 0 } = ticketPropio(contexto.almacen.leer(), id) ?? {};
  let pr = prActual(directorio);
  let esperado = false;
  let activada = false;
  await revisarSiEsAgy(contexto, { id, cuenta, directorio, pr, fallo: lectura.fallo, parada });
  for (;;) {
    const faltas = faltasDelCarril(contexto, { id, directorio, pr });
    const dudas = dudasDelCarril(directorio, id);
    const accion = queHacer({
      parada,
      pr,
      fallo: lectura.fallo,
      dudas,
      faltas,
      esperado,
      relevos,
      reanudaciones,
      revisiones,
    });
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
    const falloDeFusion = activarOFallar(contexto, { id, directorio, pr: accion.pr, activada });
    if (falloDeFusion !== undefined) return falloDeFusion;
    activada = true;
    pr = prActual(directorio);
  }
}

function paradaDeLaSesion(principal: string, sesion: string | undefined): ParadaDeSesion | undefined {
  // Los hooks del carril son los de la carpeta principal, y anotan en su registro (docs/plan.md §5).
  const paradas = leerRegistro(principal).filter((parada) => parada.sesion === sesion);
  return paradas.map(({ resultado }) => resultado).findLast(esParadaDeSesion);
}

interface RevisionAlCerrar {
  readonly id: string;
  readonly cuenta: string;
  readonly directorio: string;
  readonly pr: PrDelCarril | undefined;
  readonly fallo: Fallo | undefined;
  readonly parada: ParadaDeSesion | undefined;
}

/** Si la sesión fue con agy y el PR está abierto sin otro bloqueo, lanza los revisores pendientes. */
async function revisarSiEsAgy(contexto: Contexto, datos: RevisionAlCerrar): Promise<void> {
  const { id, cuenta, directorio, pr, fallo, parada } = datos;
  if (!esCuentaDeAgy(cuenta) || pr?.estado !== 'abierto' || fallo !== undefined) return;
  if (parada === 'relevo' || parada === 'decision' || parada === 'con-cambios') return;
  if (dudasDelCarril(directorio, id).length > 0) return;
  await revisarPendientesDeAgy({
    carpeta: contexto.almacen.carpeta,
    ticket: id,
    directorio,
    procesos: contexto.procesos,
    hayQueParar: contexto.hayQueParar,
    decir: contexto.decir,
  });
}

/** Lo que le falta a la revisión del PR abierto del carril, sumando las sesiones de Claude y de agy. */
function faltasDelCarril(
  contexto: Contexto,
  { id, directorio, pr }: { readonly id: string; readonly directorio: string; readonly pr: PrDelCarril | undefined },
): string[] {
  if (pr?.estado !== 'abierto') return [];
  const cambios = cambiosDelPr(directorio, { base: RAMA_DE_ORIGEN, cabeza: 'HEAD' });
  return faltasDeLaRevision(cambios, sesionDelCarril(contexto.almacen.carpeta, id, directorio));
}

function activarOFallar(
  contexto: Contexto,
  {
    id,
    directorio,
    pr,
    activada,
  }: { readonly id: string; readonly directorio: string; readonly pr: number; readonly activada: boolean },
): AccionFinal | undefined {
  const motivo = activada
    ? `GitHub no muestra la fusión automática del PR #${String(pr)} tras activarla`
    : activarLaFusion(directorio, pr);
  if (motivo === undefined) return undefined;
  const enLaCola: AccionFinal = { tipo: 'cola', motivo };
  anotar(contexto, { tipo: 'decision', ticket: id, accion: enLaCola });
  return enLaCola;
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
