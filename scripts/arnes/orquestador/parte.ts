// El parte del día (docs/plan.md §6, «La cola del dueño»): lo que ha pasado desde el último parte,
// calculado sin IA, para empezar la conversación del día. Lleva los PR fusionados, los carriles
// abiertos y su punto, los tickets que han quedado listos, la cola con lo que lleva esperando cada
// entrada, el gasto de cada ticket y la cuota de cada cuenta. Aquí solo hay funciones puras: lo que
// lee GitHub, el diario y los streams está en ordenes.ts.
//
// El gasto es el «costUSD» de cada modelo en el «modelUsage» del último «result» del stream (docs/plan.md
// §5, el coste en dólares equivalentes): suma el hijo y sus subagentes. La cuota, la «utilization» de
// cada ventana de «unifiedWindows» en el último «rate_limit_event» del último stream de la cuenta.
import type { Anotacion } from '../comun/diario-noche.ts';
import type { EntradaDeLaCola } from './cola.ts';
import type { EstadoDeCuenta } from './cuentas.ts';
import type { TicketPropio } from './estado.ts';
import { eventoDeLaLinea } from './stream.ts';
import { textoDeLaEntrada } from './textos-de-la-cola.ts';

/** Sin parte anterior, el parte mira las últimas 24 h. */
export const SIN_PARTE_ANTERIOR_MS = 24 * 60 * 60 * 1000;

export interface Fusionado {
  readonly numero: number;
  readonly titulo: string;
}

export interface CarrilDelParte {
  readonly nombre: string;
  readonly pr: number | undefined;
  /** Los ficheros que ha cambiado su rama y aún no están en origin/main. */
  readonly commiteados: number;
  /** Lo que el orquestador apunta del ticket, si el carril es suyo. */
  readonly propio: Pick<TicketPropio, 'situacion' | 'motivo'> | undefined;
}

/** Una sesión o una preparación de una duda, con lo que gastó. */
interface Gasto {
  readonly ticket: string;
  readonly usd: number;
}

/** Una ventana de la cuota: cuánto se ha usado (de 0 a 1) y cuándo se reinicia. */
export interface Ventana {
  readonly utilization: number;
  /** Epoch en segundos. */
  readonly resetsAt: number | undefined;
}

export interface CuotaDeCuenta {
  readonly cuenta: string;
  readonly estado: EstadoDeCuenta | undefined;
  /** Las ventanas del último stream de la cuenta, por nombre («five_hour», «seven_day»…). */
  readonly ventanas: Readonly<Record<string, Ventana>>;
}

export interface DatosDelParte {
  readonly ahora: Date;
  readonly desde: Date;
  readonly fusionados: readonly Fusionado[];
  readonly carriles: readonly CarrilDelParte[];
  /** Los tickets listos ahora que no lo estaban en el parte anterior (todos, si no lo hay). */
  readonly listos: readonly string[];
  readonly pendientes: readonly EntradaDeLaCola[];
  readonly gastos: readonly Gasto[];
  readonly cuotas: readonly CuotaDeCuenta[];
}

/** Desde cuándo mira el parte: el anterior o, sin él, las últimas 24 h. */
export function desdeCuando(anterior: string | undefined, ahora: Date): Date {
  return anterior === undefined ? new Date(ahora.getTime() - SIN_PARTE_ANTERIOR_MS) : new Date(anterior);
}

/** Lo que gastó el stream: la suma de «costUSD» del «modelUsage» de su último «result»; 0 sin él. */
export function gastoDelStream(texto: string): number {
  const resultado = texto
    .split('\n')
    .flatMap(eventoDeLaLinea)
    .findLast((evento) => evento['type'] === 'result');
  const uso = resultado?.['modelUsage'];
  if (typeof uso !== 'object' || uso === null) return 0;
  return Object.values(uso as Record<string, unknown>).reduce<number>((suma, modelo) => {
    const coste = (modelo as { costUSD?: unknown } | null)?.costUSD;
    return suma + (typeof coste === 'number' ? coste : 0);
  }, 0);
}

/** Las ventanas de la cuota del último «rate_limit_event» del stream; ninguna sin él. */
export function cuotaDelStream(texto: string): Record<string, Ventana> {
  const evento = texto
    .split('\n')
    .flatMap(eventoDeLaLinea)
    .findLast((linea) => linea['type'] === 'rate_limit_event');
  const info = evento?.['rate_limit_info'] as { unifiedWindows?: Record<string, unknown> } | undefined;
  return Object.fromEntries(
    Object.entries(info?.unifiedWindows ?? {}).flatMap(([nombre, valor]) => {
      const { utilization, resetsAt } = (valor ?? {}) as { utilization?: unknown; resetsAt?: unknown };
      if (typeof utilization !== 'number') return [];
      return [[nombre, { utilization, resetsAt: typeof resetsAt === 'number' ? resetsAt : undefined }]];
    }),
  );
}

