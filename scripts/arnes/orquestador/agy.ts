// El segundo motor del orquestador (ticket arnes-motor-agy): cuando no queda ninguna cuenta de Claude,
// la marcha lleva el ticket con agy (la CLI de Antigravity, con la suscripción del dueño) en vez de
// esperar al reinicio. agy tiene dos grupos de cuota: primero el de Gemini y, cuando se agota, el de
// Claude y GPT. Solo cuando se agotan las cuentas de Claude y los dos grupos, la marcha espera. Aquí
// solo hay funciones puras: lanzar agy, leer «agy usage --json» y lanzar los revisores lo hace
// motor-agy.ts, y decidir cuándo, marcha.ts.
//
// Lo medido con agy 1.5.30 (13-12-2026, grabado en tests/arnes/agy-grabado/):
//   - «agy usage --json» trae en «command.data.groups» los grupos «Gemini Models» (cubetas
//     «gemini-5h» y «gemini-weekly») y «Claude and GPT models» («3p-5h» y «3p-weekly»), cada cubeta
//     con «remaining_fraction» (de 0 a 1) y, si la ha empezado a gastar, «reset_time» (ISO);
//   - el stream («--output-format stream-json») es un JSON por línea con «event»: «init», un
//     «step_update» por paso (con «conversation_id», «step_type», «tool_info» { name, parameters } y,
//     en las respuestas del modelo, «usage») y un «result» final con «status» («SUCCESS», «ERROR»…),
//     «response» y, si falla, «error». Cómo dice que se agotó la cuota no se ha podido medir;
//   - «--mode plan» no deja escribir ni ejecutar órdenes: un revisor así responde si se le da el diff
//     en la petición y se le dice que no ejecute órdenes (con una orden denegada, acaba sin respuesta).
import { campo, campoTexto } from '../comun/entrada-hook.ts';
import type { Modelo } from '../comun/tickets.ts';
import type { SinCuenta } from './cuentas.ts';
import { sinHallazgos } from './revision.ts';
import type { Revisor } from './revision.ts';
import { eventoDeLaLinea } from './stream.ts';
import type { Fallo, LecturaDelStream } from './stream.ts';

export const GRUPOS_DE_AGY = ['gemini', 'terceros'] as const;
/** Los grupos de cuota de agy, en el orden en que se gastan: primero Gemini; después, Claude y GPT. */
export type GrupoDeAgy = (typeof GRUPOS_DE_AGY)[number];

/** El nombre de cada grupo en «agy usage --json». */
export const NOMBRE_DEL_GRUPO: Readonly<Record<GrupoDeAgy, string>> = {
  gemini: 'Gemini Models',
  terceros: 'Claude and GPT models',
};

/**
 * Los modelos de agy de cada grupo (de «agy models», 13-12-2026): el ligero, para los tickets, los
 * revisores y los subagentes, y el alto, solo cuando modeloDeLaMarcha da Opus («modelo: opus» o tras
 * RELEVOS_SIN_AVANZAR_A_OPUS relevos sin avanzar). La cuota se gasta en proporción al coste de los
 * tokens: el ticket plan-acept-parametros, todo en gemini-4-neon-high, gastó el 28 % de la ventana de 5 h.
 */
export const MODELOS_DE_AGY: Readonly<Record<GrupoDeAgy, { readonly ligero: string; readonly alto: string }>> = {
  gemini: { ligero: 'gemini-4-carbon-medium', alto: 'gemini-4-neon-high' },
  terceros: { ligero: 'claude-sonnet-5-5-medium', alto: 'claude-opus-5-5-high' },
};

/**
 * Por debajo de esta fracción restante, una cubeta cuenta como agotada: una sesión que empieza con
 * menos se cortaría a mitad, y no se ha podido medir cómo lo dice el stream.
 */
export const RESTANTE_MINIMO = 0.05;

export interface CubetaDeAgy {
  readonly id: string;
  readonly restante: number;
  readonly reinicio: Date | undefined;
}

/** Las cubetas de cada grupo; un grupo que «agy usage» no trae queda sin cubetas (y sin cuota). */
export type UsoDeAgy = Readonly<Record<GrupoDeAgy, readonly CubetaDeAgy[]>>;

