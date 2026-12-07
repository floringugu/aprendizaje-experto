// El «Examen final» sin la IA ni el estado (TARE-2): leer el JSON que escribe la IA, comprobar lo que se puede
// comprobar sin leer las preguntas, corregir lo que se corrige solo y calcular el acierto. El examen comprobado
// conserva los nombres del formato de la IA (`preguntas_cerradas`, `respuesta_de_referencia`…): así se guarda tal
// cual en `progreso.json` y se vuelve a leer con `leerExamen`.

import { sinIndefinidos } from '../comun/sin-indefinidos.ts';
import type { AbiertaCorregida, CriterioCorregido } from './correccion-abierta.ts';
import { falta, leerExamen } from './lectura-del-examen.ts';
import type {
  CodigoDeFalta,
  ContextoDelExamen,
  ExamenComprobado,
  Falta,
  Lectura,
  ModeloDelExamen,
  PreguntaDelExamen,
} from './tipos-del-examen.ts';

// Los tipos que usa el resto del código y `leerExamen` se importan desde aquí, aunque vivan en `tipos-del-examen.ts` y
// `lectura-del-examen.ts`.
export type {
  CodigoDeFalta,
  ContextoDelExamen,
  ExamenComprobado,
  Falta,
  Lectura,
  ModeloDelExamen,
  PreguntaDelExamen,
} from './tipos-del-examen.ts';
export { leerExamen };

// --- Lo que necesita `comprobarExamen` ---

/** Las preguntas de un examen comprobado: lo que miran las comprobaciones del dominio. */
type Preguntas = readonly PreguntaDelExamen[];

function faltasDeObjetivos(preguntas: Preguntas, objetivos: readonly string[]): Falta[] {
  const conocidos = new Set(objetivos);
  const sinPregunta = objetivos.filter((objetivo) => !preguntas.some((pregunta) => pregunta.objetivo === objetivo));
  return [
    ...preguntas.filter(({ objetivo }) => !conocidos.has(objetivo)).map(({ id }) => falta('formato_no_valido', id)),
    ...sinPregunta.map((objetivo): Falta => ({ codigo: 'sin_pregunta_de_objetivo', objetivo })),
  ];
}

const sumar = (modelos: readonly ModeloDelExamen[], campo: 'preguntas_cerradas' | 'preguntas_abiertas'): number =>
  modelos.reduce((suma, modelo) => suma + modelo[campo], 0);

function faltasDeProporcion({ modelos, preguntas }: ExamenComprobado): Falta[] {
  const abiertasDeModelos = sumar(modelos, 'preguntas_abiertas');
  const preguntasDeModelos = abiertasDeModelos + sumar(modelos, 'preguntas_cerradas');
  const esperadas = Math.round((preguntas.length * abiertasDeModelos) / preguntasDeModelos);
  const abiertas = preguntas.filter(({ tipo }) => tipo === 'abierta').length;
  // Sin preguntas en los modelos, `esperadas` es NaN (0 / 0) y ninguna diferencia con NaN es mayor que 1: no se mira (F5).
  // Por eso se pregunta por «mayor que 1» y no por «como mucho 1»: con NaN, esta última daría `false` y se rechazaría.
  const fueraDeProporcion = Math.abs(abiertas - esperadas) > 1;
  // Los límites que se enseñan a la persona: lo esperado menos uno (sin bajar de 0) y lo esperado más uno.
  return fueraDeProporcion
    ? [{ codigo: 'abiertas_fuera_de_proporcion', abiertas, minimo: Math.max(0, esperadas - 1), maximo: esperadas + 1 }]
    : [];
}

/** Dos enunciados son iguales si lo son sin mayúsculas, sin espacios al principio ni al final y con los espacios repetidos reducidos a uno (F7). */
const normalizar = (enunciado: string): string => enunciado.trim().replace(/\s+/g, ' ').toLowerCase();

/** Un enunciado ya visto y, si es de un examen, cuándo se entregó. */
interface EnunciadoVisto {
  readonly enunciado: string;
  readonly entregadoEn?: Date;
}

/**
 * Una falta, con su `pregunta`, por cada pregunta cuyo enunciado es igual a uno de `vistos`. Si el enunciado visto
 * trae fecha, la falta lleva `examenDel`: la del más reciente de los que coinciden.
 */
function faltasDeRepeticion(preguntas: Preguntas, codigo: CodigoDeFalta, vistos: readonly EnunciadoVisto[]): Falta[] {
  return preguntas.flatMap(({ id, enunciado }) => {
    const iguales = vistos.filter((visto) => normalizar(visto.enunciado) === normalizar(enunciado));
    if (iguales.length === 0) {
      return [];
    }
    const fechas = iguales.flatMap(({ entregadoEn }) => (entregadoEn === undefined ? [] : [entregadoEn.getTime()]));
    const examenDel = fechas.length === 0 ? undefined : new Date(Math.max(...fechas));
    return [{ ...falta(codigo, id), ...sinIndefinidos({ examenDel }) }];
  });
}

