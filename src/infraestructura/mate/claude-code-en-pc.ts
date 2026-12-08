import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type {
  ClaudeCode,
  EventoInicioSesion,
  PeticionDeNombres,
  PeticionDeRedaccion,
  ProcesoInicioSesion,
  RedactorIa,
} from '../../aplicacion/comun/puertos.ts';
import { LimiteDeUsoDeLaIa } from '../../aplicacion/mate/limite-de-uso.ts';
import { MS_PLAZO_ESTADO_CLAUDE_CODE, MS_PLAZO_REDACCION_CLAUDE_CODE } from '../../dominio/comun/unidades.ts';
import { ESQUEMA_DE_LOS_NOMBRES, ESQUEMA_DEL_CONTENIDO } from './esquema-del-contenido.ts';

// Claude Code instalado en el PC: el inicio de sesión (MATE-8), su estado y el redactor de borradores
// (PANT, «Adaptadores»; MATE, «Mecanismo» 2).

export interface OpcionesClaudeCode {
  /** Ruta absoluta de `config/peticion-ia.md`: el texto que encabeza cada petición. Se lee en cada `redactar`. */
  readonly rutaPeticion: string;
  /** El programa que se lanza; se busca en el `PATH`. Por defecto, `claude`. */
  readonly ejecutable?: string;
  /** Lo que se espera a una redacción antes de cortarla y rechazar. Por defecto, 600 000 ms. */
  readonly plazoRedaccionMs?: number;
  /** El modelo de la redacción (`--model`: un alias como `opus` o `sonnet`, o un nombre completo). Por defecto, `opus`. */
  readonly modelo?: string;
  /** El esfuerzo de la redacción (`--effort`: `low`, `medium`, `high`, `xhigh` o `max`). Por defecto, `low`. */
  readonly esfuerzo?: string;
}

/**
 * Claude Code más lo que necesita la composición para decidir `leerIa` (ticket `pant-adaptadores`,
 * «## Decisiones»): `leerIa: () => (claude.haySesion() ? claude.redactor : undefined)`.
 */
export interface ClaudeCodeEnPc extends ClaudeCode {
  /**
   * Si la última vez que se supo había sesión, sin esperar a nada. Empieza en `false`: la composición llama a
   * `estado()` una vez al arrancar. Cambia con `estado()` y cuando termina bien un inicio de sesión.
   */
  haySesion(): boolean;
  readonly redactor: RedactorIa;
}