/** Lee la salida de «agy usage --json»; undefined si no es un JSON con «command.data.groups». */
export function leerUsoDeAgy(texto: string): UsoDeAgy | undefined {
  const grupos = campo(campo(campo(eventoDeLaLinea(texto)[0], 'command'), 'data'), 'groups');
  if (!Array.isArray(grupos)) return undefined;
  return { gemini: cubetasDelGrupo(grupos, 'gemini'), terceros: cubetasDelGrupo(grupos, 'terceros') };
}

/**
 * El grupo con que se lanza agy: el primero de GRUPOS_DE_AGY con cubetas y todas por encima de
 * RESTANTE_MINIMO. Una cubeta agotada cuyo reinicio ya ha pasado (`ahora`) cuenta como llena: la
 * lectura puede ser de antes. undefined si no queda ninguno.
 */
export function grupoDeAgy(uso: UsoDeAgy | undefined, ahora: Date): GrupoDeAgy | undefined {
  if (uso === undefined) return undefined;
  return GRUPOS_DE_AGY.find((grupo) => tieneCuota(uso[grupo], ahora));
}

/**
 * Cuándo vuelve a tener cuota el primer grupo agotado: para cada grupo con cubetas, el reinicio más
 * tardío de las suyas agotadas (si se agota la semanal, la de 5 h no basta), y de esos, el más
 * temprano. undefined si ninguno lo dice.
 */
export function vuelveLaCuotaDeAgy(uso: UsoDeAgy | undefined): Date | undefined {
  if (uso === undefined) return undefined;
  const reinicios = GRUPOS_DE_AGY.flatMap((grupo) => reinicioDelGrupo(uso[grupo]) ?? []);
  return reinicios.length === 0 ? undefined : new Date(Math.min(...reinicios.map((reinicio) => reinicio.getTime())));
}

/**
 * Sin cuenta de Claude ni grupo de agy con cuota: espera hasta el primer reinicio que llegue, sea de
 * una cuenta de Claude o de uno de los grupos de agy; sin ninguno, devuelve «sin-cuentas».
 */
export function esperaSinMotor(sinClaude: SinCuenta, uso: UsoDeAgy | undefined): SinCuenta {
  const deAgy = vuelveLaCuotaDeAgy(uso);
  if (deAgy === undefined) return sinClaude;
  if (sinClaude.tipo === 'sin-cuentas') return { tipo: 'esperar', hasta: deAgy };
  return { tipo: 'esperar', hasta: new Date(Math.min(sinClaude.hasta.getTime(), deAgy.getTime())) };
}

/** El modelo de agy del grupo para el nivel que da modeloDeLaMarcha: Opus, el alto; cualquier otro, el ligero. */
export function modeloDeAgy(grupo: GrupoDeAgy, nivel: Modelo): string {
  return nivel === 'opus' ? MODELOS_DE_AGY[grupo].alto : MODELOS_DE_AGY[grupo].ligero;
}

/** La «cuenta» con que el estado y el diario apuntan una sesión de agy: «agy:gemini» o «agy:terceros». */
export function cuentaDeAgy(grupo: GrupoDeAgy): string {
  return `${PREFIJO_DE_CUENTA}${grupo}`;
}

/** ¿Es de agy la cuenta apuntada (cuentaDeAgy)? Una sesión de agy no se reanuda con Claude, ni al revés. */
export function esCuentaDeAgy(cuenta: string | undefined): boolean {
  return GRUPOS_DE_AGY.some((grupo) => cuentaDeAgy(grupo) === cuenta);
}

/** El grupo de una cuenta de agy («agy:gemini» es «gemini»); undefined si la cuenta no es de agy. */
export function grupoDeLaCuenta(cuenta: string | undefined): GrupoDeAgy | undefined {
  return GRUPOS_DE_AGY.find((grupo) => cuentaDeAgy(grupo) === cuenta);
}

/**
 * Lo que cambia la petición para agy (AGENTS.md): no llama a los revisores ni hace capturas para
 * ellos, porque los lanza el orquestador; y deja la nota de relevo si se lo pide el adaptador.
 */
