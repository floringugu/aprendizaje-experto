import assert from 'node:assert/strict';
import type {
  CodigoDeFalta,
  ExamenDeLaIa,
  ExamenPresentado,
  ModeloCitado,
  PeticionDeExamenEntregado,
  PreguntaAbiertaDeLaIa,
  PreguntaCerradaDeLaIa,
  ResultadoDeEmpezar,
  ResultadoDePregunta,
  ResultadoDelExamen,
} from '../../../src/aplicacion/tare/examen-final.ts';
import { dominarObjetivo } from './acciones.ts';
import { presente } from './comprobar.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import type { PreguntaDePartida } from './escenario-tareas.ts';
import { instanteUtc, soloFecha } from './reloj.ts';

// Lo que comparten los pasos del «Examen final» (TARE-2 a TARE-5): el examen válido que escribe la IA
// de prueba, cómo estropearlo, y la costura para sembrar exámenes ya entregados. Va aparte de
// acciones.ts y mundo.ts, que comparten todos los tickets de pasos.

const CERRADAS_POR_DEFECTO = 6;
const ABIERTAS_POR_DEFECTO = 4;
const MINUTOS_PROPUESTOS = 60;
const PREGUNTAS_DEL_ACIERTO = 100;
const UN_MINUTO = 60_000;
const HORA_DEL_EXAMEN = '12:00:00';
const NIVELES_POR_DEFECTO = [
  { nivel: 0, descriptor: 'no responde' },
  { nivel: 1, descriptor: 'responde a medias' },
  { nivel: 2, descriptor: 'responde bien' },
];

export type PreguntaSembrada = PeticionDeExamenEntregado['preguntas'][number];

export function idsDeObjetivos(actual: Mundo): readonly string[] {
  return actual.contenido().objetivos.map((objetivo) => objetivo.id);
}

export function preguntaCerrada(id: string, objetivo: string): PreguntaCerradaDeLaIa {
  return { tipo: 'cerrada', id, objetivo, enunciado: `Enunciado de ${id}`, opciones: ['a', 'b', 'c'], correcta: 'b' };
}

/** Una abierta completa: rúbrica con un criterio, respuesta de referencia y un ejemplo por nivel. */
export function preguntaAbierta(id: string, objetivo: string): PreguntaAbiertaDeLaIa {
  return {
    tipo: 'abierta',
    id,
    objetivo,
    enunciado: `Enunciado de ${id}`,
    rubrica: [{ criterio: 'Argumento', niveles: NIVELES_POR_DEFECTO, nivel_que_basta: 2 }],
    respuesta_de_referencia: `Respuesta de referencia de ${id}`,
    ejemplos_por_nivel: NIVELES_POR_DEFECTO.map(({ nivel }) => ({
      nivel,
      ejemplo: `Ejemplo de nivel ${String(nivel)}`,
    })),
  };
}

function modelosCitados(actual: Mundo, cerradas: number, abiertas: number): readonly ModeloCitado[] {
  const modelo = actual.tareas.modeloDelMaterial;
  if (modelo === undefined) {
    return [
      {
        universidad: 'Universidad de ejemplo',
        direccion: 'https://ejemplo.edu/examen-final.pdf',
        preguntas_cerradas: cerradas,
        preguntas_abiertas: abiertas,
      },
    ];
  }
  return [
    {
      documento: modelo.documento,
      preguntas_cerradas: modelo.cerradas,
      preguntas_abiertas: modelo.abiertas,
      ...(modelo.minutos === undefined ? {} : { minutos: modelo.minutos }),
    },
  ];
}

function duracionDelModelo(actual: Mundo): NonNullable<ExamenDeLaIa['duracion']> {
  const minutos = actual.tareas.modeloDelMaterial?.minutos;
  return minutos === undefined
    ? { minutos: MINUTOS_PROPUESTOS, propuesta_por_la_ia: true }
    : { minutos, propuesta_por_la_ia: false };
}

function preguntasPorDefecto(actual: Mundo, cerradas: number, abiertas: number): readonly PreguntaDePartida[] {
  const objetivos = idsDeObjetivos(actual);
  const objetivoDe = (posicion: number): string => objetivos[posicion % objetivos.length] ?? 'O1';
  return Array.from({ length: cerradas + abiertas }, (_, posicion) =>
    posicion < cerradas
      ? preguntaCerrada(`Q${String(posicion + 1)}`, objetivoDe(posicion))
      : preguntaAbierta(`Q${String(posicion + 1)}`, objetivoDe(posicion)),
  );
}