/**
 * - **`estado()`** lanza `<ejecutable> auth status --json` y lee de su salida estándar `loggedIn` (un
 *   booleano), también si el proceso sale con código distinto de 0 (con la sesión cerrada puede hacerlo).
 *   Si el programa no está, o la salida no es JSON o no trae `loggedIn`, da `{ iniciada: false }`; nunca
 *   rechaza. Guarda el resultado para `haySesion()`. No devuelve `cuenta`: la cuenta no sale de la aplicación
 *   (MATE-8.5) y el JSON del programa lleva el correo.
 * - **`iniciarSesion(alRecibir)`** lanza `<ejecutable> auth login --claudeai` con las tres tuberías abiertas.
 *   Cada trozo de la salida estándar y de la de error llega como `{ tipo: 'salida', texto }`, en orden. La
 *   primera vez que lo que ha salido hasta entonces casa con `/(paste|enter)[^\n]*code|code[^\n]*(paste|here)/i`
 *   da `{ tipo: 'pide_codigo' }` (la CLI espera el código en su entrada; la expresión se contrastó a mano con la
 *   CLI real el 06-12-2026). Al cerrarse el proceso da una sola vez `{ tipo: 'terminado', exito }`, con
 *   `exito` si salió con código 0; si no se puede lanzar, da `terminado` con `exito: false`. Si termina con
 *   éxito, `haySesion()` pasa a `true` antes de avisar. `enviar(codigo)` escribe `codigo` y un salto de línea
 *   en su entrada; `cortar()` lo termina con SIGTERM. Ninguno de los dos hace nada si el proceso ya terminó.
 * - **`redactor.redactar(peticion)`**: crea una carpeta temporal y escribe ahí el documento (`documento.pdf`
 *   con el `pdf`, o `documento.txt` con el `texto`). Lanza `<ejecutable> -p --tools Read --allowedTools Read
 *   --no-session-persistence --output-format json --json-schema <ESQUEMA_DEL_CONTENIDO>` con esa carpeta como directorio de
 *   trabajo, y le pasa por la entrada estándar el texto de `rutaPeticion` y, a continuación, el nombre del
 *   documento, su fichero, `aprobado` y, si lo hay, `reservadosDe`, en JSON. Del JSON que escribe el
 *   programa devuelve `structured_output`. Rechaza con un `Error` (sin la salida en bruto, que puede llevar
 *   texto del documento) si no se puede lanzar, sale con error, `is_error` es verdadero, no hay
 *   `structured_output` o pasa el plazo (lo corta). Borra la carpeta temporal en todos los casos.
 *   `ESQUEMA_DEL_CONTENIDO` (esquema-del-contenido.ts) es la forma exacta del formato del contenido (contenido.ts): un objeto con las listas `objetivos`
 *   (con sus `ejemplos_resueltos`), `ejemplos_resueltos` aparte, `items` (con `respuesta` de opciones, de
 *   aceptadas o numérica), `categorias` y `tareas` (con `rubrica`), cada pieza con sus propiedades obligatorias. Las
 *   reglas que un esquema no dice (opciones repetidas, `correcta` entre las `opciones`, SVG) las sigue decidiendo
 *   la aplicación (MATE-2.3). Añade siempre `--model` y `--effort` a la orden: los de `modelo` y `esfuerzo` o, sin ellos,
 *   `opus` y `low` (decisión 9 de `pant-cierre`, 06-12-2026: la más rápida y barata de las medidas).
 *   El bloque JSON de la entrada lleva además el `catalogoDeIconos` de la petición (MATE-10.3, O2).
 *   **Con una `PeticionDeNombres`** (la que tiene `nombresDe`, MATE-10.7, O3) no hay documento: no se escribe ningún
 *   fichero (la carpeta temporal queda vacía y se borra igual), el bloque JSON lleva `nombresDe` y `catalogoDeIconos` y
 *   nada más, y el esquema es `ESQUEMA_DE_LOS_NOMBRES` (`{ objetivos: [{ id, nombre, icono, iconos_sugeridos }] }`). El
 *   resto (orden, modelo, plazo, errores) es igual.
 */
export function crearClaudeCodeEnPc(opciones: OpcionesClaudeCode): ClaudeCodeEnPc {
  const ejecutable = opciones.ejecutable ?? EJECUTABLE_POR_DEFECTO;
  const plazoRedaccionMs = opciones.plazoRedaccionMs ?? MS_PLAZO_REDACCION_CLAUDE_CODE;
  // Lo último que se supo de la sesión: `haySesion()` lo lee sin esperar a ningún proceso.
  let haySesion = false;
  return {
    haySesion: () => haySesion,
    async estado() {
      const ejecucion = await ejecutarCapturando({
        ejecutable,
        argumentos: ARGUMENTOS_ESTADO,
        plazoMs: MS_PLAZO_ESTADO_CLAUDE_CODE,
        cwd: process.cwd(),
        entrada: '',
      });
      // Con la sesión cerrada el programa puede salir con código 1 y aun así decir `loggedIn: false`: el código
      // de salida no cuenta, solo lo que dice. Se devuelve solo `iniciada`: el JSON lleva el correo y la cuenta
      // no sale de la aplicación (MATE-8.5).
      haySesion = ejecucion.tipo === 'salio' && leerLoggedIn(ejecucion.salida);
      return { iniciada: haySesion };
    },
    iniciarSesion(alRecibir) {
      return lanzarInicioDeSesion(ejecutable, alRecibir, () => {
        haySesion = true;
      });
    },
    redactor: {
      redactar: (peticion) =>
        redactarEnCarpetaTemporal(
          {
            ejecutable,
            plazoMs: plazoRedaccionMs,
            rutaPeticion: opciones.rutaPeticion,
            opcionesDeLaCli: opcionesDeLaCli(opciones),
          },
          peticion,
        ),
    },
  };
}

