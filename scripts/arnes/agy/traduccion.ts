// La traducción entre los hooks de agy (la CLI de Antigravity) y los de Claude Code (ticket
// arnes-motor-agy). agy llama a un solo adaptador (adaptador.ts) desde .agents/hooks.json; el
// adaptador traduce su entrada a la de Claude Code, llama a los hooks de .claude/settings.json que
// tocan, como los llamaría Claude Code, y traduce sus respuestas. Así, un hook nuevo o cambiado vale
// para los dos motores. Aquí solo hay funciones puras: leer la entrada, los ajustes y los transcripts
// y lanzar los hooks lo hace adaptador.ts.
//
// Lo medido con agy 1.5.30 (13-12-2026, entradas grabadas en tests/arnes/agy-grabado/):
//   - la entrada llega en camelCase: «conversationId», «cwd», «transcriptPath», «hookEventName»,
//     «toolCall» ({ id, name, args }) en PreToolUse y PostToolUse, «result» y «error» en
//     PostToolUse, y «continuationActive», «terminationReason» y «fullyIdle» en Stop;
//   - las herramientas: read_file { Path, StartLine?, EndLine? }, write_file { Path, Content },
//     edit_file { Path, Target, Replacement } y run_command { CommandLine };
//   - un PreToolUse niega solo con «{"decision":"deny","reason":…}» en stdout. Un hook que sale con
//     código distinto de 0 (también el 2) o que no responde un JSON válido falla, y agy deja pasar la
//     herramienta: por eso el adaptador falla cerrado él mismo (respuestaDeFallo);
//   - un Stop sigue con «{"decision":"continue","reason":…}», y el motivo le llega al modelo;
//   - un PostToolUse no bloquea: lo que el hook quiere decir al modelo va en «overwriteResult», que
//     sustituye la salida de la herramienta (se le añade detrás);
//   - SessionStart añade contexto con «injectSteps: [{ systemMessage: { systemMessage } }]»;
//   - el transcript de agy («transcriptPath», JSONL) trae en cada «PLANNER_RESPONSE» sus
//     «input_tokens» y «cache_read_tokens» (su suma es el contexto de esa llamada) y, en «content», el
//     texto de la respuesta.
import path from 'node:path';
import { campo, campoTexto } from '../comun/entrada-hook.ts';
import { parsearLineas } from '../comun/jsonl.ts';

type Registro = Readonly<Record<string, unknown>>;

function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

/** Los eventos de agy que el adaptador atiende, cada uno con el de Claude Code que le corresponde. */
export const EVENTOS_DE_AGY = ['SessionStart', 'PreToolUse', 'PostToolUse', 'Stop'] as const;
export type EventoDeAgy = (typeof EVENTOS_DE_AGY)[number];

export function esEventoDeAgy(valor: unknown): valor is EventoDeAgy {
  return (EVENTOS_DE_AGY as readonly unknown[]).includes(valor);
}

/** Una herramienta con el nombre y la entrada que le daría Claude Code. */
export interface HerramientaDeClaude {
  readonly nombre: string;
  readonly entrada: Readonly<Record<string, unknown>>;
}

/**
 * La herramienta de Claude Code que corresponde a la llamada de agy («toolCall»): read_file → Read
 * { file_path, offset?, limit? }, write_file → Write { file_path, content }, edit_file → Edit
 * { file_path, old_string, new_string } y run_command → Bash { command }. Cualquier otra conserva su
 * nombre y sus argumentos: así solo la ven los hooks de Claude Code con matcher «*».
 * undefined si `llamada` no trae «name».
 */
export function herramientaDeClaude(llamada: unknown): HerramientaDeClaude | undefined {
  const nombre = campoTexto(llamada, 'name');
  if (nombre === undefined) return undefined;
  const argumentos = campo(llamada, 'args');
  const args: Registro = esRegistro(argumentos) ? argumentos : {};
  switch (nombre) {
    case 'read_file':
      return { nombre: 'Read', entrada: entradaDeRead(args) };
    case 'write_file':
      return { nombre: 'Write', entrada: { file_path: args['Path'], content: args['Content'] } };
    case 'edit_file':
      return {
        nombre: 'Edit',
        entrada: { file_path: args['Path'], old_string: args['Target'], new_string: args['Replacement'] },
      };
    case 'run_command':
      return { nombre: 'Bash', entrada: { command: args['CommandLine'] } };
    default:
      return { nombre, entrada: args };
  }
}