/** Las preguntas de partida, más una cerrada por cada objetivo que no cubran. */
function completarObjetivos(actual: Mundo, partida: readonly PreguntaDePartida[]): readonly PreguntaDePartida[] {
  const cubiertos = new Set(partida.map((pregunta) => pregunta.objetivo));
  const faltan = idsDeObjetivos(actual).filter((objetivo) => !cubiertos.has(objetivo));
  return [...partida, ...faltan.map((objetivo) => preguntaCerrada(`F${objetivo.slice(1)}`, objetivo))];
}

/** Cuántas preguntas de cada tipo lleva el examen de la IA. */
export interface Proporcion {
  readonly cerradas: number;
  readonly abiertas: number;
}

const PROPORCION_POR_DEFECTO: Proporcion = { cerradas: CERRADAS_POR_DEFECTO, abiertas: ABIERTAS_POR_DEFECTO };

/**
 * El examen que cumple todo lo que la aplicación comprueba. Sin preguntas de partida son 10 (6 cerradas y
 * 4 abiertas); con ellas (TARE-4), las de partida y una cerrada de relleno por objetivo que falte. Con
 * `proporcion` lleva otra mezcla de preguntas, pero los modelos citados siguen con sus cifras (TARE-2.7).
 */
export function examenValido(actual: Mundo, proporcion?: Proporcion): ExamenDeLaIa {
  const partida = actual.tareas.preguntasDePartida;
  const mezcla = proporcion ?? PROPORCION_POR_DEFECTO;
  const preguntas =
    partida.length > 0 && proporcion === undefined
      ? completarObjetivos(actual, partida)
      : preguntasPorDefecto(actual, mezcla.cerradas, mezcla.abiertas);
  const abiertas = preguntas.filter((pregunta) => pregunta.tipo === 'abierta').length;
  const citadas =
    proporcion === undefined ? { cerradas: preguntas.length - abiertas, abiertas } : PROPORCION_POR_DEFECTO;
  return {
    modelos: modelosCitados(actual, citadas.cerradas, citadas.abiertas),
    duracion: duracionDelModelo(actual),
    preguntas,
  };
}

/** La persona domina todos los objetivos del dominio por el camino de verdad (los que ya tienen intentos, no). */
export function dominarTodos(actual: Mundo): void {
  idsDeObjetivos(actual).forEach((objetivo) => {
    const items = actual.contenido().itemsDe(objetivo);
    if (!items.every((item) => actual.intentos.has(item.id))) {
      dominarObjetivo(actual, objetivo);
    }
  });
}

/** Pide el examen a la IA de prueba si un «Cuando» lo dejó pendiente; deja lo que la aplicación respondió. */
export async function empezarSiPendiente(actual: Mundo): Promise<void> {
  if (!actual.tareas.empezarPendiente) {
    return;
  }
  actual.tareas.empezarPendiente = false;
  const app = await actual.listoAsincrono();
  actual.externos.iaDeExamenes.respuestaExamen = actual.tareas.examenDeLaIa ?? examenValido(actual);
  actual.tareas.resultadoEmpezar = aceptado(await app.empezarExamenFinal({ dominio: actual.dominio }));
}

/** Domina, empieza el examen, responde lo que dice `respuestas` (pregunta → respuesta) y lo entrega. */
export async function responderYEntregar(actual: Mundo, respuestas: Readonly<Record<string, string>>): Promise<void> {
  dominarTodos(actual);
  actual.externos.iaDeExamenes.respuestaExamen = actual.tareas.examenDeLaIa ?? examenValido(actual);
  const app = actual.aplicacion();
  actual.tareas.resultadoEmpezar = aceptado(await app.empezarExamenFinal({ dominio: actual.dominio }));
  Object.entries(respuestas).forEach(([pregunta, respuesta]) => {
    aceptado(app.responderPreguntaDelExamen({ dominio: actual.dominio, pregunta, respuesta }));
  });
  actual.tareas.resultadoDelExamen = aceptado(await app.entregarExamenFinal({ dominio: actual.dominio }));
}