export const EJECUTABLE_POR_DEFECTO = 'claude';
const ARGUMENTOS_ESTADO = ['auth', 'status', '--json'];
const ARGUMENTOS_INICIO_SESION = ['auth', 'login', '--claudeai'];
const NOMBRE_DEL_DOCUMENTO = 'documento';

// Lo que la salida del inicio de sesión dice cuando espera el código (contrastado a mano con la CLI real el
// 06-12-2026).
const PIDE_CODIGO = /(paste|enter)[^\n]*code|code[^\n]*(paste|here)/i;

// Lo que la salida de `claude -p` dice, en su campo `result` y con `is_error` a `true`, cuando la cuenta ha llegado a
// su límite de uso. Contrastado el 06-12-2026 con la CLI 2.1.337 de esta máquina: el límite real acaba en
// `{"type":"result","subtype":"success","is_error":true,"result":"You've hit your 5-hour limit · resets 10pm (Europe/Madrid)"}`
// (antes llega un mensaje `assistant` con `"error":"rate_limit"`); la CLI compone «You've hit your » con el nombre del
// límite («5-hour», «weekly», «monthly spend»…), así que se busca «hit your … limit» y no una frase fija. «limit
// reached» y «rate limit» siguen por las versiones anteriores. No vale «usage limit» a secas: la CLI tiene un aviso de
// 429 pasajero, «Server is temporarily limiting requests (not your usage limit)», que no es un límite de la cuenta.
const LIMITE_DE_USO = /hit your [^\n]*limit|limit reached|rate limit/i;

// ---------------------------------------------------------------------------------------------------------
// Procesos
// ---------------------------------------------------------------------------------------------------------

export interface Lanzamiento {
  readonly ejecutable: string;
  readonly argumentos: readonly string[];
  readonly plazoMs: number;
  readonly cwd: string;
  /** Lo que se escribe en la entrada del programa antes de cerrarla. */
  readonly entrada: string;
}

/** Cómo acabó un programa. Se resuelve siempre: nunca rechaza, para que cada llamador decida. */
type Ejecucion =
  | { readonly tipo: 'salio'; readonly codigo: number | null; readonly salida: string }
  | { readonly tipo: 'plazo' }
  | { readonly tipo: 'no_lanzado'; readonly causa: Error };

/**
 * Lanza el programa sin shell y en su propio grupo de procesos (para cortar también a sus hijos), le pasa
 * `entrada` y recoge su salida estándar. La de error se descarta: puede llevar texto del documento y, si no se
 * lee, el programa puede quedarse bloqueado al llenarse la tubería. Resuelve cuando el proceso se ha cerrado de
 * verdad, también tras cortarlo por el plazo.
 */
function ejecutarCapturando(lanzamiento: Lanzamiento): Promise<Ejecucion> {
  const { ejecutable, argumentos, cwd, entrada } = lanzamiento;
  const proceso = spawn(ejecutable, argumentos, { cwd, stdio: 'pipe', detached: true, windowsHide: true });
  const plazo = vigilarPlazo(proceso, lanzamiento.plazoMs);
  let salida = '';
  proceso.stdout.setEncoding('utf8');
  proceso.stdout.on('data', (trozo: string) => {
    salida += trozo;
  });
  proceso.stderr.resume();
  // Si el programa no existe, escribir en su entrada falla: sin este manejador sería una excepción sin capturar.
  proceso.stdin.on('error', () => undefined);
  proceso.stdin.end(entrada);
  // Una promesa solo se resuelve una vez: si tras `error` llega también `close`, el segundo aviso no cuenta.
  return new Promise((resolver) => {
    proceso.once('error', (causa) => {
      plazo.cancelar();
      resolver({ tipo: 'no_lanzado', causa });
    });
    proceso.once('close', (codigo) => {
      plazo.cancelar();
      resolver(plazo.vencido() ? { tipo: 'plazo' } : { tipo: 'salio', codigo, salida });
    });
  });
}

