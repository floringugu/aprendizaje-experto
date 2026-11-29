import type { FilaCsv } from './csv.ts';
import { MS_POR_DIA } from './reloj.ts';

// La comparación de INST-3, tal como la saca la persona de la exportación: la aplicación no la calcula ni la
// enseña. Son funciones puras sobre las filas de respuestas.csv y de pantallas_calibracion.csv y las fechas de
// los bucles semanales; los pasos las usan para comprobar lo que sale de `exportarCsv`.

const PUNTOS = 100;
const DIAS_DE_LA_SEMANA = 7;
/** Contextos de respuestas.csv que no cuentan en la calibración: exploración, prepreguntas, reintentos y experimentos (CALI-2.3, 2.5, 2.6, 12.2). */
const CONTEXTOS_FUERA = new Set(['exploracion', 'prepregunta', 'reintento']);

/** Una semana es la que cierra un bucle semanal: de las respuestas posteriores al bucle anterior hasta el suyo. */
export interface Semana {
  readonly desde: Date;
  readonly cierre: Date;
}

/** La calibración de una semana con respuestas (CALI-2): confianza media, acierto y su diferencia, en puntos. */
export interface DiferenciaDeSemana {
  readonly confianzaMedia: number;
  readonly acierto: number;
  readonly diferencia: number;
}

/** Las semanas de un dominio separadas por la primera pantalla de calibración. */
export interface SemanasSeparadas {
  readonly antes: readonly Semana[];
  readonly despues: readonly Semana[];
}

/** La media de lo que se desvía la confianza del acierto en un lado del corte, con y sin signo. */
export interface ResumenDeLado {
  readonly semanas: number;
  readonly diferenciaMedia: number;
  readonly distanciaMedia: number;
}

export interface Comparacion {
  readonly antes: ResumenDeLado;
  readonly despues: ResumenDeLado;
}

/** Los instantes de las filas del CSV son UTC y no llevan la «Z». */
export function instanteDeLaFila(fila: FilaCsv): Date {
  return new Date(`${fila['fecha'] ?? ''}Z`);
}

function media(valores: readonly number[]): number {
  return valores.reduce((suma, valor) => suma + valor, 0) / valores.length;
}

/** Las semanas que cierran los bucles, en orden: la primera abarca los 7 días anteriores a su bucle. */
export function semanasDeLosBucles(cierres: readonly Date[]): readonly Semana[] {
  return cierres.map((cierre, posicion) => ({
    desde: cierres[posicion - 1] ?? new Date(cierre.getTime() - DIAS_DE_LA_SEMANA * MS_POR_DIA),
    cierre,
  }));
}

/** Las filas de respuestas.csv de la semana: después del bucle anterior y hasta el suyo, a la hora de este incluida. */
export function filasDeLaSemana(respuestas: readonly FilaCsv[], semana: Semana): readonly FilaCsv[] {
  return respuestas.filter((fila) => {
    const instante = instanteDeLaFila(fila).getTime();
    return instante > semana.desde.getTime() && instante <= semana.cierre.getTime();
  });
}

function cuenta(fila: FilaCsv): boolean {
  const contexto = fila['contexto'] ?? '';
  return fila['confianza'] !== '' && !CONTEXTOS_FUERA.has(contexto) && !contexto.startsWith('experimento_');
}

/** La diferencia de la semana con las reglas de CALI-2; `undefined` si no tiene ninguna fila que cuente. */
export function diferenciaDeLaSemana(filas: readonly FilaCsv[]): DiferenciaDeSemana | undefined {
  const validas = filas.filter(cuenta);
  if (validas.length === 0) {
    return undefined;
  }
  const confianzaMedia = media(validas.map((fila) => Number(fila['confianza'])));
  const acierto = media(validas.map((fila) => (fila['correcta'] === 'true' ? PUNTOS : 0)));
  return { confianzaMedia, acierto, diferencia: confianzaMedia - acierto };
}

/**
 * Separa las semanas por el corte del dominio: la primera pantalla de calibración. La semana del bucle que la
 * enseñó cuenta como «antes»; las siguientes, como «después». Sin pantallas, todas son «antes».
 */
export function separarSemanas(semanas: readonly Semana[], primeraPantalla: Date | undefined): SemanasSeparadas {
  const quienLaEnseno =
    primeraPantalla === undefined
      ? -1
      : semanas.findIndex((semana) => semana.cierre.getTime() >= primeraPantalla.getTime());
  // Sin pantalla, o con una posterior a todos los bucles, ninguna semana es «después».
  const corte = quienLaEnseno === -1 ? semanas.length : quienLaEnseno + 1;
  return { antes: semanas.slice(0, corte), despues: semanas.slice(corte) };
}

function resumir(diferencias: readonly number[]): ResumenDeLado {
  return {
    semanas: diferencias.length,
    diferenciaMedia: media(diferencias),
    distanciaMedia: media(diferencias.map(Math.abs)),
  };
}

/** Compara los dos lados; sin al menos una semana con respuestas a cada lado no hay con qué comparar. */
export function comparar(antes: readonly number[], despues: readonly number[]): Comparacion | undefined {
  if (antes.length === 0 || despues.length === 0) {
    return undefined;
  }
  return { antes: resumir(antes), despues: resumir(despues) };
}

/** Las diferencias de las semanas con respuestas de uno de los lados del corte. */
export function diferenciasDeLasSemanas(respuestas: readonly FilaCsv[], semanas: readonly Semana[]): readonly number[] {
  return semanas.flatMap((semana) => {
    const calibracion = diferenciaDeLaSemana(filasDeLaSemana(respuestas, semana));
    return calibracion === undefined ? [] : [calibracion.diferencia];
  });
}

/** Lo que saca la persona de las dos exportaciones: separa las semanas por la primera pantalla y las compara. */
export function compararSemanas(
  exportaciones: { readonly respuestas: readonly FilaCsv[]; readonly pantallas: readonly FilaCsv[] },
  cierres: readonly Date[],
): Comparacion | undefined {
  const primera = exportaciones.pantallas[0];
  const { antes, despues } = separarSemanas(
    semanasDeLosBucles(cierres),
    primera === undefined ? undefined : instanteDeLaFila(primera),
  );
  return comparar(
    diferenciasDeLasSemanas(exportaciones.respuestas, antes),
    diferenciasDeLasSemanas(exportaciones.respuestas, despues),
  );
}
