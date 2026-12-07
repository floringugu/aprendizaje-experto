import { describe, expect, it } from 'vitest';
import type { Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import { entornoDePrueba, exportar as exportarFichero } from './csv-de-prueba.ts';

// autoexplicaciones.csv (INST-1.5, AYUD-6): una fila por autoexplicación con fecha, dominio, objetivo y texto. La
// fecha va sin la «Z» y sin «.000» si no hay milisegundos. Las comas y los saltos de línea del texto (INST-1.6) están
// en `csv-formato.test.ts`.

const CABECERA = 'fecha,dominio,objetivo,texto\n';

/** Apunta una autoexplicación del `dominio`: su fecha (ISO), el objetivo y el texto. */
const apuntar = (entorno: Entorno, dominio: string, [fecha, objetivo, texto]: readonly string[]): void => {
  const escrita = { fecha: new Date(fecha ?? ''), objetivo: objetivo ?? '', texto: texto ?? '' };
  entorno.persona.estadoDe(dominio).autoexplicaciones.registrar(escrita);
};

const exportar = (entorno: Entorno): string => exportarFichero(entorno, 'autoexplicaciones.csv');

describe('exportarCsv de autoexplicaciones.csv', () => {
  it('@INST-1.5 sin ninguna autoexplicación solo lleva la cabecera', () => {
    expect(exportar(entornoDePrueba())).toBe(CABECERA);
  });

  it('@INST-1.5 un dominio abierto sin autoexplicaciones tampoco añade filas', () => {
    const entorno = entornoDePrueba();
    entorno.persona.estadoDe('ficticio');
    expect(exportar(entorno)).toBe(CABECERA);
  });

  it('@INST-1.5 una fila por autoexplicación, con la fecha ISO sin la Z, el dominio, el objetivo y el texto', () => {
    const entorno = entornoDePrueba();
    apuntar(entorno, 'ficticio', ['2026-03-02T10:00:00Z', 'O1', 'Porque hace falta A.']);
    expect(exportar(entorno)).toBe(`${CABECERA}2026-03-02T10:00:00,ficticio,O1,Porque hace falta A.\n`);
  });

  it('@INST-1.5 el texto va tal cual, con los espacios de los extremos', () => {
    const entorno = entornoDePrueba();
    apuntar(entorno, 'ficticio', ['2026-03-02T10:00:00Z', 'O1', '  No sé.  ']);
    expect(exportar(entorno)).toBe(`${CABECERA}2026-03-02T10:00:00,ficticio,O1,  No sé.  \n`);
  });

  it('@INST-1.5 las filas de varios dominios van juntas y en orden cronológico, no por dominio', () => {
    const entorno = entornoDePrueba();
    apuntar(entorno, 'ficticio', ['2026-03-02T10:30:00Z', 'O1', 'Tercera.']);
    apuntar(entorno, 'otro', ['2026-03-02T10:00:00Z', 'P1', 'Primera.']);
    apuntar(entorno, 'ficticio', ['2026-03-02T09:00:00Z', 'O2', 'Antes de todas.']);
    apuntar(entorno, 'otro', ['2026-03-02T10:15:00Z', 'P2', 'Segunda.']);
    expect(exportar(entorno)).toBe(
      [
        CABECERA.trim(),
        '2026-03-02T09:00:00,ficticio,O2,Antes de todas.',
        '2026-03-02T10:00:00,otro,P1,Primera.',
        '2026-03-02T10:15:00,otro,P2,Segunda.',
        '2026-03-02T10:30:00,ficticio,O1,Tercera.',
        '',
      ].join('\n'),
    );
  });

  it('@INST-1.5 las de la misma fecha conservan el orden en que se escribieron', () => {
    const entorno = entornoDePrueba();
    apuntar(entorno, 'ficticio', ['2026-03-02T10:00:00Z', 'O2', 'Escrita primero.']);
    apuntar(entorno, 'ficticio', ['2026-03-02T10:00:00Z', 'O1', 'Escrita después.']);
    expect(exportar(entorno).split('\n').slice(1, 3)).toStrictEqual([
      '2026-03-02T10:00:00,ficticio,O2,Escrita primero.',
      '2026-03-02T10:00:00,ficticio,O1,Escrita después.',
    ]);
  });

  // Se quita «.000» solo si son los milisegundos enteros: «.100», «.010» y «.001» se conservan (INST-1.2).
  it.each([
    ['2026-03-02T10:00:04.200Z', '2026-03-02T10:00:04.200'],
    ['2026-03-02T10:00:04.100Z', '2026-03-02T10:00:04.100'],
    ['2026-03-02T10:00:04.010Z', '2026-03-02T10:00:04.010'],
    ['2026-03-02T10:00:04.001Z', '2026-03-02T10:00:04.001'],
    ['2026-03-02T10:00:04.000Z', '2026-03-02T10:00:04'],
    ['2026-03-02T00:00:00.000Z', '2026-03-02T00:00:00'],
  ])('@INST-1.5 la fecha %s sale como %s', (fecha, esperada) => {
    const entorno = entornoDePrueba();
    apuntar(entorno, 'ficticio', [fecha, 'O1', 'Texto.']);
    expect(exportar(entorno)).toBe(`${CABECERA}${esperada},ficticio,O1,Texto.\n`);
  });
});