/** Corta el proceso (con SIGKILL, a todo su grupo) si pasa `plazoMs`; `cancelar` apaga el reloj. */
function vigilarPlazo(proceso: ChildProcess, plazoMs: number): { vencido(): boolean; cancelar(): void } {
  let pasado = false;
  const reloj = setTimeout(() => {
    pasado = true;
    cortarGrupo(proceso, 'SIGKILL');
  }, plazoMs);
  return {
    vencido: () => pasado,
    cancelar: () => {
      clearTimeout(reloj);
    },
  };
}

/** Manda la señal al grupo de procesos entero; si no se puede (por ejemplo, en Windows), solo al proceso. */
function cortarGrupo(proceso: ChildProcess, senal: NodeJS.Signals): void {
  try {
    // Un pid negativo señala al grupo entero.
    if (proceso.pid !== undefined) process.kill(-proceso.pid, senal);
  } catch {
    proceso.kill(senal);
  }
}

// ---------------------------------------------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------------------------------------------

/** El JSON que contiene `texto`, o `undefined` si no lo es. No relanza el error: su mensaje cita la salida. */
function leerJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

/** El `loggedIn` de la salida de `auth status --json`; `false` si no es JSON o no trae un booleano. */
function leerLoggedIn(salida: string): boolean {
  const valor = leerJson(salida);
  return esObjeto(valor) && valor['loggedIn'] === true;
}

// ---------------------------------------------------------------------------------------------------------
// Inicio de sesión
// ---------------------------------------------------------------------------------------------------------

/**
 * Da como `salida` cada trozo de la salida estándar y de la de error, en el orden en que llegan, y avisa con
 * `pide_codigo`, una sola vez, cuando lo que ha salido hasta entonces pide el código.
 */
function darSalida(proceso: ChildProcess, alRecibir: (evento: EventoInicioSesion) => void): void {
  let pedido = false;
  let acumulado = '';
  const alLlegarTexto = (texto: string): void => {
    alRecibir({ tipo: 'salida', texto });
    if (pedido) return;
    // La frase puede llegar partida en dos trozos: se mira lo que ha salido hasta ahora, no cada trozo.
    acumulado += texto;
    if (!PIDE_CODIGO.test(acumulado)) return;
    pedido = true;
    alRecibir({ tipo: 'pide_codigo' });
  };
  for (const tuberia of [proceso.stdout, proceso.stderr]) {
    tuberia?.setEncoding('utf8');
    tuberia?.on('data', alLlegarTexto);
  }
}

/**
 * Lanza `auth login --claudeai` con las tres tuberías abiertas y va dando los eventos. `alIniciarSesion` se
 * llama, antes de avisar con `terminado`, si el proceso sale con código 0.
 */
function lanzarInicioDeSesion(
  ejecutable: string,
  alRecibir: (evento: EventoInicioSesion) => void,
  alIniciarSesion: () => void,
): ProcesoInicioSesion {
  const proceso = spawn(ejecutable, ARGUMENTOS_INICIO_SESION, { stdio: 'pipe', detached: true, windowsHide: true });
  let terminado = false;
  const terminar = (exito: boolean): void => {
    if (terminado) return;
    terminado = true;
    if (exito) alIniciarSesion();
    alRecibir({ tipo: 'terminado', exito });
  };
  darSalida(proceso, alRecibir);
  // Si el programa no existe, escribir en su entrada falla: sin este manejador sería una excepción sin capturar.
  proceso.stdin.on('error', () => undefined);
  proceso.once('error', () => {
    terminar(false);
  });
  proceso.once('close', (codigo) => {
    terminar(codigo === 0);
  });
  return {
    enviar(codigo) {
      if (terminado || !proceso.stdin.writable) return;
      proceso.stdin.write(`${codigo}\n`);
    },
    cortar() {
      if (!terminado) cortarGrupo(proceso, 'SIGTERM');
    },
  };
}