/** Lo que el adaptador saca de fuera de la entrada de agy para completar la de Claude Code. */
export interface Complementos {
  /** Un transcript con el formato del de Claude Code (transcriptDeClaude), escrito en un temporal. */
  readonly transcript: string | undefined;
  /** El texto de la última respuesta del modelo (ultimoMensaje), para el Stop. */
  readonly ultimoMensaje: string | undefined;
}

/**
 * La entrada de Claude Code para `eventoDeClaude` a partir de la de agy: «session_id» (conversationId),
 * «cwd», «hook_event_name» y «transcript_path» (el de los complementos). En PreToolUse y
 * PostToolUse, «tool_name» y «tool_input» (herramientaDeClaude) y, en PostToolUse, «tool_response»
 * («result»). En Stop, «last_assistant_message» y «stop_hook_active» (continuationActive). En
 * ConfigChange, «source»: «project_settings».
 */
export function entradaDeClaude(
  entrada: unknown,
  eventoDeClaude: string,
  complementos: Complementos,
): Record<string, unknown> {
  const delEvento = camposDelEvento(entrada, eventoDeClaude, complementos);
  return sinIndefinidos({
    session_id: campoTexto(entrada, 'conversationId'),
    cwd: campoTexto(entrada, 'cwd'),
    hook_event_name: eventoDeClaude,
    transcript_path: complementos.transcript,
    ...delEvento,
  });
}

/**
 * Las órdenes de los hooks de `evento` en los ajustes de Claude Code (el JSON de .claude/settings.json)
 * cuyo matcher acepta `herramienta`, en su orden. Un matcher vacío, ausente o «*» acepta todas; si no,
 * es una lista de nombres separados por «|», que se comparan enteros. Sin herramienta (SessionStart,
 * Stop, ConfigChange), valen todas las del evento.
 */
export function ordenesDeLosHooks(ajustes: unknown, evento: string, herramienta: string | undefined): string[] {
  const grupos = campo(campo(ajustes, 'hooks'), evento);
  if (!Array.isArray(grupos)) return [];
  return grupos
    .filter((grupo) => aceptaLaHerramienta(campoTexto(grupo, 'matcher'), herramienta))
    .flatMap(ordenesDelGrupo);
}

/**
 * ¿Escribe la llamada (ya traducida) en la configuración de agy? Son «.agents/hooks.json» del checkout
 * `cwd` y, en `casa`, «.gemini/config/hooks.json», «.gemini/settings.json» y
 * «.gemini/antigravity-cli/settings.json». Para Claude Code, cambiar su configuración durante la
 * conversación lo atiende el hook ConfigChange (bloquear-config); agy no tiene ese evento, así que el
 * adaptador llama a esos hooks antes de una edición así.
 */
export function escribeLaConfiguracion(
  herramienta: HerramientaDeClaude,
  { cwd, casa }: { readonly cwd: string; readonly casa: string },
): boolean {
  // Solo Write y Edit cambian un fichero por su ruta: Bash lo cubre proteger-rutas, y Read no escribe.
  if (herramienta.nombre !== 'Write' && herramienta.nombre !== 'Edit') return false;
  const ruta = herramienta.entrada['file_path'];
  if (typeof ruta !== 'string') return false;
  return rutasDeLaConfiguracion(cwd, casa).includes(path.resolve(cwd, ruta));
}

/** Lo que devolvió un hook de Claude Code al lanzarlo. */
export interface SalidaDeHook {
  readonly codigo: number | null;
  readonly stdout: string;
  readonly stderr: string;
}