/** El reloj salta a la fecha a mediodía, si aún no ha llegado a ella: nunca retrocede. */
export function irALaFecha(actual: Mundo, fecha: string): void {
  const instante = instanteUtc(fecha, HORA_DEL_EXAMEN);
  if (instante.getTime() > actual.reloj.ahora().getTime()) {
    actual.reloj.fijar(instante);
  }
}

/**
 * Deja un examen ya corregido en la aplicación, entregado ahora. El reloj avanza un minuto antes y otro
 * después, para que lo que la persona responda luego sea posterior al examen (TARE-5.2).
 */
export function sembrarExamen(actual: Mundo, preguntas: readonly PreguntaSembrada[]): ResultadoDelExamen {
  actual.reloj.avanzarMs(UN_MINUTO);
  const resultado = aceptado(actual.aplicacion().registrarExamenEntregado({ dominio: actual.dominio, preguntas }));
  actual.reloj.avanzarMs(UN_MINUTO);
  actual.tareas.resultadoDelExamen = resultado;
  return resultado;
}

/** `total` preguntas del objetivo (o de todos, por turnos): primero las dudosas, luego las acertadas y el resto falladas. */
export function preguntasSembradas(
  actual: Mundo,
  cuentas: { readonly total: number; readonly dudosas: number; readonly acertadas: number; readonly objetivo?: string },
): readonly PreguntaSembrada[] {
  const objetivos = cuentas.objetivo === undefined ? idsDeObjetivos(actual) : [cuentas.objetivo];
  const fecha = soloFecha(actual.reloj.ahora());
  return Array.from({ length: cuentas.total }, (_, posicion): PreguntaSembrada => {
    const resultado: ResultadoDePregunta =
      posicion < cuentas.dudosas ? 'dudosa' : posicion < cuentas.dudosas + cuentas.acertadas ? 'acertada' : 'fallada';
    const numero = String(posicion + 1);
    return {
      id: `${cuentas.objetivo ?? 'Q'}-${numero}`,
      objetivo: objetivos[posicion % objetivos.length] ?? 'O1',
      enunciado: `Pregunta ${numero} del examen del ${fecha}`,
      resultado,
    };
  });
}

/** Un examen sembrado en esa fecha con ese acierto exacto: 100 cerradas, `round(fraccion × 100)` acertadas y el resto falladas. */
export function sembrarPorAcierto(actual: Mundo, fecha: string, fraccion: number): ResultadoDelExamen {
  const acertadas = Math.round(fraccion * PREGUNTAS_DEL_ACIERTO);
  irALaFecha(actual, fecha);
  return sembrarExamen(actual, preguntasSembradas(actual, { total: PREGUNTAS_DEL_ACIERTO, dudosas: 0, acertadas }));
}

/** «16 de 18 (89 %)» o «sin preguntas que cuenten»: el acierto como lo escriben los escenarios. */
export function describirAcierto(resultado: ResultadoDelExamen): string {
  const { acertadas, cuentan } = resultado.acierto;
  return cuentan === 0
    ? 'sin preguntas que cuenten'
    : `${String(acertadas)} de ${String(cuentan)} (${String(Math.round((100 * acertadas) / cuentan))} %)`;
}

// --- Cómo se mira lo que respondió la aplicación al empezar --------------------------------------------

function respuestaAlEmpezar(actual: Mundo): ResultadoDeEmpezar {
  return presente(actual.tareas.resultadoEmpezar, 'lo que respondió la aplicación al empezar el examen');
}

export function examenPresentado(actual: Mundo): ExamenPresentado {
  const respuesta = respuestaAlEmpezar(actual);
  assert.equal(respuesta.presentado, true, 'La aplicación no presentó el examen');
  return respuesta.examen;
}

/** Lo que la aplicación dijo que le faltaba al examen que no presentó, y lo que ofrece hacer. */
export function faltasDelExamen(actual: Mundo): { codigos: readonly CodigoDeFalta[]; ofrece: string } {
  const respuesta = respuestaAlEmpezar(actual);
  assert.equal(respuesta.presentado, false, 'La aplicación presentó un examen que no debía');
  return { codigos: respuesta.faltas.map((falta) => falta.codigo), ofrece: respuesta.ofrece };
}