/**
 * `leerExamen` y, si se lee, lo que depende del dominio, con todas las faltas que haya:
 * - `formato_no_valido` con su `pregunta`: es de un objetivo que no está en `objetivos`.
 * - `sin_pregunta_de_objetivo`, una por objetivo de `objetivos` sin pregunta, con su `objetivo` (F4).
 * - `abiertas_fuera_de_proporcion`: el número de abiertas se aparta en más de una de
 *   `esperadas = round(preguntas × abiertas de los modelos / preguntas de los modelos)`, con las sumas de todos los
 *   modelos citados. Sin preguntas en los modelos no se mira (F5). Lleva `abiertas` (las del examen), `minimo`
 *   (`max(0, esperadas − 1)`) y `maximo` (`esperadas + 1`): con 6 abiertas y 4 esperadas, de 3 a 5.
 * - `repite_enunciado_del_contenido` y `repite_enunciado_de_examen_anterior`, con su `pregunta`: el enunciado es
 *   igual a uno de los de `contexto`, sin contar mayúsculas, espacios al principio y al final, ni espacios repetidos
 *   (F7). Un enunciado parafraseado no se detecta (decisión 8 de `specs-examen-final`). La de examen anterior lleva
 *   además `examenDel`: la fecha de entrega del examen más reciente que tuvo ese enunciado.
 */
export function comprobarExamen(json: unknown, contexto: ContextoDelExamen): Lectura {
  const lectura = leerExamen(json);
  if (!lectura.ok) {
    return lectura;
  }
  const { preguntas } = lectura.examen;
  const faltas = [
    ...faltasDeObjetivos(preguntas, contexto.objetivos),
    ...faltasDeProporcion(lectura.examen),
    ...faltasDeRepeticion(
      preguntas,
      'repite_enunciado_del_contenido',
      contexto.enunciadosDelContenido.map((enunciado) => ({ enunciado })),
    ),
    ...faltasDeRepeticion(preguntas, 'repite_enunciado_de_examen_anterior', contexto.enunciadosDeExamenes),
  ];
  return faltas.length > 0 ? { ok: false, faltas } : lectura;
}

/** De dónde sale la duración que enseña la aplicación (TARE-2.8, TARE-2.9). */
export type OrigenDeLaDuracion =
  | { readonly origen: 'modelo'; readonly documento?: string; readonly universidad?: string }
  | { readonly origen: 'ia'; readonly preguntas: number };

/**
 * La duración propuesta por la IA lleva el número de preguntas del examen; la de los modelos, el primer modelo
 * con `minutos` iguales a los del examen o, si ninguno, el primero con `minutos`.
 */
export function origenDeLaDuracion(examen: ExamenComprobado): OrigenDeLaDuracion {
  if (examen.duracion.propuesta_por_la_ia) {
    return { origen: 'ia', preguntas: examen.preguntas.length };
  }
  const conMinutos = examen.modelos.filter(({ minutos }) => minutos !== undefined);
  const elegido = conMinutos.find(({ minutos }) => minutos === examen.duracion.minutos) ?? conMinutos[0];
  // Un examen leído con `leerExamen` siempre tiene un modelo con minutos si la duración sale de los modelos; sin él, no hay a quién citar.
  return { origen: 'modelo', ...sinIndefinidos({ documento: elegido?.documento, universidad: elegido?.universidad }) };
}

// Los milisegundos de un minuto, sacados de la propia fecha (un minuto después del origen) porque `unidades.ts`
// todavía no los exporta y en `src/` no hay números sueltos.
const MS_POR_MINUTO = new Date(0).setUTCMinutes(1);

/** El instante en que se acaba el tiempo del examen: `empezadoEn` más sus minutos. */
export function finDelExamen(examen: ExamenComprobado, empezadoEn: Date): Date {
  return new Date(empezadoEn.getTime() + examen.duracion.minutos * MS_POR_MINUTO);
}

export type ResultadoDePregunta = 'acertada' | 'fallada' | 'dudosa';

export interface PreguntaCorregida {
  readonly id: string;
  readonly objetivo: string;
  readonly tipo: 'cerrada' | 'abierta';
  readonly enunciado: string;
  /** `undefined` si la persona no la respondió. */
  readonly respuesta: string | undefined;
  readonly resultado: ResultadoDePregunta;
  /** Solo una abierta que corrigió la IA: cada criterio de su rúbrica, con sus notas y su mediana (TARE-4.5, INST-1.4). */
  readonly criterios?: readonly CriterioCorregido[];
}

function resultadoDeLaPregunta(pregunta: PreguntaDelExamen, respuesta: string | undefined): ResultadoDePregunta {
  if (respuesta === undefined) {
    return 'fallada';
  }
  if (pregunta.tipo === 'abierta') {
    return 'dudosa';
  }
  return respuesta === pregunta.correcta ? 'acertada' : 'fallada';
}