/** Los streams que el orquestador lanzó desde `desde` (sesiones y preparaciones de dudas). */
export function streamsDesde(
  diario: readonly Anotacion[],
  desde: Date,
): { readonly ticket: string; readonly stream: string }[] {
  return diario.flatMap((anotacion) =>
    (anotacion.tipo === 'sesion' || anotacion.tipo === 'preparacion') && new Date(anotacion.fecha) >= desde
      ? [{ ticket: anotacion.ticket, stream: anotacion.stream }]
      : [],
  );
}

/**
 * El último stream de sesión de cada cuenta en el diario, para su cuota. Los de las preparaciones no
 * cuentan: salen de «--output-format json», que no trae el «rate_limit_event» de la cuota.
 */
export function ultimoStreamDeCadaCuenta(diario: readonly Anotacion[]): Map<string, string> {
  const ultimos = new Map<string, string>();
  for (const anotacion of diario) {
    if (anotacion.tipo === 'sesion') ultimos.set(anotacion.cuenta, anotacion.stream);
  }
  return ultimos;
}

/** Los tickets listos ahora que no lo estaban en el parte anterior; todos, sin parte anterior. */
export function listosNuevos(listos: readonly string[], antes: readonly string[] | undefined): string[] {
  return antes === undefined ? [...listos] : listos.filter((id) => !antes.includes(id));
}

/** El parte en texto, por secciones. */
export function textoDelParte(datos: DatosDelParte): string {
  const { ahora, desde } = datos;
  return [
    `Parte del ${fechaYHora(ahora)}, desde el ${fechaYHora(desde)}.`,
    seccion(
      'PR fusionados',
      datos.fusionados.map(({ numero, titulo }) => `#${String(numero)} ${titulo}`),
    ),
    seccion('Carriles abiertos', datos.carriles.map(textoDelCarril)),
    seccion('Tickets que han quedado listos', datos.listos),
    seccion(
      'La cola',
      datos.pendientes.map((entrada) => textoDeLaEntrada(entrada, ahora)),
    ),
    seccion('Gasto por ticket (dólares equivalentes)', textoDelGasto(datos.gastos)),
    seccion(
      'Cuota de cada cuenta',
      datos.cuotas.map((cuota) => textoDeLaCuota(cuota, ahora)),
    ),
  ].join('\n\n');
}

function seccion(titulo: string, lineas: readonly string[]): string {
  return [
    `${titulo}:`,
    ...(lineas.length === 0 ? ['  nada'] : lineas.map((linea) => `  ${linea.replaceAll('\n', '\n  ')}`)),
  ].join('\n');
}

function textoDelCarril({ nombre, pr, commiteados, propio }: CarrilDelParte): string {
  const punto = pr === undefined ? `sin PR, ${String(commiteados)} ficheros commiteados` : `PR #${String(pr)}`;
  if (propio === undefined) return `${nombre}: ${punto}; no es del orquestador`;
  const situacion = propio.situacion === 'en-marcha' ? 'en marcha' : `en la cola: ${propio.motivo ?? 'sin motivo'}`;
  return `${nombre}: ${punto}; ${situacion}`;
}

function textoDelGasto(gastos: readonly Gasto[]): string[] {
  const porTicket = new Map<string, number>();
  for (const { ticket, usd } of gastos) porTicket.set(ticket, (porTicket.get(ticket) ?? 0) + usd);
  if (porTicket.size === 0) return [];
  const total = [...porTicket.values()].reduce((suma, usd) => suma + usd, 0);
  return [
    ...[...porTicket].toSorted(([, a], [, b]) => b - a).map(([ticket, usd]) => `${ticket}: ${dolares(usd)}`),
    `total: ${dolares(total)}`,
  ];
}

function textoDeLaCuota({ cuenta, estado, ventanas }: CuotaDeCuenta, ahora: Date): string {
  const nombres = Object.entries(ventanas).map(
    ([nombre, { utilization, resetsAt }]) =>
      `${nombre} ${String(Math.round(utilization * 100))} %${resetsAt === undefined ? '' : ` (vuelve el ${fechaYHora(new Date(resetsAt * 1000))})`}`,
  );
  const uso = nombres.length === 0 ? 'sin medida' : nombres.join(', ');
  if (estado?.caida !== undefined) return `${cuenta}: caída (${estado.caida}); ${uso}`;
  const hasta = estado?.agotadaHasta === undefined ? undefined : new Date(estado.agotadaHasta);
  if (hasta !== undefined && hasta > ahora) return `${cuenta}: agotada hasta el ${fechaYHora(hasta)}; ${uso}`;
  return `${cuenta}: disponible; ${uso}`;
}

function dolares(usd: number): string {
  return `${usd.toFixed(2)} $`;
}

function fechaYHora(fecha: Date): string {
  return fecha.toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });
}
