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
/** Las veces que un atasco (sin cambios ni PR, otro error, la CI en rojo) vuelve al hijo; a la siguiente, cola. */
export const MAXIMO_DE_REANUDACIONES = 2;
/** Las veces que se le pide al hijo lo que le falta a la revisión del PR; a la siguiente, cola. */
export const MAXIMO_DE_REVISIONES = 2;

/** Las paradas del hook Stop (registro-stop.ts) que tienen regla. «espera» no: el proceso no sale. */
export const PARADAS_DE_SESION = ['relevo', 'decision', 'con-cambios', 'sin-cambios'] as const;
export type ParadaDeSesion = (typeof PARADAS_DE_SESION)[number];

export function esParadaDeSesion(resultado: string): resultado is ParadaDeSesion {
  return (PARADAS_DE_SESION as readonly string[]).includes(resultado);
}

export interface PrDelCarril {
  readonly numero: number;
  readonly estado: 'abierto' | 'fusionado' | 'cerrado';
  /** De sus comprobaciones: «pendiente» mientras no terminen. */
  readonly ci: 'verde' | 'rojo' | 'pendiente';
  /** Los nombres de las comprobaciones en rojo. */
  readonly rojas: readonly string[];
  /** Tiene activada la fusión automática: con la CI en verde (y, si toca rutas con dueño, su aprobación), GitHub lo fusiona solo. */
  readonly fusionAutomatica: boolean;
}

/** Lo que se sabe cuando termina una sesión. */
export interface Observacion {
  /** La última parada que anotó el hook Stop para la sesión; undefined si no anotó ninguna con regla. */
  readonly parada: ParadaDeSesion | undefined;
  /** El PR de la rama del carril, si lo tiene. */
  readonly pr: PrDelCarril | undefined;
  /** Por qué falló la sesión, si su resultado trae «is_error» (stream.ts). */
  readonly fallo: Fallo | undefined;
  /** Las dudas sin responder del ticket en el carril (dudas.ts), que el hijo escribió para el dueño. */
  readonly dudas: readonly string[];
  /** Lo que le falta a la revisión del PR abierto (revision.ts); vacío si nada. */
  readonly faltas: readonly string[];
  /** ¿Se ha esperado ya a GitHub (procesos.ts, prDelCarril) tras activar la fusión automática? */
  readonly esperado: boolean;
  /** Relevos, reanudaciones por un atasco y peticiones de revisión que ya lleva el ticket. */
  readonly relevos: number;
  readonly reanudaciones: number;
  readonly revisiones: number;
}

export type Accion =
  /** GitHub ha fusionado el PR: se retira el carril. */
  | { readonly tipo: 'hecho'; readonly pr: number }
  /** Tras un relevo: otra sesión en el mismo carril, que empieza por leerlo. */
  | { readonly tipo: 'sesion-nueva' }
  /** Un atasco: la misma sesión, con «--resume» y la frase, que dice el fallo. */
  | { readonly tipo: 'reanudar'; readonly frase: string }
  /** A la revisión del PR le falta algo: la misma sesión, con la frase que lo dice. */
  | { readonly tipo: 'revisar'; readonly frase: string }
  /** La revisión está completa: el orquestador activa la fusión automática del PR y vuelve a mirar. */
  | { readonly tipo: 'fusionar'; readonly pr: number }
  /** La fusión automática está activada: el orquestador espera a GitHub y vuelve a mirar. */
  | { readonly tipo: 'esperar' }
  /** La cuenta llegó a su límite: la misma sesión con otra cuenta o, si no queda ninguna, tras el reinicio. */
  | { readonly tipo: 'limite'; readonly reinicio: Date | undefined }
  /** La cuenta falla por otra cosa que el límite: se salta, se avisa al dueño y la sesión sigue con otra. */
  | { readonly tipo: 'cuenta-caida'; readonly motivo: string }
  /** El hijo dejó dudas en su ticket: van a la cola del dueño, y el ticket espera sus respuestas. */
  | { readonly tipo: 'dudas'; readonly preguntas: readonly string[] }
  /** El PR, con la CI en verde y la fusión automática activada, espera la aprobación del dueño en GitHub. */
  | { readonly tipo: 'visto-bueno'; readonly pr: number }
  /** El ticket queda para el dueño, con su carril abierto: un fallo que el hijo no arregla. */
  | { readonly tipo: 'cola'; readonly motivo: string };

/** Lo que la marcha aplica: «fusionar» y «esperar» se resuelven antes, mirando otra vez. */
export type AccionFinal = Exclude<Accion, { readonly tipo: 'fusionar' } | { readonly tipo: 'esperar' }>;

/**
 * Lo que se le dice al hijo cada vez que vuelve a su PR: la fusión automática del PR del carril no
 * es cosa suya. El PR de un ticket nuevo, que solo añade tickets, sí la activa él (CLAUDE.md).
 */