/**
 * Las preguntas del examen, en su orden, con la respuesta de `respuestas` (id → texto) y su resultado: sin
 * responder, `fallada` (TARE-2.10); una cerrada, `acertada` si la respuesta es su `correcta` y si no `fallada`
 * (TARE-4.1); una abierta respondida, el resultado y los `criterios` de su corrección en `abiertas` (id →
 * `juntarPasadas`) o, si no está, `dudosa` y sin `criterios`: la IA no la pudo corregir, y no cuenta.
 */
export function corregirEntrega(
  examen: ExamenComprobado,
  respuestas: ReadonlyMap<string, string>,
  abiertas: ReadonlyMap<string, AbiertaCorregida>,
): readonly PreguntaCorregida[] {
  return examen.preguntas.map((pregunta) => {
    const respuesta = respuestas.get(pregunta.id);
    const { id, objetivo, tipo, enunciado } = pregunta;
    // Solo una abierta respondida mira `abiertas`: una cerrada no lo necesita y una sin responder ya está fallada.
    const corregida = respuesta !== undefined && tipo === 'abierta' ? abiertas.get(id) : undefined;
    return {
      id,
      objetivo,
      tipo,
      enunciado,
      respuesta,
      resultado: corregida?.resultado ?? resultadoDeLaPregunta(pregunta, respuesta),
      // Sin corrección, la clave `criterios` no está (con `exactOptionalPropertyTypes` no puede valer `undefined`).
      ...sinIndefinidos({ criterios: corregida?.criterios }),
    };
  });
}

export interface AciertoDelExamen {
  readonly aprobado: boolean;
  /** `cuentan`: las preguntas que no son `dudosa`. */
  readonly acierto: { readonly acertadas: number; readonly cuentan: number };
  /** Los objetivos con preguntas que cuentan y un acierto por debajo de `aciertoMinimo`, en el orden de las preguntas. */
  readonly objetivosFallados: readonly string[];
}

interface PreguntaConResultado {
  readonly objetivo: string;
  readonly resultado: ResultadoDePregunta;
}

function contarAciertos(preguntas: readonly PreguntaConResultado[]): AciertoDelExamen['acierto'] {
  const cuentan = preguntas.filter(({ resultado }) => resultado !== 'dudosa');
  return { acertadas: cuentan.filter(({ resultado }) => resultado === 'acertada').length, cuentan: cuentan.length };
}

// Sin preguntas que cuentan, `acertadas / cuentan` es NaN (0 / 0) y NaN no es menor que nada: no está por debajo.
const estaPorDebajo = ({ acertadas, cuentan }: AciertoDelExamen['acierto'], aciertoMinimo: number): boolean =>
  acertadas / cuentan < aciertoMinimo;

/**
 * Aprobado si hay alguna pregunta que cuenta y `acertadas / cuentan ≥ aciertoMinimo` (TARE-3, TARE-4.4). Un
 * objetivo con todas sus preguntas dudosas no está fallado.
 */
export function aciertoDelExamen(
  preguntas: readonly { readonly objetivo: string; readonly resultado: ResultadoDePregunta }[],
  aciertoMinimo: number,
): AciertoDelExamen {
  const acierto = contarAciertos(preguntas);
  const objetivos = [...new Set(preguntas.map(({ objetivo }) => objetivo))];
  return {
    aprobado: acierto.cuentan > 0 && !estaPorDebajo(acierto, aciertoMinimo),
    acierto,
    objetivosFallados: objetivos.filter((objetivo) =>
      estaPorDebajo(contarAciertos(preguntas.filter((pregunta) => pregunta.objetivo === objetivo)), aciertoMinimo),
    ),
  };
}

/** Un examen entregado, con lo que mira `intentosCuentanDesde`. */
interface EntregadoConResultados {
  readonly entregadoEn: Date;
  readonly preguntas: readonly PreguntaConResultado[];
}

/**
 * Por objetivo, desde qué instante cuentan sus intentos para el dominio (TARE-5): la entrega del último examen
 * suspendido (`aciertoDelExamen` con `aciertoMinimo`) entre sus `objetivosFallados`. Cuentan los intentos
 * posteriores a ese instante, no los del mismo. Un objetivo que no falló en ningún examen suspendido no está.
 */
export function intentosCuentanDesde(
  entregados: readonly EntregadoConResultados[],
  aciertoMinimo: number,
): ReadonlyMap<string, Date> {
  // Del más antiguo al más reciente: en un `Map`, la última pareja de una clave es la que queda.
  const porFecha = entregados.toSorted((uno, otro) => uno.entregadoEn.getTime() - otro.entregadoEn.getTime());
  const fallados = porFecha.flatMap(({ entregadoEn, preguntas }) => {
    const { aprobado, objetivosFallados } = aciertoDelExamen(preguntas, aciertoMinimo);
    // Un examen aprobado no cuenta, aunque un objetivo tenga poco acierto.
    return aprobado ? [] : objetivosFallados.map((objetivo): [string, Date] => [objetivo, entregadoEn]);
  });
  return new Map(fallados);
}