// ---------------------------------------------------------------------------------------------------------
// Redacción
// ---------------------------------------------------------------------------------------------------------

interface ContextoDeRedaccion {
  readonly ejecutable: string;
  readonly plazoMs: number;
  readonly rutaPeticion: string;
  /** `--model` y `--effort`; van delante de `--json-schema`. */
  readonly opcionesDeLaCli: readonly string[];
}

/** El modelo de la redacción si quien crea el adaptador no pide otro: Opus con esfuerzo bajo (19 s y 0,22 USD en las medidas). */
const MODELO_POR_DEFECTO = 'opus';
const ESFUERZO_POR_DEFECTO = 'low';

/** `--model` y `--effort` de la CLI: lo que pidió quien crea el adaptador o, si no, los de por defecto. */
export function opcionesDeLaCli({ modelo, esfuerzo }: OpcionesClaudeCode): readonly string[] {
  return ['--model', modelo ?? MODELO_POR_DEFECTO, '--effort', esfuerzo ?? ESFUERZO_POR_DEFECTO];
}

async function redactarEnCarpetaTemporal(
  contexto: ContextoDeRedaccion,
  peticion: PeticionDeRedaccion | PeticionDeNombres,
): Promise<unknown> {
  const temporal = await mkdtemp(path.join(tmpdir(), 'claude-code-'));
  try {
    return await redactarEnCarpeta(contexto, peticion, temporal);
  } finally {
    // Se borra pase lo que pase: el documento de la persona no se queda en el disco.
    await rm(temporal, { recursive: true, force: true });
  }
}

/** Lo que cambia entre una redacción y un nombrado: el bloque JSON de la entrada y el esquema de la respuesta. */
interface EntregaPedida {
  readonly bloque: Readonly<Record<string, unknown>>;
  readonly esquema: object;
}

/**
 * Prepara lo que pide la petición. Una redacción escribe el documento en `temporal` (MATE-2); una `PeticionDeNombres`
 * no tiene documento y no escribe nada: la carpeta queda vacía (MATE-10.7). En las dos, el bloque lleva el catálogo
 * de iconos (MATE-10.3).
 */
async function prepararEntrega(
  peticion: PeticionDeRedaccion | PeticionDeNombres,
  temporal: string,
): Promise<EntregaPedida> {
  const { catalogoDeIconos } = peticion;
  // `in` distingue las dos formas sin `as`: solo la de nombres trae `nombresDe`.
  if ('nombresDe' in peticion) {
    return { bloque: { nombresDe: peticion.nombresDe, catalogoDeIconos }, esquema: ESQUEMA_DE_LOS_NOMBRES };
  }
  const comun = {
    documento: peticion.documento,
    aprobado: peticion.aprobado,
    reservadosDe: peticion.reservadosDe,
    catalogoDeIconos,
  };
  if (peticion.pdf === undefined) {
    const fichero = `${NOMBRE_DEL_DOCUMENTO}.txt`;
    await writeFile(path.join(temporal, fichero), peticion.texto);
    return { bloque: { fichero, ...comun }, esquema: ESQUEMA_DEL_CONTENIDO };
  }
  // Un PDF va con su texto y con las páginas del documento entero que trae (MATE-2.19 a 2.22).
  const fichero = `${NOMBRE_DEL_DOCUMENTO}.pdf`;
  const texto = `${NOMBRE_DEL_DOCUMENTO}.txt`;
  await writeFile(path.join(temporal, fichero), peticion.pdf);
  await writeFile(path.join(temporal, texto), peticion.texto);
  return {
    bloque: { fichero, texto, paginas: peticion.paginas, ...comun },
    esquema: ESQUEMA_DEL_CONTENIDO,
  };
}

