// Las reglas de parada del orquestador (docs/plan.md §6, «El orquestador»): qué hace cuando termina
// una sesión de «claude -p» en el carril de un ticket. Aquí solo hay funciones puras: lo que se
// observa (el stream de la sesión, el registro de paradas de la carpeta principal y GitHub) lo reúne
// marcha.ts, que también ejecuta lo que estas reglas deciden.
//
// El código de salida de «claude -p» no dice nada (es 0 también cuando lo cortan), y el «subtype»
// del resultado tampoco (sigue en «success» tras un corte o con el límite agotado): se decide con la
// parada que anotó el hook Stop, con el PR de la rama según GitHub y con el fallo que lee stream.ts.
import type { Fallo } from './stream.ts';

export const MAXIMO_DE_RELEVOS = 4;
export const MAXIMO_DE_REANUDACIONES = 2;

/** Las paradas del hook Stop (registro-stop.ts) que tienen regla. «espera» no: el proceso no sale. */
export const PARADAS_DE_SESION = ['relevo', 'decision', 'con-cambios', 'sin-cambios'] as const;
export type ParadaDeSesion = (typeof PARADAS_DE_SESION)[number];

export function esParadaDeSesion(resultado: string): resultado is ParadaDeSesion {
  return (PARADAS_DE_SESION as readonly string[]).includes(resultado);
}

export interface PrDelCarril {
  readonly numero: number;
  readonly estado: 'abierto' | 'fusionado' | 'cerrado';
  /** De sus comprobaciones, ya esperadas: «pendiente» si no terminaron a tiempo. */
  readonly ci: 'verde' | 'rojo' | 'pendiente';
}

/** Lo que se sabe cuando termina una sesión. */
export interface Observacion {
  /** La última parada que anotó el hook Stop para la sesión; undefined si no anotó ninguna con regla. */
  readonly parada: ParadaDeSesion | undefined;
  /** El PR de la rama del carril, si lo tiene. */
  readonly pr: PrDelCarril | undefined;
  /** Por qué falló la sesión, si su resultado trae «is_error» (stream.ts). */
  readonly fallo: Fallo | undefined;
  /** Relevos y reanudaciones que ya lleva el ticket. */
  readonly relevos: number;
  readonly reanudaciones: number;
}

export type Accion =
  /** GitHub ha fusionado el PR: se retira el carril. */
  | { readonly tipo: 'hecho'; readonly pr: number }
  /** Tras un relevo: otra sesión en el mismo carril, que empieza por leerlo. */
  | { readonly tipo: 'sesion-nueva' }
  /** La misma sesión, con «--resume» y «sigue». */
  | { readonly tipo: 'reanudar' }
  /** La cuenta llegó a su límite: la misma sesión con otra cuenta o, si no queda ninguna, tras el reinicio. */
  | { readonly tipo: 'limite'; readonly reinicio: Date | undefined }
  /** La cuenta falla por otra cosa que el límite: se salta, se avisa al dueño y la sesión sigue con otra. */
  | { readonly tipo: 'cuenta-caida'; readonly motivo: string }
  /** El ticket queda para el dueño, con su carril abierto. */
  | { readonly tipo: 'cola'; readonly motivo: string };

/**
 * La regla que toca, por este orden: PR fusionado; límite de la cuenta; cuenta caída; otro error de
 * la sesión (se reanuda, como sin cambios ni PR); la parada anotada (relevo, decisión, cambios sin
 * commitear); el PR abierto o cerrado, y, sin PR ni cambios, reanudar. Lo que no casa con ninguna va
 * a la cola.
 */
export function queHacer(observacion: Observacion): Accion {
  const { pr, parada, fallo } = observacion;
  if (pr?.estado === 'fusionado') return { tipo: 'hecho', pr: pr.numero };
  if (fallo !== undefined) return trasUnFallo(observacion, fallo);
  if (parada === 'relevo') return trasUnRelevo(observacion);
  if (parada === 'decision') return cola('paró con una decisión pendiente');
  if (parada === 'con-cambios') return cola('paró con cambios sin commitear');
  if (pr !== undefined) return cola(motivoDelPr(pr));
  if (parada === 'sin-cambios') return reanudarOCola(observacion, 'paró sin cambios ni PR');
  return cola('la sesión terminó sin que el hook Stop anotara su parada, y sin PR');
}

function cola(motivo: string): Accion {
  return { tipo: 'cola', motivo };
}