export const ANEXO_DE_AGY =
  'Vas con agy: lee AGENTS.md antes de nada. No llames a los revisores: los lanza el orquestador ' +
  'cuando abres el PR y, si traen hallazgos, te reanuda con su informe.';

/**
 * Los argumentos de «agy»: «-p» con el texto, el modelo, «--output-format stream-json», «--mode
 * auto» y, si hay `conversacion` que reanudar, «--conversation <id>».
 */
export function argumentosDeAgy(
  texto: string,
  {
    modelo,
    conversacion,
  }: {
    readonly modelo: string;
    readonly conversacion: string | undefined;
  },
): string[] {
  const reanudar = conversacion === undefined ? [] : ['--conversation', conversacion];
  return [...argumentosComunes(texto, modelo), '--mode', 'auto', ...reanudar];
}

/**
 * Lee el stream guardado de una sesión de agy, con o sin la hora delante de cada línea: su
 * «conversation_id» (el primero que llega) y, si el «result» no es «SUCCESS» o no hay «result», el
 * fallo. Un texto de cuota agotada (TEXTO_DE_CUOTA) es un límite, sin reinicio; cualquier otro, un
 * error con el texto de «error» (o el «status»). Sin «result» (la sesión murió a medias), sin fallo,
 * como en Claude.
 */
export function leerStreamDeAgy(texto: string): LecturaDelStream {
  const eventos = eventosDe(texto);
  const sesion = conversacionDeLosEventos(eventos);
  const resultado = ultimoResultado(eventos);
  const estado = campoTexto(resultado, 'status');
  // Sin «result» la sesión murió a medias: como en Claude, no se puede decir que fallara.
  if (resultado === undefined || estado === 'SUCCESS') return { sesion, fallo: undefined };
  return { sesion, fallo: falloDeAgy(campoTexto(resultado, 'error') ?? estado ?? SIN_ESTADO) };
}

/** Los textos con que un error de agy parece de cuota (no se ha podido medir uno real). */
export const TEXTO_DE_CUOTA = /quota|resource.?exhausted|rate.?limit|limit (reached|exceeded)/i;

/** El conversation_id del primer evento de las líneas que lo trae; para guardarlo en cuanto llega. */
export function conversacionDe(linea: string): string | undefined {
  return conversacionDeLosEventos(eventosDe(linea));
}

/**
 * Las capturas de agent-browser que hizo una sesión de agy, de su stream con la hora delante: la hora
 * de cada «step_update» de herramienta «run_command» cuya «CommandLine» pide «agent-browser …
 * screenshot» (la misma expresión que revision.ts usa con Bash). Una llamada sale dos veces en el
 * stream (ACTIVE y DONE): cuenta una, la de su paso.
 */
export function capturasDeAgy(stream: string): Date[] {
  // La clave es la conversación y el paso: la llamada sale en el stream con ACTIVE y con DONE, y una
  // sesión con subagentes lleva en el mismo stream pasos con el mismo número de conversaciones distintas.
  const capturas = new Map<string, Date>();
  for (const linea of stream.split('\n')) {
    for (const evento of eventoDeLaLinea(linea)) {
      const paso = pasoDeCaptura(evento);
      if (paso !== undefined && !capturas.has(paso)) capturas.set(paso, horaDeLaLinea(linea));
    }
  }
  return [...capturas.values()];
}

// ---------------------------------------------------------------------------
// La revisión que lanza el orquestador para los PR de agy
// ---------------------------------------------------------------------------

/** El informe de un revisor lanzado por el orquestador, como se guarda en revisiones/<ticket>.jsonl. */
export interface RevisionDeAgy {
  readonly revisor: Revisor;
  readonly fecha: string;
  /** El commit del carril que revisó: el siguiente revisor-codigo revisa solo desde ahí. */
  readonly commit: string;
  /** La primera línea del informe; undefined si la sesión no devolvió nada. */
  readonly veredicto: string | undefined;
  /** El fichero con el informe entero, para el hijo. */
  readonly informe: string;
}

/**
 * Desde qué commit revisa revisor-codigo: si su última revisión de este ticket (`previas`, en orden)
 * trajo hallazgos y su commit está en la rama del carril (`enLaRama`), solo el diff de corrección, desde
 * ese commit; si no, undefined: el PR entero desde origin/main.
 */
