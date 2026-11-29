import assert from 'node:assert/strict';
import { cerrarBucleSemanal, responder } from './acciones.ts';
import { responderFilas } from './calibracion.ts';
import { exportar } from './csv.ts';
import type { FilaCsv } from './csv.ts';
import {
  compararSemanas,
  diferenciaDeLaSemana,
  filasDeLaSemana,
  instanteDeLaFila,
  semanasDeLosBucles,
  separarSemanas,
} from './instrumentacion-semanas.ts';
import type { Comparacion, DiferenciaDeSemana, SemanasSeparadas } from './instrumentacion-semanas.ts';
import type { Mundo } from './mundo.ts';
import { MS_POR_DIA, instanteUtc, soloFecha } from './reloj.ts';

// El mundo de INST-3: una persona que ejecuta bucles semanales en fechas dadas y responde ítems entre ellos, por
// los caminos de verdad de la aplicación. La comparación se saca después de lo que exporta (instrumentacion-semanas.ts).

const HORA_DEL_BUCLE = '10:00:00';
const HORA_DE_RESPONDER = '09:00:00';
const PRIMER_BUCLE = '2026-03-09';
const DIAS_ENTRE_BUCLES = 7;
const DIAS_DE_RESPUESTAS_ANTES_DEL_BUCLE = 3;
/** La historia es de antes de la primera semana: ninguna semana la recoge. */
const DIAS_DE_LA_HISTORIA_ANTES_DEL_BUCLE = 8;
const DIAS_DE_LA_SEMANA_ABIERTA = 4;
/** Cada semana con respuestas responde dos ítems nuevos de O1: uno acertado y otro fallado. */
const ITEMS_POR_SEMANA = 2;
const ACIERTO_DE_LA_SEMANA = 50;
const MINIMO_INALCANZABLE = 99;
const DIFERENCIA_DE_LA_PANTALLA = 0;
const OBJETIVO = 'O1';
const INTENCION_DE_PRUEBA = 'si son las 9:00 y estoy en la mesa, hago 20 problemas';

/** Filas que responde la persona en una semana, con las columnas de `responderFilas`. */
export type TablaDeRespuestas = readonly Readonly<Record<string, string>>[];

/** Lo que responde la persona en la semana de un bucle: su diferencia en puntos, una tabla o nada. */
export type RespuestasDeLaSemana = number | TablaDeRespuestas | undefined;

/** Los bucles semanales de un dominio y lo que responde la persona antes de cada uno. */
export interface PlanDeSemanas {
  readonly dominio: string;
  /** «AAAA-MM-DD» de cada bucle, en orden. */
  readonly fechas: string[];
  readonly semanas: RespuestasDeLaSemana[];
  /** El bucle que enseña la primera pantalla de calibración, si alguno. */
  pantallaEn: string | undefined;
  /** Deja una semana más ya empezada, con respuestas, sin su bucle: el siguiente es el que ejecuta el paso. */
  abierta: boolean;
}

/** Lo que recuerdan los pasos de INST-3 entre el «Dado», el «Cuando» y el «Entonces». */
class EscenarioSemanas {
  readonly planes = new Map<string, PlanDeSemanas>();
  preparado = false;
  readonly separadas = new Map<string, SemanasSeparadas>();
  semana: DiferenciaDeSemana | undefined;
  /** Lo último que se comparó; `undefined` si todavía no se ha comparado nada. */
  comparado: { readonly comparacion: Comparacion | undefined } | undefined;
}

const escenarios = new WeakMap<Mundo, EscenarioSemanas>();

export function escenarioSemanas(mundo: Mundo): EscenarioSemanas {
  const existente = escenarios.get(mundo);
  if (existente !== undefined) {
    return existente;
  }
  const nuevo = new EscenarioSemanas();
  escenarios.set(mundo, nuevo);
  return nuevo;
}

function sumarDias(fecha: string, dias: number): string {
  return soloFecha(new Date(instanteUtc(fecha).getTime() + dias * MS_POR_DIA));
}