function trasUnFallo(observacion: Observacion, fallo: Fallo): Accion {
  if (fallo.tipo === 'limite') return { tipo: 'limite', reinicio: fallo.reinicio };
  if (fallo.tipo === 'cuenta') return { tipo: 'cuenta-caida', motivo: fallo.texto };
  return reanudarOCola(observacion, `terminó con un error: ${fallo.texto}`);
}

function trasUnRelevo({ relevos }: Observacion): Accion {
  if (relevos >= MAXIMO_DE_RELEVOS)
    return cola(`pasó ${String(relevos + 1)} relevos, más de ${String(MAXIMO_DE_RELEVOS)}`);
  return { tipo: 'sesion-nueva' };
}

function reanudarOCola({ reanudaciones }: Observacion, que: string): Accion {
  if (reanudaciones >= MAXIMO_DE_REANUDACIONES) {
    return cola(`${que}, también tras reanudarla ${String(reanudaciones)} veces`);
  }
  return { tipo: 'reanudar' };
}

function motivoDelPr({ numero, estado, ci }: PrDelCarril): string {
  const pr = `el PR #${String(numero)}`;
  if (estado === 'cerrado') return `${pr} está cerrado sin fusionar`;
  if (ci === 'rojo') return `${pr} tiene la CI en rojo`;
  if (ci === 'pendiente') return `${pr} sigue con la CI sin terminar`;
  return `${pr} tiene la CI en verde y espera tu visto bueno`;
}

// ---------------------------------------------------------------------------
// El PR según GitHub («gh pr list --json» con CAMPOS_DEL_PR)
// ---------------------------------------------------------------------------

export interface PrSegunGitHub extends PrDelCarril {
  /** Tiene activada la fusión automática: con la CI en verde, GitHub lo fusiona solo. */
  readonly fusionAutomatica: boolean;
}

/** Los campos de «gh pr list --json» que lee leerPr. */
export const CAMPOS_DEL_PR = 'number,state,autoMergeRequest,statusCheckRollup';

const ESTADOS_DE_PR = { OPEN: 'abierto', MERGED: 'fusionado', CLOSED: 'cerrado' } as const;
const VERDES = ['SUCCESS', 'NEUTRAL', 'SKIPPED'];
const SIN_TERMINAR = ['PENDING', 'EXPECTED', 'QUEUED', 'IN_PROGRESS', 'WAITING', 'REQUESTED'];

/** El PR de una entrada de la lista de gh, o undefined si no tiene la forma esperada. */
export function leerPr(valor: unknown): PrSegunGitHub | undefined {
  if (typeof valor !== 'object' || valor === null) return undefined;
  const { number: numero, state, autoMergeRequest, statusCheckRollup } = valor as Record<string, unknown>;
  const estado = typeof state === 'string' ? ESTADOS_DE_PR[state as keyof typeof ESTADOS_DE_PR] : undefined;
  if (typeof numero !== 'number' || estado === undefined) return undefined;
  const comprobaciones = Array.isArray(statusCheckRollup) ? (statusCheckRollup as unknown[]) : [];
  const fusionAutomatica = autoMergeRequest !== null && autoMergeRequest !== undefined;
  return { numero, estado, ci: ciDe(comprobaciones), fusionAutomatica };
}

/**
 * Rojo si alguna comprobación ha terminado mal; si no, pendiente mientras falte alguna por terminar
 * o GitHub aún no haya creado ninguna; si no, verde. Una comprobación de Actions trae «status» y
 * «conclusion»; un estado de commit, solo «state».
 */
function ciDe(comprobaciones: readonly unknown[]): PrDelCarril['ci'] {
  const resultados = comprobaciones.map((comprobacion) => {
    const { status, conclusion, state } = comprobacion as Record<string, unknown>;
    if (typeof state === 'string') return state;
    return status === 'COMPLETED' && typeof conclusion === 'string' ? conclusion : 'PENDING';
  });
  if (resultados.some((resultado) => !VERDES.includes(resultado) && !SIN_TERMINAR.includes(resultado))) return 'rojo';
  if (resultados.length === 0 || resultados.some((resultado) => SIN_TERMINAR.includes(resultado))) return 'pendiente';
  return 'verde';
}

/** ¿Hay que seguir esperando a GitHub? Mientras la CI no termine, o esté en verde y el PR se vaya a fusionar solo. */
export function hayQueEsperarAlPr({ estado, ci, fusionAutomatica }: PrSegunGitHub): boolean {
  return estado === 'abierto' && (ci === 'pendiente' || (ci === 'verde' && fusionAutomatica));
}
