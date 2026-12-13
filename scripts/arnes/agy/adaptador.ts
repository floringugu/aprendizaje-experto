// El adaptador de los hooks de agy (ticket arnes-motor-agy). .agents/hooks.json lo llama en cada
// evento como «node <carpeta principal>/scripts/arnes/agy/adaptador.ts <Evento>», con la entrada de agy
// por stdin. Lanza los hooks de Claude Code de .claude/settings.json que tocan, con la entrada que les
// daría Claude Code, y responde a agy con lo que digan (traduccion.ts). Los hooks son los mismos para los
// dos motores: un hook nuevo vale para agy sin tocar este fichero.
//
// Sale siempre con 0 y un JSON en stdout: agy deja pasar la herramienta si el hook falla, así que un
// fallo propio se responde con respuestaDeFallo, que en PreToolUse niega.
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { text } from 'node:stream/consumers';
import { checkoutDeLaEntrada } from '../comun/checkout.ts';
import { campo, campoTexto } from '../comun/entrada-hook.ts';
import { RAIZ } from '../comun/raiz.ts';
import { MARCA_DE_VUELTA } from '../orquestador/agy.ts';
import { motivoDeOrdenProhibida } from './prohibidas.ts';
import {
  AVISO_DE_VUELTA_DE_CLAUDE,
  type Complementos,
  entradaDeClaude,
  esEventoDeAgy,
  type EventoDeAgy,
  escribeLaConfiguracion,
  herramientaDeClaude,
  type HerramientaDeClaude,
  ordenesDeLosHooks,
  respuestaDeFallo,
  respuestaParaAgy,
  type SalidaDeHook,
  tokensDeAgy,
  transcriptDeClaude,
  ultimoMensajeDeAgy,
} from './traduccion.ts';

/** Dónde busca el adaptador lo que no viene en la entrada. Los tests lo cambian. */
export interface Entorno {
  /** El checkout cuyos .claude/settings.json manda: la carpeta principal, la de este fichero. */
  readonly raiz: string;
  /** La carpeta personal, donde está la configuración de agy (~/.gemini). */
  readonly casa: string;
}

/**
 * La respuesta para agy al evento `evento`, con su entrada `entrada`: lanza en orden, desde el cwd de la
 * entrada, cada hook de Claude Code del evento que corresponde y cuyo matcher acepta la herramienta. En
 * PreToolUse, si la llamada escribe la configuración de agy, lanza antes los de ConfigChange. En
 * PostToolUse, si el orquestador dejó la marca de que vuelve Claude (MARCA_DE_VUELTA) y esta
 * conversación aún no lo sabe, le añade el aviso. Una orden de Bash prohibida con agy (prohibidas.ts) se
 * niega sin lanzar los hooks. Lanza una excepción si no puede leer los ajustes o si
 * un PreToolUse llega sin herramienta.
 */