/** El instante de un bucle: su fecha a la hora de ejecutarlo. */
function cierreDe(fecha: string): Date {
  return instanteUtc(fecha, HORA_DEL_BUCLE);
}

/** El plan del dominio; el primero que se pide deja en cola ejecutar todos los planes del escenario. */
export function planDe(mundo: Mundo, dominio: string): PlanDeSemanas {
  const estado = escenarioSemanas(mundo);
  if (!estado.preparado) {
    estado.preparado = true;
    mundo.preparar(() => {
      ejecutarPlanes(mundo);
    });
  }
  const existente = estado.planes.get(dominio);
  if (existente !== undefined) {
    return existente;
  }
  const nuevo: PlanDeSemanas = { dominio, fechas: [], semanas: [], pantallaEn: undefined, abierta: false };
  estado.planes.set(dominio, nuevo);
  return nuevo;
}

/** Bucles en esas fechas, sin respuestas. */
export function programarBucles(plan: PlanDeSemanas, fechas: readonly string[]): void {
  plan.fechas.push(...fechas);
  plan.semanas.push(...fechas.map(() => undefined));
}

/** Añade una semana al final: su bucle es el que sigue al último, una semana después. */
function agregarSemana(plan: PlanDeSemanas, respuestas: RespuestasDeLaSemana): string {
  const ultima = plan.fechas.at(-1);
  const fecha = ultima === undefined ? PRIMER_BUCLE : sumarDias(ultima, DIAS_ENTRE_BUCLES);
  programarBucles(plan, [fecha]);
  plan.semanas[plan.semanas.length - 1] = respuestas;
  return fecha;
}

/**
 * Añade las semanas «antes»: la última es la del bucle que enseña la primera pantalla. Sin ninguna con respuestas
 * queda una semana vacía, que sigue siendo «antes».
 */
export function agregarSemanasAntes(plan: PlanDeSemanas, semanas: readonly RespuestasDeLaSemana[]): void {
  const fechas = (semanas.length === 0 ? [undefined] : semanas).map((respuestas) => agregarSemana(plan, respuestas));
  plan.pantallaEn = fechas.at(-1);
}

export function agregarSemanasDespues(plan: PlanDeSemanas, semanas: readonly RespuestasDeLaSemana[]): void {
  semanas.forEach((respuestas) => agregarSemana(plan, respuestas));
}

/** El bucle de esa fecha enseña la primera pantalla: la semana tiene respuestas si el escenario no dice otra cosa. */
export function programarPrimeraPantalla(plan: PlanDeSemanas, fecha: string): void {
  const posicion = plan.fechas.indexOf(fecha);
  assert.ok(posicion >= 0, `No hay ningún bucle el ${fecha}`);
  plan.pantallaEn = fecha;
  plan.semanas[posicion] ??= DIFERENCIA_DE_LA_PANTALLA;
}

// --- Cómo se ejecuta el plan --------------------------------------------------------------------------

interface Evento {
  readonly cuando: Date;
  readonly hacer: () => void;
}

/** Los ítems nuevos de una semana: la historia es la 0, las semanas la 1 en adelante y la abierta, la siguiente. */
function itemsDeLaSemana(numero: number): readonly string[] {
  return Array.from(
    { length: ITEMS_POR_SEMANA },
    (_, posicion) => `I${String(numero * ITEMS_POR_SEMANA + posicion + 1)}`,
  );
}

/** Dos ítems nuevos, uno acertado y otro fallado, con la confianza que da esa diferencia. */
function responderConDiferencia(
  mundo: Mundo,
  plan: PlanDeSemanas,
  respuestas: { numero: number; puntos: number },
): void {
  const confianza = ACIERTO_DE_LA_SEMANA + respuestas.puntos;
  assert.ok(
    confianza >= 0 && confianza <= 100,
    `Una diferencia de ${String(respuestas.puntos)} puntos no cabe en la escala`,
  );
  itemsDeLaSemana(respuestas.numero).forEach((item, posicion) => {
    mundo.contenido(plan.dominio).asegurarItem(item, OBJETIVO);
    responder(mundo, { item, correcta: posicion === 0, confianza, dominio: plan.dominio });
  });
}

