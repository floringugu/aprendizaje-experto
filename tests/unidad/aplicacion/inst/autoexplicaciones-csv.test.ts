import { describe, expect, it } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import { exportarCsv } from '../../../../src/aplicacion/inst/csv.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';

// autoexplicaciones.csv (INST-1.5, AYUD-6): una fila por autoexplicación con fecha, dominio, objetivo y texto.
// Las comas y los saltos de línea del texto son de INST-1.6, de otro ticket: aquí no se prueban.

const CABECERA = 'fecha,dominio,objetivo,texto\n';

/** Un entorno con una persona sin ninguna autoexplicación; los puertos no se usan al exportar. */
function entornoVacio(): Entorno {
  const { ficheros } = ficherosEnMemoria();
  return { dependencias: dependenciasDePrueba(ficheros, () => ({})), persona: new EstadoPersona() };
}

/** Apunta una autoexplicación del `dominio`: su fecha (ISO), el objetivo y el texto. */
const apuntar = (entorno: Entorno, dominio: string, [fecha, objetivo, texto]: readonly string[]): void => {
  const escrita = { fecha: new Date(fecha ?? ''), objetivo: objetivo ?? '', texto: texto ?? '' };
  entorno.persona.estadoDe(dominio).autoexplicaciones.registrar(escrita);
};

const exportar = (entorno: Entorno): string => {
  const resultado = exportarCsv(entorno, { fichero: 'autoexplicaciones.csv' });
  if (!resultado.ok) throw new Error(`Se esperaba el CSV y se rechazó: ${resultado.motivo}`);
  return resultado.valor;
};

describe('exportarCsv de autoexplicaciones.csv', () => {
  it('@INST-1.5 sin ninguna autoexplicación solo lleva la cabecera', () => {
    expect(exportar(entornoVacio())).toBe(CABECERA);
  });

  it('@INST-1.5 un dominio abierto sin autoexplicaciones tampoco añade filas', () => {
    const entorno = entornoVacio();
    entorno.persona.estadoDe('ficticio');
    expect(exportar(entorno)).toBe(CABECERA);
  });

  it('@INST-1.5 una fila por autoexplicación, con la fecha ISO sin la Z, el dominio, el objetivo y el texto', () => {
    const entorno = entornoVacio();
    apuntar(entorno, 'ficticio', ['2026-03-02T10:00:00Z', 'O1', 'Porque hace falta A.']);
    expect(exportar(entorno)).toBe(`${CABECERA}2026-03-02T10:00:00.000,ficticio,O1,Porque hace falta A.\n`);
  });

  it('@INST-1.5 el texto va tal cual, con los espacios de los extremos', () => {
    const entorno = entornoVacio();
    apuntar(entorno, 'ficticio', ['2026-03-02T10:00:00Z', 'O1', '  No sé.  ']);
    expect(exportar(entorno)).toBe(`${CABECERA}2026-03-02T10:00:00.000,ficticio,O1,  No sé.  \n`);
  });

  it('@INST-1.5 las filas de varios dominios van juntas y en orden cronológico, no por dominio', () => {
    const entorno = entornoVacio();
    apuntar(entorno, 'ficticio', ['2026-03-02T10:30:00Z', 'O1', 'Tercera.']);
    apuntar(entorno, 'otro', ['2026-03-02T10:00:00Z', 'P1', 'Primera.']);
    apuntar(entorno, 'ficticio', ['2026-03-02T09:00:00Z', 'O2', 'Antes de todas.']);
    apuntar(entorno, 'otro', ['2026-03-02T10:15:00Z', 'P2', 'Segunda.']);
    expect(exportar(entorno)).toBe(
      [
        CABECERA.trim(),
        '2026-03-02T09:00:00.000,ficticio,O2,Antes de todas.',
        '2026-03-02T10:00:00.000,otro,P1,Primera.',
        '2026-03-02T10:15:00.000,otro,P2,Segunda.',
        '2026-03-02T10:30:00.000,ficticio,O1,Tercera.',
        '',
      ].join('\n'),
    );
  });

  it('@INST-1.5 las de la misma fecha conservan el orden en que se escribieron', () => {
    const entorno = entornoVacio();
    apuntar(entorno, 'ficticio', ['2026-03-02T10:00:00Z', 'O2', 'Escrita primero.']);
    apuntar(entorno, 'ficticio', ['2026-03-02T10:00:00Z', 'O1', 'Escrita después.']);
    expect(exportar(entorno).split('\n').slice(1, 3)).toStrictEqual([
      '2026-03-02T10:00:00.000,ficticio,O2,Escrita primero.',
      '2026-03-02T10:00:00.000,ficticio,O1,Escrita después.',
    ]);
  });

  it('@INST-1.5 la fecha lleva los milisegundos tal cual', () => {
    const entorno = entornoVacio();
    apuntar(entorno, 'ficticio', ['2026-03-02T10:00:04.200Z', 'O1', 'Con milisegundos.']);
    expect(exportar(entorno)).toBe(`${CABECERA}2026-03-02T10:00:04.200,ficticio,O1,Con milisegundos.\n`);
  });
});