export function desdeDondeRevisar(
  revisor: Revisor,
  previas: readonly RevisionDeAgy[],
  enLaRama: (commit: string) => boolean,
): string | undefined {
  // Solo revisor-codigo revisa un diff de corrección: revisor-evidencia necesita el PR entero.
  if (revisor !== 'revisor-codigo') return undefined;
  const ultima = previas.findLast((previa) => previa.revisor === revisor);
  if (ultima?.veredicto === undefined || sinHallazgos(ultima.veredicto)) return undefined;
  return enLaRama(ultima.commit) ? ultima.commit : undefined;
}

/**
 * La petición de un revisor en una sesión de agy de solo lectura: el texto de su
 * .claude/agents/<revisor>.md sin la cabecera YAML, que no ejecute órdenes (lee con sus herramientas
 * de lectura; «--mode plan» se las niega y acabaría sin informe), que su informe empiece por «Sin
 * hallazgos» o por los hallazgos, y el diff, diciendo si es el del PR entero o solo el de corrección
 * desde `desde`.
 */
export function peticionDelRevisor(
  revisor: Revisor,
  {
    definicion,
    diff,
    desde,
  }: { readonly definicion: string; readonly diff: string; readonly desde: string | undefined },
): string {
  const que =
    desde === undefined
      ? 'el diff del PR entero, desde origin/main'
      : `solo el diff de corrección, desde el commit ${desde}: lo anterior ya lo revisaste`;
  return [
    sinCabecera(definicion),
    '---',
    `Esta sesión es de solo lectura (agy --mode plan) y la lanza el orquestador: eres ${revisor}. No ejecutes ` +
      'órdenes (ni git, ni make, ni npm): se deniegan y la sesión acabaría sin informe. Lee los ficheros con ' +
      'tus herramientas de lectura.',
    'Empieza tu informe por «Sin hallazgos» si no hay nada que señalar, o por «Hallazgos:» y la lista.',
    `Esto es ${que}:`,
    `<diff>\n${diff}\n</diff>`,
  ].join('\n\n');
}

/** Los argumentos del revisor: «-p», el modelo ligero del grupo, «--mode plan» y el stream. */
export function argumentosDelRevisor(peticion: string, grupo: GrupoDeAgy): string[] {
  return [...argumentosComunes(peticion, MODELOS_DE_AGY[grupo].ligero), '--mode', 'plan'];
}

/** El informe del revisor: la «response» del «result» de su stream; undefined si no la trae o está vacía. */
export function informeDelRevisor(stream: string): string | undefined {
  const informe = campoTexto(ultimoResultado(eventosDe(stream)), 'response');
  return informe === undefined || informe.trim() === '' ? undefined : informe;
}

/** La marca que la marcha deja en reports/ del carril cuando vuelve una cuenta de Claude con agy en marcha. */
export const MARCA_DE_VUELTA = 'reports/vuelve-claude';

// ---------------------------------------------------------------------------
// Auxiliares
// ---------------------------------------------------------------------------

type Evento = Readonly<Record<string, unknown>>;

const PREFIJO_DE_CUENTA = 'agy:';
const SIN_ESTADO = 'sin estado';
// La misma expresión que revision.ts usa con Bash, copiada: allí no se exporta.
const ORDEN_DE_CAPTURA = /agent-browser\b[^\n;&|]*\bscreenshot\b/;
// La cabecera YAML de un .claude/agents/<revisor>.md: de su primera línea «---» a la siguiente.
const CABECERA_YAML = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(\r?\n|$)/;

/** Los eventos de un stream guardado (o de un trozo de él): una línea JSON cada uno, con o sin la hora delante. */
function eventosDe(texto: string): Evento[] {
  return texto.split('\n').flatMap(eventoDeLaLinea);
}

/** El «result» del último evento «result»; undefined si la sesión no llegó a él. */
function ultimoResultado(eventos: readonly Evento[]): unknown {
  return eventos.findLast((evento) => evento['event'] === 'result')?.['result'];
}

function falloDeAgy(texto: string): Fallo {
  return TEXTO_DE_CUOTA.test(texto) ? { tipo: 'limite', reinicio: undefined } : { tipo: 'error', texto };
}