export function atender(evento: EventoDeAgy, entrada: unknown, entorno: Entorno): Record<string, unknown> {
  const ajustes = JSON.parse(readFileSync(path.join(entorno.raiz, '.claude/settings.json'), 'utf8')) as unknown;
  const temporal = mkdtempSync(path.join(tmpdir(), 'arnes-agy-'));
  try {
    const complementos = complementosDe(entrada, temporal);
    const lanzar = (eventoDeClaude: string, ordenes: readonly string[]): SalidaDeHook[] =>
      ordenes.map((orden) => lanzarHook(orden, entrada, entradaDeClaude(entrada, eventoDeClaude, complementos)));
    if (evento === 'SessionStart' || evento === 'Stop') {
      return respuestaParaAgy(evento, lanzar(evento, ordenesDeLosHooks(ajustes, evento, undefined)), {
        resultado: undefined,
      });
    }
    const herramienta = herramientaDeClaude(campo(entrada, 'toolCall'));
    if (herramienta === undefined) throw new Error(`${evento} sin «toolCall.name»`);
    const prohibida = evento === 'PreToolUse' ? motivoDeBash(herramienta) : undefined;
    if (prohibida !== undefined) return { decision: 'deny', reason: prohibida };
    const deLaHerramienta = lanzar(evento, ordenesDeLosHooks(ajustes, evento, herramienta.nombre));
    if (evento === 'PreToolUse') {
      const cwd = campoTexto(entrada, 'cwd') ?? entorno.raiz;
      const deLaConfiguracion = escribeLaConfiguracion(herramienta, { cwd, casa: entorno.casa })
        ? lanzar('ConfigChange', ordenesDeLosHooks(ajustes, 'ConfigChange', undefined))
        : [];
      return respuestaParaAgy(evento, [...deLaConfiguracion, ...deLaHerramienta], { resultado: undefined });
    }
    const respuesta = respuestaParaAgy(evento, deLaHerramienta, { resultado: campoTexto(entrada, 'result') });
    return conAvisoDeVuelta(respuesta, entrada, entorno);
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

/** El motivo de negar la herramienta si es una orden de Bash prohibida con agy (prohibidas.ts). */
function motivoDeBash(herramienta: HerramientaDeClaude): string | undefined {
  const orden = herramienta.entrada['command'];
  return herramienta.nombre === 'Bash' && typeof orden === 'string' ? motivoDeOrdenProhibida(orden) : undefined;
}

/** Los tokens y el último mensaje del transcript de agy; el transcript traducido va a `temporal`. */
function complementosDe(entrada: unknown, temporal: string): Complementos {
  const ruta = campoTexto(entrada, 'transcriptPath');
  const transcript = ruta !== undefined && existsSync(ruta) ? readFileSync(ruta, 'utf8') : '';
  const tokens = tokensDeAgy(transcript);
  const traducido = path.join(temporal, 'transcript.jsonl');
  writeFileSync(traducido, transcriptDeClaude(tokens));
  return { transcript: traducido, ultimoMensaje: ultimoMensajeDeAgy(transcript) };
}

/** Lanza la orden de un hook como Claude Code: por sh, desde el cwd de agy y con la entrada por stdin. */
function lanzarHook(orden: string, entrada: unknown, deClaude: Record<string, unknown>): SalidaDeHook {
  const cwd = campoTexto(entrada, 'cwd');
  const resultado = spawnSync('sh', ['-c', orden], {
    cwd: cwd !== undefined && existsSync(cwd) ? cwd : undefined,
    input: JSON.stringify(deClaude),
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  if (resultado.error !== undefined) throw resultado.error;
  return { codigo: resultado.status, stdout: resultado.stdout, stderr: resultado.stderr };
}

/**
 * La respuesta de PostToolUse con el aviso de que vuelve Claude detrás, la primera vez que esta
 * conversación lo ve: la marca guarda, una por línea, las conversaciones ya avisadas.
 */
function conAvisoDeVuelta(
  respuesta: Record<string, unknown>,
  entrada: unknown,
  entorno: Entorno,
): Record<string, unknown> {
  const marca = path.join(checkoutDeLaEntrada(entorno.raiz, entrada), MARCA_DE_VUELTA);
  const conversacion = campoTexto(entrada, 'conversationId') ?? '';
  if (!existsSync(marca)) return respuesta;
  if (readFileSync(marca, 'utf8').split('\n').includes(conversacion)) return respuesta;
  appendFileSync(marca, `${conversacion}\n`);
  const previo = campoTexto(respuesta, 'overwriteResult') ?? campoTexto(entrada, 'result') ?? '';
  return { ...respuesta, overwriteResult: `${previo}\n\n${AVISO_DE_VUELTA_DE_CLAUDE}` };
}

async function principal(): Promise<void> {
  const evento = process.argv[2];
  let respuesta: Record<string, unknown>;
  if (!esEventoDeAgy(evento)) {
    respuesta = { decision: 'deny', reason: `adaptador de agy: evento desconocido «${String(evento)}»` };
  } else {
    try {
      const entrada = JSON.parse(await text(process.stdin)) as unknown;
      respuesta = atender(evento, entrada, { raiz: RAIZ, casa: homedir() });
    } catch (error: unknown) {
      respuesta = respuestaDeFallo(evento, error);
    }
  }
  process.stdout.write(JSON.stringify(respuesta));
}

if (import.meta.filename === process.argv[1]) await principal();
