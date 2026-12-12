// Las dudas de un carril en la cola del dueño (docs/plan.md §6, «La cola del dueño»). Cuando un hijo
// termina con dudas sin responder en su ticket, el orquestador lanza por cada una un «claude -p»
// corto en Opus, con la cuenta de los hijos y solo herramientas de lectura, que lee el ticket y lo ya
// decidido y deja una pregunta que se entiende sola, con 2 a 4 opciones (NUMERO_DE_OPCIONES): la
// recomendada primero, cada una con su porqué y su fuente. La conversación del día, en Haiku, la
// enseña tal cual.
import { directorioDeWorktree } from '../comun/worktrees.ts';
import { ticketDelCarril } from './carril.ts';
import { dudasNuevas } from './cola.ts';
import type { Opcion, Pregunta } from './cola.ts';
import { cuentasDisponibles, entornoDelHijo } from './cuentas.ts';
import { anotar } from './contexto.ts';
import type { Contexto } from './contexto.ts';
import { prepararConClaude } from './procesos.ts';

/** Cuántas opciones lleva la pregunta: el esquema, la petición y la lectura de la salida salen de aquí. */
const NUMERO_DE_OPCIONES = { minimo: 2, maximo: 4 } as const;

/** Lo que gasta como mucho la preparación de una duda. */
export const TOPE_DE_LA_PREPARACION_USD = 2;

/** El esquema de la respuesta del Opus («--json-schema»). */
export const ESQUEMA_DE_LA_PREGUNTA = {
  type: 'object',
  properties: {
    pregunta: { type: 'string' },
    opciones: {
      type: 'array',
      minItems: NUMERO_DE_OPCIONES.minimo,
      maxItems: NUMERO_DE_OPCIONES.maximo,
      items: {
        type: 'object',
        properties: { texto: { type: 'string' }, porque: { type: 'string' }, fuente: { type: 'string' } },
        required: ['texto', 'porque', 'fuente'],
        additionalProperties: false,
      },
    },
  },
  required: ['pregunta', 'opciones'],
  additionalProperties: false,
} as const;

export interface Duda {
  readonly ticket: string;
  /** El área del ticket; undefined si su ticket no se lee. */
  readonly area: string | undefined;
  /** La pregunta tal cual la escribió el hijo en «## Dudas». */
  readonly texto: string;
}

/** La petición al Opus: la duda, las fuentes que tiene que leer y la forma de la pregunta que deja. */
export function peticionDeLaDuda({ ticket, area, texto }: Duda): string {
  return [
    `El carril ${ticket} ha dejado esta duda para el dueño en su ticket: «${texto}».`,
    '',
    'Prepárasela para que la decida desde el móvil, sin abrir nada. Lee antes, solo lee:',
    `- docs/tickets/${ticket}.md: la duda en «## Dudas», con su hallazgo, su propuesta y sus alternativas, y el resto del ticket.`,
    `- Lo ya decidido: ${area === undefined ? '' : `docs/areas/${area}.md si existe, `}los tickets de docs/tickets/ que tocan lo mismo (con sus «Respuesta (dueño, …)») y docs/plan.md, que es largo: busca con Grep y lee solo esas líneas.`,
    '',
    'Si una de esas fuentes ya lo decide, no lo vuelvas a preguntar: la opción recomendada es la decidida, y su fuente lo dice.',
    'Responde con el JSON del esquema:',
    '- «pregunta»: una o dos frases que se entienden solas, sin el contexto del carril: qué se decide y por qué importa.',
    `- «opciones»: de ${String(NUMERO_DE_OPCIONES.minimo)} a ${String(NUMERO_DE_OPCIONES.maximo)}, la recomendada primero. Cada una con «texto» (lo que se haría), «porque» (una frase) y «fuente» (fichero:línea, o «decisión del dueño, <fecha>»).`,
  ].join('\n');
}

/** Los argumentos de «claude» para preparar la duda: Opus, solo lectura, salida JSON con el esquema y un tope de gasto. */
export function argumentosDeLaPreparacion(duda: Duda): string[] {
  return [
    '-p',
    peticionDeLaDuda(duda),
    '--model',
    'opus',
    '--effort',
    'high',
    '--tools',
    'Read,Grep,Glob',
    '--allowedTools',
    'Read,Grep,Glob',
    '--max-budget-usd',
    String(TOPE_DE_LA_PREPARACION_USD),
    '--output-format',
    'json',
    '--json-schema',
    JSON.stringify(ESQUEMA_DE_LA_PREGUNTA),
  ];
}

