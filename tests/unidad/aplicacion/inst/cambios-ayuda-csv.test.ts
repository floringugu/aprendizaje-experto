import { describe, expect, it } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import { exportarCsv } from '../../../../src/aplicacion/inst/csv.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';

// cambios_ayuda.csv (INST-1.5, AYUD-2.1, AYUD-2.5): una fila por cambio de pasos retirados que hizo el bucle semanal,
// con fecha, dominio, objetivo, pasos retirados antes y después, y el acierto de la semana.

const CABECERA = 'fecha,dominio,objetivo,pasos_retirados_antes,pasos_retirados_despues,acierto_semana\n';

/** Un entorno con una persona sin ningún cambio de ayuda; los puertos no se usan al exportar. */
function entornoVacio(): Entorno {
  const { ficheros } = ficherosEnMemoria();
  return { dependencias: dependenciasDePrueba(ficheros, () => ({})), persona: new EstadoPersona() };
}

/** Apunta un cambio del `dominio`: su fecha (ISO), el objetivo, los pasos antes y después, y el acierto. */
function apuntar(
  entorno: Entorno,
  dominio: string,
  [fecha, objetivo, antes, despues, acierto]: readonly [string, string, number, number, number],
): void {
  entorno.persona.estadoDe(dominio).ayuda.registrarCambios([
    {
      fecha: new Date(fecha),
      objetivo,
      pasosRetiradosAntes: antes,
      pasosRetiradosDespues: despues,
      aciertoSemana: acierto,
    },
  ]);
}

const exportar = (entorno: Entorno): string => {
  const resultado = exportarCsv(entorno, { fichero: 'cambios_ayuda.csv' });
  if (!resultado.ok) throw new Error(`Se esperaba el CSV y se rechazó: ${resultado.motivo}`);
  return resultado.valor;
};

describe('exportarCsv de cambios_ayuda.csv', () => {
  it('@INST-1.5 sin ningún cambio solo lleva la cabecera', () => {
    expect(exportar(entornoVacio())).toBe(CABECERA);
  });

  it('@INST-1.5 un dominio abierto sin cambios tampoco añade filas', () => {
    const entorno = entornoVacio();
    entorno.persona.estadoDe('ficticio');
    expect(exportar(entorno)).toBe(CABECERA);
  });

  it('@AYUD-2.1 una fila por cambio, con la fecha ISO sin la Z, el dominio, el objetivo, los pasos y el acierto', () => {
    const entorno = entornoVacio();
    apuntar(entorno, 'ficticio', ['2026-03-02T10:00:00Z', 'O1', 0, 2, 0.85]);
    expect(exportar(entorno)).toBe(`${CABECERA}2026-03-02T10:00:00.000,ficticio,O1,0,2,0.85\n`);
  });

  it('@AYUD-2.2 un cambio que devuelve pasos y un acierto de 0 o de 1 salen como números', () => {
    const entorno = entornoVacio();
    apuntar(entorno, 'ficticio', ['2026-03-02T10:00:00Z', 'O1', 3, 1, 0]);
    apuntar(entorno, 'ficticio', ['2026-03-02T10:00:01Z', 'O2', 1, 3, 1]);
    expect(exportar(entorno).split('\n').slice(1, 3)).toStrictEqual([
      '2026-03-02T10:00:00.000,ficticio,O1,3,1,0',
      '2026-03-02T10:00:01.000,ficticio,O2,1,3,1',
    ]);
  });

  it('@INST-1.5 las filas de varios dominios van juntas y en orden cronológico, no por dominio', () => {
    const entorno = entornoVacio();
    apuntar(entorno, 'ficticio', ['2026-03-09T10:00:00Z', 'O1', 2, 3, 0.9]);
    apuntar(entorno, 'otro', ['2026-03-02T10:00:00Z', 'P1', 0, 1, 1]);
    apuntar(entorno, 'ficticio', ['2026-03-01T10:00:00Z', 'O2', 0, 2, 0.85]);
    expect(exportar(entorno)).toBe(
      [
        CABECERA.trim(),
        '2026-03-01T10:00:00.000,ficticio,O2,0,2,0.85',
        '2026-03-02T10:00:00.000,otro,P1,0,1,1',
        '2026-03-09T10:00:00.000,ficticio,O1,2,3,0.9',
        '',
      ].join('\n'),
    );
  });

  it('@INST-1.5 los de la misma fecha conservan el orden en que se registraron', () => {
    const entorno = entornoVacio();
    apuntar(entorno, 'ficticio', ['2026-03-02T10:00:00Z', 'O2', 0, 1, 0.9]);
    apuntar(entorno, 'ficticio', ['2026-03-02T10:00:00Z', 'O1', 0, 2, 0.95]);
    expect(exportar(entorno).split('\n').slice(1, 3)).toStrictEqual([
      '2026-03-02T10:00:00.000,ficticio,O2,0,1,0.9',
      '2026-03-02T10:00:00.000,ficticio,O1,0,2,0.95',
    ]);
  });
});
