// El stream de una sesión («claude -p --output-format stream-json --verbose»): su session_id y, si
// falló, por qué. Vale para las sesiones de los tickets y para la sonda en Haiku de las cuentas.
//
// Lo medido (06-12-2026, CLI 2.1.337; transcripts de ~/.claude/projects/): con el límite agotado,
// llega un «assistant» con «"error":"rate_limit"» y el «result» trae «"subtype":"success",
// "is_error":true» y el texto «You've hit your 5-hour limit · resets 10pm (Europe/Madrid)». Los
// «rate_limit_event» traen «rate_limit_info» con «status» («allowed» o «rejected») y «resetsAt»
// (epoch en segundos), y además «unifiedWindows» con lo mismo por ventana. Una cuenta que la
// organización ha cortado (11-12-2026) dice «Your organization has disabled Claude subscription
// access for Claude Code».

/** Por qué falló una sesión. */
export type Fallo =
  /** La cuenta llegó a su límite; `reinicio`, cuándo se reinicia, si el stream lo dice. */
  | { readonly tipo: 'limite'; readonly reinicio: Date | undefined }
  /** La cuenta no vale, por otra cosa que el límite. */
  | { readonly tipo: 'cuenta'; readonly texto: string }
  /** Cualquier otro error (un corte de red, un fallo de la API…). */
  | { readonly tipo: 'error'; readonly texto: string };

export interface LecturaDelStream {
  /** El session_id, para buscar su parada en el registro y para «--resume». */
  readonly sesion: string | undefined;
  /** undefined si el resultado no trae «is_error» (o no hay resultado: la sesión murió a medias). */
  readonly fallo: Fallo | undefined;
}

type Evento = Readonly<Record<string, unknown>>;

// La misma que usa el producto (src/infraestructura/mate/claude-code-en-pc.ts), copiada: el arnés no
// importa de src/. «usage limit» a secas no vale: un 429 pasajero dice «not your usage limit».
const TEXTO_DE_LIMITE = /hit your [^\n]*limit|limit reached|rate limit/i;
const TEXTO_DE_CUENTA_CAIDA = /has disabled Claude subscription access/i;

/** Lee el stream guardado, una línea por evento, con o sin la hora delante. */
export function leerStream(texto: string): LecturaDelStream {
  const eventos = texto.split('\n').flatMap(eventoDeLaLinea);
  const sesion = sesionDe(eventos);
  const resultado = eventos.findLast((evento) => evento['type'] === 'result');
  if (resultado?.['is_error'] !== true) return { sesion, fallo: undefined };
  return { sesion, fallo: falloDe(eventos, resultado) };
}

/** El session_id del primer evento que lo trae; para guardarlo en cuanto llega, línea a línea. */
export function sesionDe(eventos: readonly Evento[]): string | undefined {
  const id = eventos.map((evento) => evento['session_id']).find((valor) => typeof valor === 'string');
  return typeof id === 'string' ? id : undefined;
}

export function eventoDeLaLinea(linea: string): Evento[] {
  const inicio = linea.indexOf('{');
  if (inicio === -1) return [];
  try {
    const valor = JSON.parse(linea.slice(inicio)) as unknown;
    return typeof valor === 'object' && valor !== null ? [valor as Evento] : [];
  } catch {
    // Una línea cortada (la sesión murió a medias) no impide leer las demás.
    return [];
  }
}

function falloDe(eventos: readonly Evento[], resultado: Evento): Fallo {
  const texto = textoDelError(eventos, resultado);
  const reinicio = reinicioDe(eventos.findLast((evento) => evento['type'] === 'rate_limit_event'));
  const conRateLimit = eventos.some((evento) => evento['error'] === 'rate_limit');
  if (TEXTO_DE_LIMITE.test(texto) || conRateLimit || reinicio !== undefined) return { tipo: 'limite', reinicio };
  if (TEXTO_DE_CUENTA_CAIDA.test(texto)) return { tipo: 'cuenta', texto };
  return { tipo: 'error', texto };
}

/** El texto del «result» o, si no lo trae, el «api_error» del último evento que lo tiene. */
function textoDelError(eventos: readonly Evento[], resultado: Evento): string {
  if (typeof resultado['result'] === 'string' && resultado['result'] !== '') return resultado['result'];
  const conError = eventos.findLast((evento) => typeof evento['api_error'] === 'string');
  return typeof conError?.['api_error'] === 'string' ? conError['api_error'] : 'is_error';
}

/**
 * Cuándo se reinicia el límite según el evento: su «resetsAt» si su «status» es «rejected»; si no,
 * el más tardío de las ventanas rechazadas de «unifiedWindows». undefined si no rechaza nada.
 */
function reinicioDe(evento: Evento | undefined): Date | undefined {
  const info = evento?.['rate_limit_info'] as
    { status?: unknown; resetsAt?: unknown; unifiedWindows?: Record<string, unknown> } | undefined;
  if (info === undefined) return undefined;
  const reinicios = [info, ...Object.values(info.unifiedWindows ?? {})].flatMap((ventana) => {
    const { status, resetsAt } = ventana as { status?: unknown; resetsAt?: unknown };
    return status === 'rejected' && typeof resetsAt === 'number' ? [resetsAt] : [];
  });
  return reinicios.length === 0 ? undefined : new Date(Math.max(...reinicios) * 1000);
}