/**
 * La pregunta de la salida de «claude -p --output-format json»: su «structured_output» o, si no lo
 * trae o no vale, el JSON de su «result». undefined si no tiene la forma del esquema.
 */
export function preguntaDeLaSalida(salida: string): Pregunta | undefined {
  const resultado = json(salida);
  if (typeof resultado !== 'object' || resultado === null) return undefined;
  const { structured_output: estructurada, result } = resultado as Record<string, unknown>;
  return leerPregunta(estructurada) ?? (typeof result === 'string' ? leerPregunta(json(sinBloque(result))) : undefined);
}

function json(texto: string): unknown {
  try {
    return JSON.parse(texto) as unknown;
  } catch {
    return undefined;
  }
}

/** El texto sin la valla de un bloque de código («```json … ```»), si la trae. */
function sinBloque(texto: string): string {
  return /```(?:json)?\s*([\s\S]*?)```/.exec(texto)?.[1] ?? texto;
}

export function leerPregunta(valor: unknown): Pregunta | undefined {
  if (typeof valor !== 'object' || valor === null) return undefined;
  const { pregunta, opciones } = valor as Record<string, unknown>;
  if (!esTexto(pregunta) || !Array.isArray(opciones)) return undefined;
  const leidas = (opciones as unknown[]).flatMap(leerOpcion);
  if (
    leidas.length !== opciones.length ||
    leidas.length < NUMERO_DE_OPCIONES.minimo ||
    leidas.length > NUMERO_DE_OPCIONES.maximo
  )
    return undefined;
  return { pregunta, opciones: leidas };
}

function leerOpcion(valor: unknown): Opcion[] {
  if (typeof valor !== 'object' || valor === null) return [];
  const { texto, porque, fuente } = valor as Record<string, unknown>;
  return esTexto(texto) && esTexto(porque) && esTexto(fuente) ? [{ texto, porque, fuente }] : [];
}

function esTexto(valor: unknown): valor is string {
  return typeof valor === 'string' && valor.trim() !== '';
}

// ---------------------------------------------------------------------------
// Los efectos
// ---------------------------------------------------------------------------

/**
 * Mete en la cola las dudas del ticket que aún no estaban, cada una preparada por el Opus (o tal cual,
 * si no hay cuenta o su salida no vale). Si todas estaban ya, es que el hijo no escribió tus
 * respuestas: va a la cola como fallo.
 */
export async function meterLasDudas(
  contexto: Contexto,
  { id, preguntas }: { readonly id: string; readonly preguntas: readonly string[] },
): Promise<void> {
  const { almacen } = contexto;
  const directorio = directorioDeWorktree(contexto.principal, id);
  const area = ticketDelCarril(directorio, id)?.area;
  const nuevas = dudasNuevas(id, preguntas, almacen.leerLaCola());
  if (nuevas.length === 0) {
    const texto = `sigue con dudas sin responder en su ticket que ya pasaron por tu cola: ${preguntas.join(' ')}`;
    almacen.entrar({ ticket: id, clase: 'fallo', texto });
    return;
  }
  for (const texto of nuevas) {
    const preparada = await preparar(contexto, { directorio, duda: { ticket: id, area, texto } });
    if ('problema' in preparada) {
      anotar(contexto, {
        tipo: 'aviso',
        ticket: id,
        texto: `La duda entra sin preparar: ${preparada.problema}`,
      });
    }
    const pregunta = 'pregunta' in preparada ? { pregunta: preparada.pregunta } : {};
    almacen.entrar({ ticket: id, clase: 'duda', texto, ...pregunta });
  }
}

async function preparar(
  contexto: Contexto,
  { directorio, duda }: { readonly directorio: string; readonly duda: Duda },
): Promise<{ pregunta: Pregunta } | { problema: string }> {
  const { almacen, tokens } = contexto;
  const [cuenta] = cuentasDisponibles([...tokens.keys()], almacen.leer().cuentas, { ahora: new Date() });
  if (cuenta === undefined) return { problema: 'no hay ninguna cuenta de los hijos disponible.' };
  const salida = almacen.rutaDelStream(`${duda.ticket}-duda`);
  anotar(contexto, { tipo: 'preparacion', ticket: duda.ticket, stream: salida, cuenta });
  const texto = await prepararConClaude(
    {
      directorio,
      argumentos: argumentosDeLaPreparacion(duda),
      entorno: entornoDelHijo(process.env, tokens.get(cuenta) ?? ''),
      stream: salida,
    },
    contexto.procesos,
  );
  const pregunta = preguntaDeLaSalida(texto);
  return pregunta === undefined ? { problema: `su salida (${salida}) no tiene la forma del esquema.` } : { pregunta };
}