export const SIN_ACTIVAR_LA_FUSION = 'sin activar la fusión automática del PR del carril: la activa el orquestador';

/** La frase con que vuelve al hijo una sesión que paró sin cambios y sin PR. */
export const FRASE_SIN_PR =
  'La sesión terminó sin cambios y sin PR. Sigue con el ticket de este carril hasta abrir su PR.';

/**
 * La regla que toca, por este orden: PR fusionado; límite de la cuenta; cuenta caída; otro error de
 * la sesión (vuelve al hijo, como sin cambios ni PR); un relevo; las dudas del ticket; la parada
 * anotada (decisión, cambios sin commitear); el PR (conPr), y, sin PR ni cambios, vuelve al hijo. Lo
 * que no casa con ninguna va a la cola.
 */
export function queHacer(observacion: Observacion): Accion {
  const { pr, parada, fallo } = observacion;
  if (pr?.estado === 'fusionado') return { tipo: 'hecho', pr: pr.numero };
  if (fallo !== undefined) return trasUnFallo(observacion, fallo);
  if (parada === 'relevo') return trasUnRelevo(observacion);
  if (observacion.dudas.length > 0) return { tipo: 'dudas', preguntas: observacion.dudas };
  if (parada === 'decision') return cola('paró con una decisión pendiente');
  if (parada === 'con-cambios') return cola('paró con cambios sin commitear');
  if (pr !== undefined) return conPr(observacion, pr);
  if (parada === 'sin-cambios') return atasco(observacion, 'paró sin cambios ni PR', FRASE_SIN_PR);
  return cola('la sesión terminó sin que el hook Stop anotara su parada, y sin PR');
}

function cola(motivo: string): Accion {
  return { tipo: 'cola', motivo };
}

function trasUnFallo(observacion: Observacion, fallo: Fallo): Accion {
  if (fallo.tipo === 'limite') return { tipo: 'limite', reinicio: fallo.reinicio };
  if (fallo.tipo === 'cuenta') return { tipo: 'cuenta-caida', motivo: fallo.texto };
  const frase = `La sesión terminó con un error (${fallo.texto}). Sigue con el encargo donde lo dejaste.`;
  return atasco(observacion, `terminó con un error: ${fallo.texto}`, frase);
}

function trasUnRelevo({ relevos }: Observacion): Accion {
  if (relevos >= MAXIMO_DE_RELEVOS)
    return cola(`pasó ${String(relevos + 1)} relevos, más de ${String(MAXIMO_DE_RELEVOS)}`);
  return { tipo: 'sesion-nueva' };
}

/** Un atasco vuelve al hijo con su fallo, hasta MAXIMO_DE_REANUDACIONES veces; después, a la cola. */
function atasco({ reanudaciones }: Observacion, que: string, frase: string): Accion {
  if (reanudaciones >= MAXIMO_DE_REANUDACIONES) {
    return cola(`${que}, también tras reanudarla ${String(reanudaciones)} veces`);
  }
  return { tipo: 'reanudar', frase };
}

/**
 * El PR, por este orden: cerrado, a la cola; si a su revisión le falta algo, vuelve al hijo; con la
 * CI en rojo, también; sin la fusión automática, el orquestador la activa (también con rutas con
 * dueño: entonces GitHub espera tu aprobación); con ella, espera a GitHub, y si tras esperar no se
 * ha fusionado, a la cola con su motivo.
 */
function conPr(observacion: Observacion, pr: PrDelCarril): Accion {
  const numero = `el PR #${String(pr.numero)}`;
  if (pr.estado === 'cerrado') return cola(`${numero} está cerrado sin fusionar`);
  if (observacion.faltas.length > 0) return revisar(observacion, pr);
  if (pr.ci === 'rojo') return atasco(observacion, `${numero} tiene la CI en rojo`, fraseDeLaCiRoja(pr));
  if (!pr.fusionAutomatica) return { tipo: 'fusionar', pr: pr.numero };
  if (!observacion.esperado) return { tipo: 'esperar' };
  if (pr.ci === 'pendiente') return cola(`${numero} sigue con la CI sin terminar`);
  return { tipo: 'visto-bueno', pr: pr.numero };
}

function revisar({ faltas, revisiones }: Observacion, { numero }: PrDelCarril): Accion {
  if (revisiones >= MAXIMO_DE_REVISIONES) {
    return cola(
      `al PR #${String(numero)} le falta la revisión también tras pedírsela ${String(revisiones)} veces: ${faltas.join('; ')}`,
    );
  }
  const frase = [
    `Al PR #${String(numero)} le falta esto para que el orquestador active su fusión automática:`,
    ...faltas.map((falta) => `- ${falta}.`),
    `Hazlo, commitea y sube la rama, y termina ${SIN_ACTIVAR_LA_FUSION}.`,
  ].join('\n');
  return { tipo: 'revisar', frase };
}