function responderLaSemana(mundo: Mundo, plan: PlanDeSemanas, posicion: number): void {
  const respuestas = plan.semanas[posicion];
  if (typeof respuestas === 'number') {
    responderConDiferencia(mundo, plan, { numero: posicion + 1, puntos: respuestas });
  } else if (respuestas !== undefined) {
    assert.equal(plan.dominio, mundo.dominio, 'Las tablas de respuestas son del dominio del escenario');
    responderFilas(mundo, respuestas, OBJETIVO);
  }
}

/**
 * El mínimo de ítems de las pantallas con el que la primera sale justo en su bucle: los ítems respondidos hasta
 * esa semana. Si la semana no tiene respuestas, la persona ya los traía de antes (la historia), y entonces no puede
 * haber ninguna semana con respuestas antes.
 */
function minimoDeItems(plan: PlanDeSemanas): number {
  if (plan.pantallaEn === undefined) {
    return MINIMO_INALCANZABLE;
  }
  const hasta = plan.semanas.slice(0, plan.fechas.indexOf(plan.pantallaEn) + 1);
  const conRespuestas = hasta.filter((respuestas) => respuestas !== undefined).length;
  if (hasta.at(-1) !== undefined) {
    return conRespuestas * ITEMS_POR_SEMANA;
  }
  assert.equal(conRespuestas, 0, 'La primera pantalla sale en una semana sin respuestas, pero hay otras antes');
  return ITEMS_POR_SEMANA;
}

function eventosDeLaSemana(mundo: Mundo, plan: PlanDeSemanas, posicion: number): readonly Evento[] {
  const fecha = plan.fechas[posicion] ?? '';
  const bucle: Evento = {
    cuando: cierreDe(fecha),
    hacer: () => {
      mundo.establecerParametro('minimo_items_calibracion_visual', minimoDeItems(plan));
      cerrarEnElDominio(mundo, plan.dominio);
    },
  };
  const respuestas: Evento = {
    cuando: instanteUtc(sumarDias(fecha, -DIAS_DE_RESPUESTAS_ANTES_DEL_BUCLE), HORA_DE_RESPONDER),
    hacer: () => {
      responderLaSemana(mundo, plan, posicion);
    },
  };
  return [respuestas, bucle];
}

/** Lo que pasa antes del primer bucle (la historia) y después del último (la semana abierta). */
function eventosDeLosExtremos(mundo: Mundo, plan: PlanDeSemanas): readonly Evento[] {
  const eventos: Evento[] = [];
  const primera = plan.fechas[0] ?? PRIMER_BUCLE;
  const historia = plan.pantallaEn !== undefined && plan.semanas[plan.fechas.indexOf(plan.pantallaEn)] === undefined;
  if (historia) {
    eventos.push({
      cuando: instanteUtc(sumarDias(primera, -DIAS_DE_LA_HISTORIA_ANTES_DEL_BUCLE), HORA_DE_RESPONDER),
      hacer: () => {
        responderConDiferencia(mundo, plan, { numero: 0, puntos: DIFERENCIA_DE_LA_PANTALLA });
      },
    });
  }
  const ultima = plan.fechas.at(-1);
  if (plan.abierta && ultima !== undefined) {
    const numero = plan.fechas.length + 1;
    eventos.push(
      {
        cuando: instanteUtc(sumarDias(ultima, DIAS_DE_LA_SEMANA_ABIERTA), HORA_DE_RESPONDER),
        hacer: () => {
          responderConDiferencia(mundo, plan, { numero, puntos: DIFERENCIA_DE_LA_PANTALLA });
        },
      },
      { cuando: cierreDe(sumarDias(ultima, DIAS_ENTRE_BUCLES)), hacer: () => undefined },
    );
  }
  return eventos;
}

