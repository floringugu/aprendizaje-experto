import assert from 'node:assert/strict';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';

export type FilaCsv = Readonly<Record<string, string>>;

export interface CsvLeido {
  readonly cabecera: readonly string[];
  readonly filas: readonly FilaCsv[];
}

/** Un campo (entre comillas dobles o sin ellas) y lo que lo cierra: una coma, el fin de la fila o el del texto. */
const CAMPO = /("(?:[^"]|"")*"|[^,\r\n"]*)(,|\r?\n|$)/g;

/** Parte el texto en filas de campos (RFC 4180): una coma o un salto dentro de comillas dobles no separa. */
function partirEnFilas(texto: string): readonly (readonly string[])[] {
  const filas: string[][] = [];
  let fila: string[] = [];
  for (const [, crudo = '', fin = ''] of texto.matchAll(CAMPO)) {
    fila.push(crudo.startsWith('"') ? crudo.slice(1, -1).replaceAll('""', '"') : crudo);
    if (fin !== ',') {
      filas.push(fila);
      fila = [];
    }
  }
  return filas.filter((campos) => campos.length > 1 || campos[0] !== '');
}

/**
 * Lee un CSV de la exportación: coma como separador, una fila de cabecera y los campos con coma o salto de
 * línea entre comillas dobles (INST-1.6).
 */
export function leerCsv(texto: string): CsvLeido {
  const [cabecera = [], ...datos] = partirEnFilas(texto);
  const filas = datos.map((valores) =>
    Object.fromEntries(cabecera.map((columna, posicion) => [columna, valores[posicion] ?? ''])),
  );
  return { cabecera, filas };
}

/** El CSV tiene su fila de cabecera y ninguna de datos. */
export function comprobarSoloLaCabecera(csv: CsvLeido): void {
  assert.ok(csv.cabecera.length > 0, 'El fichero no tiene ni siquiera la cabecera');
  assert.deepEqual(csv.filas, []);
}

/**
 * Exporta el CSV como lo haría la persona y devuelve su texto tal cual. Efecto: lo guarda como «el último CSV exportado», así
 * que pisa al de un `Cuando … exporta` anterior; quien lo llame y luego lea `ultimoCsv` recibe este fichero, no aquel.
 */
export function exportarTexto(mundo: Mundo, fichero: string): string {
  mundo.instrumentacion.csv = aceptado(mundo.listo().exportarCsv({ fichero }));
  return mundo.instrumentacion.csv;
}

/** Las líneas de un CSV exportado, sin las vacías. */
export function lineasDe(csv: string): readonly string[] {
  return csv.split('\n').filter((linea) => linea !== '');
}

/** Falla el paso si el texto del CSV no tiene esa línea, exactamente. */
export function comprobarLaFila(csv: string, fila: string, fichero: string): void {
  const lineas = lineasDe(csv);
  assert.ok(lineas.includes(fila), `${fichero} no tiene la fila «${fila}»:\n${lineas.join('\n')}`);
}

/** El texto del último CSV que exportó la persona; falla el paso si todavía no exportó ninguno. */
export function ultimoCsvTexto(mundo: Mundo): string {
  const csv = mundo.instrumentacion.csv;
  if (csv === undefined) {
    throw new Error('El escenario no exportó ningún CSV antes de este paso: falta su «Cuando … exporta»');
  }
  return csv;
}

/** El último CSV que exportó la persona, leído. */
export function ultimoCsv(mundo: Mundo): CsvLeido {
  return leerCsv(ultimoCsvTexto(mundo));
}

/** Exporta el CSV como lo haría la persona y lo devuelve leído. */
export function exportar(mundo: Mundo, fichero: string): CsvLeido {
  return leerCsv(exportarTexto(mundo, fichero));
}

/**
 * Filas del CSV que son del dominio del escenario, en el orden de exportación. Un fichero sin columna `dominio` es de la
 * persona, no de un dominio (cambios_parametros.csv y pesos_fsrs.csv, PLAN-5.4): todas sus filas cuentan.
 */
export function filasDelDominio(mundo: Mundo, fichero: string): readonly FilaCsv[] {
  return exportar(mundo, fichero).filas.filter((fila) => !('dominio' in fila) || fila['dominio'] === mundo.dominio);
}

/** Última fila del CSV para el dominio del escenario; falla el paso si no hay ninguna. */
export function ultimaFila(mundo: Mundo, fichero: string): FilaCsv {
  const fila = filasDelDominio(mundo, fichero).at(-1);
  if (fila === undefined) {
    throw new Error(`${fichero} no tiene ninguna fila del dominio ${mundo.dominio}`);
  }
  return fila;
}