function fraseDeLaCiRoja({ numero, rojas }: PrDelCarril): string {
  const cuales = rojas.length === 0 ? '' : ` (${rojas.join(', ')})`;
  return (
    `La CI del PR #${String(numero)} está en rojo${cuales}. Mira el fallo con gh pr checks ${String(numero)}, ` +
    `arréglalo, commitea y sube la rama, y termina ${SIN_ACTIVAR_LA_FUSION}.`
  );
}

/**
 * ¿Hay que quitar la fusión automática del PR? Si el ticket vuelve al hijo, para que no se fusione sin
 * revisar lo que cambie; si espera las respuestas a sus dudas, para que no se fusione sin ellas.
 */
export function hayQueQuitarLaFusion(accion: AccionFinal, pr: PrDelCarril | undefined): boolean {
  const quitar = ['reanudar', 'revisar', 'sesion-nueva', 'dudas'].includes(accion.tipo);
  return quitar && pr?.estado === 'abierto' && pr.fusionAutomatica;
}

// ---------------------------------------------------------------------------
// El PR según GitHub («gh pr list --json» con CAMPOS_DEL_PR)
// ---------------------------------------------------------------------------

/** Los campos de «gh pr list --json» que lee leerPr. */
export const CAMPOS_DEL_PR = 'number,state,autoMergeRequest,statusCheckRollup';

const ESTADOS_DE_PR = { OPEN: 'abierto', MERGED: 'fusionado', CLOSED: 'cerrado' } as const;
const VERDES = ['SUCCESS', 'NEUTRAL', 'SKIPPED'];
const SIN_TERMINAR = ['PENDING', 'EXPECTED', 'QUEUED', 'IN_PROGRESS', 'WAITING', 'REQUESTED'];

/** El PR de una entrada de la lista de gh, o undefined si no tiene la forma esperada. */
export function leerPr(valor: unknown): PrDelCarril | undefined {
  if (typeof valor !== 'object' || valor === null) return undefined;
  const { number: numero, state, autoMergeRequest, statusCheckRollup } = valor as Record<string, unknown>;
  const estado = typeof state === 'string' ? ESTADOS_DE_PR[state as keyof typeof ESTADOS_DE_PR] : undefined;
  if (typeof numero !== 'number' || estado === undefined) return undefined;
  const comprobaciones = Array.isArray(statusCheckRollup) ? (statusCheckRollup as unknown[]) : [];
  const fusionAutomatica = autoMergeRequest !== null && autoMergeRequest !== undefined;
  return { numero, estado, ci: ciDe(comprobaciones), rojas: rojasDe(comprobaciones), fusionAutomatica };
}

/**
 * Rojo si alguna comprobación ha terminado mal; si no, pendiente mientras falte alguna por terminar
 * o GitHub aún no haya creado ninguna; si no, verde. Una comprobación de Actions trae «status» y
 * «conclusion»; un estado de commit, solo «state».
 */
function ciDe(comprobaciones: readonly unknown[]): PrDelCarril['ci'] {
  const resultados = comprobaciones.map(resultadoDe);
  if (resultados.some(esRoja)) return 'rojo';
  if (resultados.length === 0 || resultados.some((resultado) => SIN_TERMINAR.includes(resultado))) return 'pendiente';
  return 'verde';
}

function resultadoDe(comprobacion: unknown): string {
  const { status, conclusion, state } = comprobacion as Record<string, unknown>;
  if (typeof state === 'string') return state;
  return status === 'COMPLETED' && typeof conclusion === 'string' ? conclusion : 'PENDING';
}

function esRoja(resultado: string): boolean {
  return !VERDES.includes(resultado) && !SIN_TERMINAR.includes(resultado);
}

/** Los nombres de las comprobaciones en rojo: «name» en las de Actions, «context» en un estado de commit. */
function rojasDe(comprobaciones: readonly unknown[]): string[] {
  return comprobaciones.flatMap((comprobacion) => {
    const { name, context } = comprobacion as Record<string, unknown>;
    const nombre = typeof name === 'string' ? name : context;
    return esRoja(resultadoDe(comprobacion)) && typeof nombre === 'string' ? [nombre] : [];
  });
}

/** ¿Hay que seguir esperando a GitHub? Mientras la CI no termine, o esté en verde y el PR se vaya a fusionar solo. */
export function hayQueEsperarAlPr({ estado, ci, fusionAutomatica }: PrDelCarril): boolean {
  return estado === 'abierto' && (ci === 'pendiente' || (ci === 'verde' && fusionAutomatica));
}