/**
 * La respuesta para agy a partir de lo que devolvieron los hooks de Claude Code, en orden:
 *   - PreToolUse (y los ConfigChange que se lanzan antes de una edición de la configuración): niega
 *     («decision: deny», con los motivos juntos) si alguno niega: «permissionDecision: deny»,
 *     «decision: block», o un código distinto de 0 (Claude Code bloquea con el 2; ejecutarHook sale
 *     con él si falla), con su stderr como motivo. Si no, «decision: allow».
 *   - PostToolUse: «overwriteResult» con `resultado` y, detrás, lo que los hooks dicen al modelo
 *     («additionalContext», el «reason» de un «decision: block»), si dicen algo; si no, {}.
 *   - SessionStart: «injectSteps» con un «systemMessage» por cada «additionalContext»; si no hay, {}.
 *   - Stop: «decision: continue» con el «reason» del primer hook que bloquea («decision: block» o
 *     código 2); si no, {}.
 */
export function respuestaParaAgy(
  evento: EventoDeAgy,
  salidas: readonly SalidaDeHook[],
  { resultado }: { readonly resultado: string | undefined },
): Record<string, unknown> {
  switch (evento) {
    case 'PreToolUse':
      return respuestaDePreToolUse(salidas);
    case 'PostToolUse':
      return respuestaDePostToolUse(salidas, resultado);
    case 'SessionStart':
      return respuestaDeSessionStart(salidas);
    case 'Stop':
      return respuestaDeStop(salidas);
  }
}

/**
 * La respuesta cuando el propio adaptador falla: en PreToolUse niega (fallar cerrado, como
 * ejecutarHook en Claude Code), porque agy deja pasar la herramienta si el hook falla; en los demás
 * eventos, {}: ni el aviso de contexto ni el anuncio valen un bloqueo, y un Stop que no se deja parar
 * dejaría la sesión dando vueltas.
 */
export function respuestaDeFallo(evento: EventoDeAgy, error: unknown): Record<string, unknown> {
  if (evento !== 'PreToolUse') return {};
  const causa = error instanceof Error ? error.message : String(error);
  return { decision: 'deny', reason: `${MOTIVO_DE_FALLO}: ${causa}` };
}

/**
 * Los tokens de contexto de la última llamada al modelo según el transcript de agy: «input_tokens»
 * más «cache_read_tokens» de su último «PLANNER_RESPONSE». undefined si no hay ninguno.
 */
export function tokensDeAgy(transcript: string): number | undefined {
  const llamada = respuestasDelModelo(transcript).findLast(
    (respuesta) => typeof respuesta['input_tokens'] === 'number',
  );
  if (llamada === undefined) return undefined;
  return numeroOCero(llamada['input_tokens']) + numeroOCero(llamada['cache_read_tokens']);
}

/** El «content» del último «PLANNER_RESPONSE» del transcript de agy que lo trae; undefined si ninguno. */
export function ultimoMensajeDeAgy(transcript: string): string | undefined {
  const contenidos = respuestasDelModelo(transcript).map((respuesta) => respuesta['content']);
  return contenidos.findLast((contenido) => typeof contenido === 'string');
}

/**
 * Un transcript con el formato del de Claude Code, para los hooks que miden el contexto
 * (tokensDelTranscript, comun/relevo.ts): una sola línea «assistant» con «message.usage.input_tokens»
 * igual a `tokens`. Vacío si no se saben los tokens.
 */
export function transcriptDeClaude(tokens: number | undefined): string {
  if (tokens === undefined) return '';
  const linea = { type: 'assistant', message: { usage: { input_tokens: tokens } } };
  return `${JSON.stringify(linea)}\n`;
}

/**
 * El aviso que el adaptador añade una vez por conversación, tras una herramienta, cuando el orquestador
 * ha dejado la marca de que vuelve a haber una cuenta de Claude (orquestador/agy.ts, MARCA_DE_VUELTA):
 * que acabe el paso en curso, commitee, escriba reports/relevo.md con sus siete apartados (CLAUDE.md) y
 * termine. Claude sigue en la sesión siguiente con esa nota.
 */
export const AVISO_DE_VUELTA_DE_CLAUDE =
  'Ha vuelto una cuenta de Claude: acaba el paso en curso, commitea, escribe reports/relevo.md con sus ' +
  'siete apartados (CLAUDE.md, «El relevo») y termina sin empezar nada nuevo. Claude sigue el ticket en ' +
  'la sesión siguiente, con esa nota.';