function cubetasDelGrupo(grupos: readonly unknown[], grupo: GrupoDeAgy): CubetaDeAgy[] {
  const delGrupo = grupos.find((candidato) => campoTexto(candidato, 'name') === NOMBRE_DEL_GRUPO[grupo]);
  const cubetas = campo(delGrupo, 'buckets');
  return Array.isArray(cubetas) ? cubetas.flatMap(cubetaDe) : [];
}

/** Una cubeta de «agy usage»; ninguna si no trae «id» o «remaining_fraction». */
function cubetaDe(cubeta: unknown): CubetaDeAgy[] {
  const id = campoTexto(cubeta, 'id');
  const restante = campo(cubeta, 'remaining_fraction');
  if (id === undefined || typeof restante !== 'number') return [];
  return [{ id, restante, reinicio: fechaValida(campoTexto(cubeta, 'reset_time')) }];
}

function fechaValida(texto: string | undefined): Date | undefined {
  if (texto === undefined) return undefined;
  const fecha = new Date(texto);
  return Number.isNaN(fecha.getTime()) ? undefined : fecha;
}

/** Agotada: por debajo del mínimo y sin que su reinicio haya pasado ya (la lectura puede ser de antes). */
function estaAgotada(cubeta: CubetaDeAgy, ahora: Date): boolean {
  if (cubeta.restante >= RESTANTE_MINIMO) return false;
  return cubeta.reinicio === undefined || cubeta.reinicio.getTime() > ahora.getTime();
}

function tieneCuota(cubetas: readonly CubetaDeAgy[], ahora: Date): boolean {
  return cubetas.length > 0 && cubetas.every((cubeta) => !estaAgotada(cubeta, ahora));
}

/** El reinicio más tardío de las cubetas agotadas del grupo que lo dicen: hasta entonces, el grupo no vale. */
function reinicioDelGrupo(cubetas: readonly CubetaDeAgy[]): Date | undefined {
  const reinicios = cubetas
    .filter((cubeta) => cubeta.restante < RESTANTE_MINIMO)
    .flatMap((cubeta) => cubeta.reinicio ?? []);
  return reinicios.length === 0 ? undefined : new Date(Math.max(...reinicios.map((reinicio) => reinicio.getTime())));
}

/** Los argumentos de «agy» que valen para una sesión de ticket y para un revisor; el modo lo añade cada uno. */
function argumentosComunes(texto: string, modelo: string): string[] {
  return ['-p', texto, '--model', modelo, '--output-format', 'stream-json'];
}

/** El conversation_id del primer evento que lo trae: el «init» lo lleva arriba; el resto, dentro de su «event». */
function conversacionDeLosEventos(eventos: readonly Evento[]): string | undefined {
  return eventos.flatMap(idDelEvento).at(0);
}

function idDelEvento(evento: Evento): string[] {
  const id = [evento, evento['step_update'], evento['result']]
    .map((lugar) => campoTexto(lugar, 'conversation_id'))
    .find((candidato) => candidato !== undefined && candidato !== '');
  return id === undefined ? [] : [id];
}

/** La clave de un paso «run_command» que pide una captura (conversación y paso); undefined si no es uno. */
function pasoDeCaptura(evento: Evento): string | undefined {
  const paso = evento['event'] === 'step_update' ? evento['step_update'] : undefined;
  if (campoTexto(paso, 'tool_name') !== 'run_command') return undefined;
  const orden = campo(campo(campo(paso, 'tool_info'), 'parameters'), 'CommandLine');
  if (typeof orden !== 'string' || !ORDEN_DE_CAPTURA.test(orden)) return undefined;
  return `${campoTexto(paso, 'conversation_id') ?? ''}:${String(campo(paso, 'step_index'))}`;
}

/** La hora que procesos.ts escribe delante de la línea del stream; sin ella (o ilegible), la época: no cuenta. */
function horaDeLaLinea(linea: string): Date {
  const hora = new Date(linea.slice(0, Math.max(0, linea.indexOf('\t'))));
  return Number.isNaN(hora.getTime()) ? new Date(0) : hora;
}

function sinCabecera(definicion: string): string {
  return definicion.replace(CABECERA_YAML, '').trim();
}