/** Prepara la entrega en `temporal`, lanza Claude Code ahí y devuelve su `structured_output`. */
async function redactarEnCarpeta(
  contexto: ContextoDeRedaccion,
  peticion: PeticionDeRedaccion | PeticionDeNombres,
  temporal: string,
): Promise<unknown> {
  const { bloque, esquema } = await prepararEntrega(peticion, temporal);
  const textoDeLaPeticion = await readFile(contexto.rutaPeticion, 'utf8');
  return entregaDeClaudeCode({
    ejecutable: contexto.ejecutable,
    argumentos: [
      '-p',
      '--tools',
      'Read',
      '--allowedTools',
      'Read',
      '--no-session-persistence',
      ...contexto.opcionesDeLaCli,
      '--output-format',
      'json',
      '--json-schema',
      JSON.stringify(esquema),
    ],
    plazoMs: contexto.plazoMs,
    cwd: temporal,
    entrada: componerEntrada(textoDeLaPeticion, bloque),
  });
}

/**
 * Lanza Claude Code con `lanzamiento` y devuelve el `structured_output` de su JSON. Rechaza con un `Error` sin la
 * salida en bruto si no se puede lanzar, pasa el plazo, sale con error, avisa de un error o no entrega nada, y con
 * `LimiteDeUsoDeLaIa` si la cuenta llegó a su límite. La usan la redacción y la IA del examen final
 * (`src/infraestructura/tare/`).
 */
export async function entregaDeClaudeCode(lanzamiento: Lanzamiento): Promise<unknown> {
  const ejecucion = await ejecutarCapturando(lanzamiento);
  // Ningún mensaje lleva la salida en bruto ni el documento: pueden contener el texto de la persona.
  if (ejecucion.tipo === 'no_lanzado') {
    throw new Error('No se pudo lanzar Claude Code: ¿está instalado?', { cause: ejecucion.causa });
  }
  if (ejecucion.tipo === 'plazo') throw new Error('Claude Code tardó más del plazo y se cortó.');
  if (ejecucion.codigo !== 0) throw errorDeCodigoDeSalida(ejecucion.codigo, ejecucion.salida);
  return extraerEntrega(ejecucion.salida);
}

/**
 * El error de una salida con código distinto de 0. Claude Code puede salir así y aun así escribir el JSON del límite
 * de uso: si es eso, `LimiteDeUsoDeLaIa`; si no, el error de código, sin la salida.
 */
function errorDeCodigoDeSalida(codigo: number | null, salida: string): Error {
  if (esLimiteDeUso(salida)) return new LimiteDeUsoDeLaIa();
  return new Error(`Claude Code terminó con error (código ${String(codigo)}).`);
}

/** Si la salida es un objeto JSON con `is_error` verdadero y un `result` de texto que dice que se llegó al límite. */
function esLimiteDeUso(salida: string): boolean {
  const respuesta = leerJson(salida);
  if (!esObjeto(respuesta) || respuesta['is_error'] !== true) return false;
  const resultado = respuesta['result'];
  return typeof resultado === 'string' && LIMITE_DE_USO.test(resultado);
}

/** El texto de la petición, una línea en blanco y el bloque JSON con lo que cambia en cada petición. */
function componerEntrada(textoDeLaPeticion: string, bloque: Readonly<Record<string, unknown>>): string {
  const cierre = textoDeLaPeticion.endsWith('\n') ? '\n' : '\n\n';
  return `${textoDeLaPeticion}${cierre}${JSON.stringify(bloque)}`;
}

/** El `structured_output` del JSON que escribe el programa; rechaza si no lo hay o si el programa avisa de un error. */
function extraerEntrega(salida: string): unknown {
  const respuesta = leerJson(salida);
  if (!esObjeto(respuesta)) throw new Error('La salida de Claude Code no es un objeto JSON.');
  if (esLimiteDeUso(salida)) throw new LimiteDeUsoDeLaIa();
  if (respuesta['is_error'] === true) throw new Error('Claude Code avisó de un error al redactar.');
  const entrega = respuesta['structured_output'];
  if (entrega === undefined || entrega === null) throw new Error('Claude Code no entregó ningún structured_output.');
  return entrega;
}