// ---------------------------------------------------------------------------
// Auxiliares
// ---------------------------------------------------------------------------

/**
 * read_file { Path, StartLine?, EndLine? } → Read { file_path, offset?, limit? }. «offset» es la primera
 * línea y «limit», cuántas se leen: las del tramo de StartLine a EndLine, ambas incluidas. Sin StartLine,
 * el tramo empieza en la 1; sin EndLine, no hay límite. Así indice-markdown ve el límite de una lectura por tramos.
 */
function entradaDeRead(args: Registro): Record<string, unknown> {
  const inicio = args['StartLine'];
  const fin = args['EndLine'];
  return sinIndefinidos({
    file_path: args['Path'],
    offset: typeof inicio === 'number' ? inicio : undefined,
    limit: typeof fin === 'number' ? fin - (typeof inicio === 'number' ? inicio : 1) + 1 : undefined,
  });
}

/** El objeto sin las claves que valen undefined: así la entrada de Claude Code solo trae lo que se sabe. */
function sinIndefinidos(campos: Registro): Record<string, unknown> {
  return Object.fromEntries(Object.entries(campos).filter(([, valor]) => valor !== undefined));
}

/** Lo que cambia de un evento a otro en la entrada de Claude Code (lo común lo pone entradaDeClaude). */
function camposDelEvento(entrada: unknown, evento: string, complementos: Complementos): Record<string, unknown> {
  if (evento === 'PreToolUse' || evento === 'PostToolUse') {
    const herramienta = herramientaDeClaude(campo(entrada, 'toolCall'));
    const respuesta = evento === 'PostToolUse' ? { tool_response: campo(entrada, 'result') } : {};
    return { tool_name: herramienta?.nombre, tool_input: herramienta?.entrada, ...respuesta };
  }
  if (evento === 'Stop') {
    return {
      last_assistant_message: complementos.ultimoMensaje,
      stop_hook_active: campo(entrada, 'continuationActive') === true,
    };
  }
  // bloquear-config distingue por «source» de dónde viene el cambio: la configuración de agy es la del proyecto.
  return evento === 'ConfigChange' ? { source: 'project_settings' } : {};
}

/** Un matcher vacío, ausente o «*» acepta todas las herramientas; si no, es una lista de nombres con «|». */
function aceptaLaHerramienta(matcher: string | undefined, herramienta: string | undefined): boolean {
  if (herramienta === undefined || matcher === undefined || matcher === '' || matcher === '*') return true;
  return matcher.split('|').includes(herramienta);
}

/** Las órdenes de un grupo de hooks de los ajustes ({ matcher, hooks: [{ type, command }] }). */
function ordenesDelGrupo(grupo: unknown): string[] {
  const hooks = campo(grupo, 'hooks');
  if (!Array.isArray(hooks)) return [];
  return hooks.flatMap((hook) => {
    const orden = campoTexto(hook, 'command');
    return orden === undefined ? [] : [orden];
  });
}

function rutasDeLaConfiguracion(cwd: string, casa: string): string[] {
  return [
    path.resolve(cwd, '.agents', 'hooks.json'),
    path.resolve(casa, '.gemini', 'config', 'hooks.json'),
    path.resolve(casa, '.gemini', 'settings.json'),
    path.resolve(casa, '.gemini', 'antigravity-cli', 'settings.json'),
  ];
}

// Claude Code bloquea con el código 2; ejecutarHook (comun/entrada-hook.ts) sale con él si un hook falla.
const CODIGO_DE_BLOQUEO = 2;
const MOTIVO_SIN_TEXTO = 'el hook lo bloquea sin dar un motivo';
const MOTIVO_DE_FALLO = 'El adaptador de agy ha fallado y, por seguridad, no deja pasar la herramienta';

/** La salida estándar del hook como JSON; undefined si está vacía o no es un objeto JSON. */
function jsonDeLaSalida(salida: SalidaDeHook): Registro | undefined {
  const texto = salida.stdout.trim();
  if (texto === '') return undefined;
  try {
    const valor = JSON.parse(texto) as unknown;
    return esRegistro(valor) ? valor : undefined;
  } catch {
    // Un hook que imprime otra cosa que JSON no dice nada que agy pueda usar.
    return undefined;
  }
}