/** Ejecuta el bucle y lo termina con una intención, en el dominio del plan. */
function cerrarEnElDominio(mundo: Mundo, dominio: string): void {
  const habitual = mundo.dominio;
  mundo.dominio = dominio;
  try {
    cerrarBucleSemanal(mundo, INTENCION_DE_PRUEBA);
  } finally {
    mundo.dominio = habitual;
  }
}

/** Hace todo lo de todos los planes en orden de fecha (el reloj de prueba solo avanza). */
function ejecutarPlanes(mundo: Mundo): void {
  const parametros = mundo.parametros;
  const planes = [...escenarioSemanas(mundo).planes.values()];
  planes.forEach((plan) => {
    // Un dominio existe cuando tiene contenido: el que no recibe respuestas también necesita un ítem.
    mundo.contenido(plan.dominio).asegurarItem(itemsDeLaSemana(0)[0] ?? '', OBJETIVO);
    mundo.terminarDiagnosticoSinItems(0, plan.dominio);
  });
  const eventos = planes.flatMap((plan) => [
    ...plan.fechas.flatMap((_, posicion) => eventosDeLaSemana(mundo, plan, posicion)),
    ...eventosDeLosExtremos(mundo, plan),
  ]);
  for (const evento of eventos.toSorted((primero, segundo) => primero.cuando.getTime() - segundo.cuando.getTime())) {
    mundo.reloj.fijar(evento.cuando);
    evento.hacer();
  }
  mundo.parametros = parametros;
}

// --- Lo que saca la persona de la exportación -------------------------------------------------------------

function filasDelDominio(mundo: Mundo, fichero: string, dominio: string): readonly FilaCsv[] {
  return exportar(mundo, fichero).filas.filter((fila) => fila['dominio'] === dominio);
}

function cierresDe(mundo: Mundo, dominio: string): readonly Date[] {
  return planDe(mundo, dominio).fechas.map(cierreDe);
}

/** La diferencia de la semana del bucle de esa fecha, sacada de respuestas.csv; falla si no tuvo respuestas que cuenten. */
export function diferenciaDeLaSemanaDel(mundo: Mundo, fecha: string): DiferenciaDeSemana {
  const respuestas = filasDelDominio(mundo, 'respuestas.csv', mundo.dominio);
  const semana = semanasDeLosBucles(cierresDe(mundo, mundo.dominio)).find(
    (candidata) => candidata.cierre.getTime() === cierreDe(fecha).getTime(),
  );
  assert.ok(semana !== undefined, `No hubo ningún bucle el ${fecha}`);
  const diferencia = diferenciaDeLaSemana(filasDeLaSemana(respuestas, semana));
  assert.ok(diferencia !== undefined, `respuestas.csv no tiene respuestas que cuenten en la semana del ${fecha}`);
  return diferencia;
}

/** Separa las semanas del dominio por la primera fila de pantallas_calibracion.csv de ese dominio. */
export function separarLasSemanas(mundo: Mundo, dominio: string): SemanasSeparadas {
  const primera = filasDelDominio(mundo, 'pantallas_calibracion.csv', dominio)[0];
  const fecha = primera === undefined ? undefined : instanteDeLaFila(primera);
  const separadas = separarSemanas(semanasDeLosBucles(cierresDe(mundo, dominio)), fecha);
  escenarioSemanas(mundo).separadas.set(dominio, separadas);
  return separadas;
}

/** Compara las semanas del dominio con lo que salió de respuestas.csv y de pantallas_calibracion.csv, y nada más. */
export function compararElDominio(mundo: Mundo, dominio: string): Comparacion | undefined {
  const comparacion = compararSemanas(
    {
      respuestas: filasDelDominio(mundo, 'respuestas.csv', dominio),
      pantallas: filasDelDominio(mundo, 'pantallas_calibracion.csv', dominio),
    },
    cierresDe(mundo, dominio),
  );
  escenarioSemanas(mundo).comparado = { comparacion };
  return comparacion;
}
