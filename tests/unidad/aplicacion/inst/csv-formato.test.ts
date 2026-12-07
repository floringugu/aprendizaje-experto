import { describe, expect, it } from 'vitest';
import type { Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import { entornoDePrueba, exportar as exportarFichero } from './csv-de-prueba.ts';

// El formato de los valores del CSV, RFC 4180 (INST-1.6): un valor con coma, comilla doble o salto de línea va entre
// comillas dobles, con cada comilla doblada; los demás, tal cual. Se prueba con autoexplicaciones.csv, que lleva
// texto libre, pero `valorCsv` se aplica a todos los ficheros.

const CABECERA = 'fecha,dominio,objetivo,texto\n';
const FECHA = '2026-03-02T10:00:00';

/** El CSV de una autoexplicación de O1 en el dominio `dominio` con ese `texto`. */
function exportarAutoexplicacion(texto: string, dominio = 'ficticio'): string {
  const entorno: Entorno = entornoDePrueba();
  entorno.persona
    .estadoDe(dominio)
    .autoexplicaciones.registrar({ fecha: new Date(`${FECHA}Z`), objetivo: 'O1', texto });
  return exportarFichero(entorno, 'autoexplicaciones.csv');
}

/**
 * Cuenta los registros de un CSV como los cuenta RFC 4180: un salto de línea termina el registro solo fuera de comillas.
 * Es lo que haría quien abra el fichero con una hoja de cálculo.
 */
function contarRegistros(csv: string): number {
  let dentroDeComillas = false;
  let registros = 0;
  for (const caracter of csv) {
    if (caracter === '"') dentroDeComillas = !dentroDeComillas;
    if (caracter === '\n' && !dentroDeComillas) registros += 1;
  }
  return registros;
}

describe('exportarCsv: los valores como RFC 4180', () => {
  it.each([
    ['una coma', 'Primero, segundo', '"Primero, segundo"'],
    ['un salto de línea', 'Primera línea\nSegunda línea', '"Primera línea\nSegunda línea"'],
    ['un retorno de carro', 'Primera\rSegunda', '"Primera\rSegunda"'],
    ['un salto de línea de Windows', 'Primera\r\nSegunda', '"Primera\r\nSegunda"'],
    ['una comilla doble', 'Dijo "hola"', '"Dijo ""hola"""'],
    ['una comilla y una coma', 'Dijo "a", y se fue', '"Dijo ""a"", y se fue"'],
    ['solo una coma', ',', '","'],
    ['solo una comilla', '"', '""""'],
    ['solo un salto de línea', '\n', '"\n"'],
    ['solo un retorno de carro', '\r', '"\r"'],
  ])('@INST-1.6 un texto con %s sale entre comillas dobles', (_rasgo, texto, escrito) => {
    expect(exportarAutoexplicacion(texto)).toBe(`${CABECERA}${FECHA},ficticio,O1,${escrito}\n`);
  });

  it.each([
    ['un texto sin rasgos', 'Porque hace falta A.'],
    ['tildes, eñes y signos', '¿Qué es «A»? Ñandú; 100 %: sí'],
    ['un apóstrofo', "It's"],
    ['un tabulador', 'a\tb'],
    ['un texto vacío', ''],
    ['espacios en los extremos', '  No sé.  '],
  ])('@INST-1.6 %s no lleva comillas', (_rasgo, texto) => {
    expect(exportarAutoexplicacion(texto)).toBe(`${CABECERA}${FECHA},ficticio,O1,${texto}\n`);
  });

  it('@INST-1.6 un texto con un salto de línea sigue siendo una sola fila de datos', () => {
    const csv = exportarAutoexplicacion('Primera línea\nSegunda línea, con coma');
    // La cabecera y una fila de datos: dos registros, aunque el fichero tenga tres saltos de línea.
    expect(contarRegistros(csv)).toBe(2);
    expect(csv.split('\n')).toHaveLength(4);
  });

  it('@INST-1.6 un texto con una coma sigue siendo una sola fila de datos', () => {
    expect(contarRegistros(exportarAutoexplicacion('Uno, dos, tres'))).toBe(2);
  });

  it('@INST-1.6 también se aplica al dominio, que va en una columna como las demás', () => {
    expect(exportarAutoexplicacion('Texto.', 'mate, 1º')).toBe(`${CABECERA}${FECHA},"mate, 1º",O1,Texto.\n`);
  });
});