/** El motivo si el JSON del hook bloquea («permissionDecision: deny» o «decision: block»). */
function motivoDelJson(salida: SalidaDeHook): string | undefined {
  const json = jsonDeLaSalida(salida);
  const especifico = campo(json, 'hookSpecificOutput');
  if (campo(especifico, 'permissionDecision') === 'deny') {
    return campoTexto(especifico, 'permissionDecisionReason') ?? MOTIVO_SIN_TEXTO;
  }
  return campo(json, 'decision') === 'block' ? (campoTexto(json, 'reason') ?? MOTIVO_SIN_TEXTO) : undefined;
}

/** El motivo si el hook salió con un código distinto de 0 (también null: lo mató una señal): su stderr. */
function motivoDelCodigo(salida: SalidaDeHook): string | undefined {
  if (salida.codigo === 0) return undefined;
  const texto = salida.stderr.trim();
  return texto === '' ? `el hook salió con el código ${String(salida.codigo)}` : texto;
}

/** Lo que el hook dice al modelo sin bloquear: su «additionalContext» y el «reason» de un «decision: block». */
function dichoAlModelo(salida: SalidaDeHook): string[] {
  const json = jsonDeLaSalida(salida);
  const contexto = campoTexto(campo(json, 'hookSpecificOutput'), 'additionalContext');
  const motivo = campo(json, 'decision') === 'block' ? campoTexto(json, 'reason') : undefined;
  return [contexto, motivo].flatMap((texto) => (texto === undefined || texto === '' ? [] : [texto]));
}

function respuestaDePreToolUse(salidas: readonly SalidaDeHook[]): Record<string, unknown> {
  const motivos = salidas.flatMap((salida) => motivoDelCodigo(salida) ?? motivoDelJson(salida) ?? []);
  return motivos.length === 0 ? { decision: 'allow' } : { decision: 'deny', reason: motivos.join('\n') };
}

function respuestaDePostToolUse(
  salidas: readonly SalidaDeHook[],
  resultado: string | undefined,
): Record<string, unknown> {
  const avisos = salidas.flatMap(dichoAlModelo);
  if (avisos.length === 0) return {};
  // overwriteResult sustituye la salida de la herramienta: lleva primero la suya, para no perderla.
  return {
    overwriteResult: [resultado, ...avisos].filter((texto) => texto !== undefined && texto !== '').join('\n\n'),
  };
}

function respuestaDeSessionStart(salidas: readonly SalidaDeHook[]): Record<string, unknown> {
  const mensajes = salidas.flatMap((salida) => {
    const contexto = campoTexto(campo(jsonDeLaSalida(salida), 'hookSpecificOutput'), 'additionalContext');
    return contexto === undefined || contexto === '' ? [] : [{ systemMessage: { systemMessage: contexto } }];
  });
  return mensajes.length === 0 ? {} : { injectSteps: mensajes };
}

function respuestaDeStop(salidas: readonly SalidaDeHook[]): Record<string, unknown> {
  const motivos = salidas.flatMap((salida) => {
    const motivo = salida.codigo === CODIGO_DE_BLOQUEO ? motivoDelCodigo(salida) : motivoDelJson(salida);
    return motivo === undefined ? [] : [motivo];
  });
  return motivos[0] === undefined ? {} : { decision: 'continue', reason: motivos[0] };
}

/** Las respuestas del modelo del transcript de agy («PLANNER_RESPONSE»), en orden. */
function respuestasDelModelo(transcript: string): Registro[] {
  // Solo se interpretan las líneas que pueden serlo: el transcript puede pesar varios MB.
  const lineas = transcript.split('\n').filter((linea) => linea.includes('PLANNER_RESPONSE'));
  return parsearLineas(lineas.join('\n'), esRegistro).filter((linea) => linea['type'] === 'PLANNER_RESPONSE');
}

function numeroOCero(valor: unknown): number {
  return typeof valor === 'number' ? valor : 0;
}
