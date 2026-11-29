import { readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  bastanParaElPaso4,
  claveDeOrden,
  edicionesDelDiff,
  insertar,
  resumenPorFichero,
} from '../../scripts/arnes/comun/ediciones.ts';
import type { Edicion } from '../../scripts/arnes/comun/ediciones.ts';
import { gitBien } from './origen.ts';
import { escribirFicheros, repositorioConCommit } from './temporal.ts';

const LISTA = "export { a } from './a.ts';\nexport { c } from './c.ts';\nexport { e } from './e.ts';\n";

describe('claveDeOrden', () => {
  it('ordena un import o un export por su ruta, y cualquier otra línea por su texto sin sangría', () => {
    expect(claveDeOrden("import type { B } from './b.ts';")).toBe('./b.ts');
    expect(claveDeOrden('    ...crearCasosDeHoras(entorno),')).toBe('...crearCasosDeHoras(entorno),');
  });
});

describe('insertar', () => {
  it('enLaLista pone la línea en su sitio por orden, también al principio o al final de la lista', () => {
    const conB = insertar(LISTA, { fichero: 'l.ts', linea: "export { b } from './b.ts';", enLaLista: /^export / });
    expect(conB.split('\n')[1]).toBe("export { b } from './b.ts';");
    const primera = insertar(LISTA, { fichero: 'l.ts', linea: "export { _ } from './_a.ts';", enLaLista: /^export / });
    expect(primera.split('\n')[0]).toBe("export { _ } from './_a.ts';");
    const ultima = insertar(LISTA, { fichero: 'l.ts', linea: "export { z } from './z.ts';", enLaLista: /^export / });
    expect(ultima.split('\n')).toEqual([...LISTA.split('\n').slice(0, -1), "export { z } from './z.ts';", '']);
  });

  it('enLaLista va tras la última línea menor de la lista aunque otra fuera de orden quede detrás', () => {
    const lista = '  ...crearB(),\n  ...crearZ(),\n  ...crearC(),\n  ...crearE(),\nfin\n';
    const nueva = insertar(lista, { fichero: 'l.ts', linea: '  ...crearD(),', enLaLista: /^ {2}\.\.\./ });
    expect(nueva.split('\n').slice(0, 5)).toEqual([
      '  ...crearB(),',
      '  ...crearZ(),',
      '  ...crearC(),',
      '  ...crearD(),',
      '  ...crearE(),',
    ]);
  });

  it('enLaLista solo mira el primer bloque de líneas seguidas que casan con el patrón', () => {
    const contenido = 'import a;\nimport c;\n\nimport b0;\n';
    expect(insertar(contenido, { fichero: 'l.ts', linea: 'import b;', enLaLista: /^import / })).toBe(
      'import a;\nimport b;\nimport c;\n\nimport b0;\n',
    );
  });

  it('trasLaUltima pone la línea después de la última que casa, como una fila al final de una tabla', () => {
    const tabla = '| Id |\n| D1 |\n| D2 |\n\n## Otra\n';
    expect(insertar(tabla, { fichero: 'd.md', linea: '| D3 |', trasLaUltima: /^\| D/ })).toBe(
      '| Id |\n| D1 |\n| D2 |\n| D3 |\n\n## Otra\n',
    );
  });

  it('lanza, con el fichero y el patrón, si ninguna línea casa', () => {
    expect(() => insertar(LISTA, { fichero: 'l.ts', linea: 'x', enLaLista: /^import / })).toThrow(/l\.ts.*\^import/);
    expect(() => insertar(LISTA, { fichero: 'd.md', linea: 'x', trasLaUltima: /^\| D/ })).toThrow(/d\.md/);
  });
});

describe('edicionesDelDiff', () => {
  const repositorios: string[] = [];
  afterEach(() => {
    for (const raiz of repositorios.splice(0)) rmSync(raiz, { recursive: true, force: true });
  });

  /** Las ediciones de cambiar los ficheros de un commit inicial, con la salida de git diff -U0 de verdad. */
  function edicionesDeCambiar(
    antes: Readonly<Record<string, string>>,
    despues: Readonly<Record<string, string>>,
  ): Edicion[] {
    const raiz = repositorioConCommit(antes);
    repositorios.push(raiz);
    escribirFicheros(raiz, despues);
    const diff = gitBien(raiz, ['-c', 'core.quotePath=false', 'diff', '-U0', '--no-color', '--diff-filter=M', 'HEAD']);
    return edicionesDelDiff(diff, (fichero) => readFileSync(path.join(raiz, fichero), 'utf8').split('\n'));
  }

  it('una línea nueva en su sitio de una lista ordenada es de tipo 1; dos seguidas, dos de tipo 1', () => {
    const despues =
      "export { a } from './a.ts';\nexport { b } from './b.ts';\nexport { b2 } from './b2.ts';\nexport { c } from './c.ts';\nexport { e } from './e.ts';\n";
    expect(edicionesDeCambiar({ 'l.ts': LISTA }, { 'l.ts': despues })).toEqual([
      { fichero: 'l.ts', linea: 2, tipo: 1 },
      { fichero: 'l.ts', linea: 3, tipo: 1 },
    ]);
  });

  it('una línea fuera de orden, una cambiada o una nueva sin vecinas de su forma es de tipo 2', () => {
    const fueraDeOrden =
      "export { a } from './a.ts';\nexport { z } from './z.ts';\nexport { c } from './c.ts';\nexport { e } from './e.ts';\n";
    const cambiada = "export { a } from './a.ts';\nexport { c } from './c2.ts';\nexport { e } from './e.ts';\n";
    const suelta = `${LISTA}\nconst x = 1;\n`;
    expect(
      edicionesDeCambiar(
        { 'a.ts': LISTA, 'b.ts': LISTA, 'c.ts': LISTA },
        { 'a.ts': fueraDeOrden, 'b.ts': cambiada, 'c.ts': suelta },
      ),
    ).toEqual([
      { fichero: 'a.ts', linea: 2, tipo: 2 },
      { fichero: 'b.ts', linea: 2, tipo: 2 },
      { fichero: 'c.ts', linea: 4, tipo: 2 },
    ]);
  });

  it('una línea con otra sangría o sin «from» que sus vecinas no es de su lista: tipo 2', () => {
    const conSangria =
      "export { a } from './a.ts';\n  export { b } from './b.ts';\nexport { c } from './c.ts';\nexport { e } from './e.ts';\n";
    const sinFrom =
      "export { a } from './a.ts';\nexport const b = 1;\nexport { c } from './c.ts';\nexport { e } from './e.ts';\n";
    expect(edicionesDeCambiar({ 'a.ts': LISTA, 'b.ts': LISTA }, { 'a.ts': conSangria, 'b.ts': sinFrom })).toEqual([
      { fichero: 'a.ts', linea: 2, tipo: 2 },
      { fichero: 'b.ts', linea: 2, tipo: 2 },
    ]);
  });

  it('cualquier edición de un .md es de tipo 3, una por tramo', () => {
    const tabla = '| Id |\n| D1 |\n\n## Por área\n\n- MATE: D1.\n';
    const conFilas = '| Id |\n| D1 |\n| D2 |\n\n## Por área\n\n- MATE: D1.\n- JUGU: ninguna.\n';
    expect(edicionesDeCambiar({ 'docs/d.md': tabla }, { 'docs/d.md': conFilas })).toEqual([
      { fichero: 'docs/d.md', linea: 3, tipo: 3 },
      { fichero: 'docs/d.md', linea: 8, tipo: 3 },
    ]);
  });

  it('sin cambios no hay ediciones', () => {
    expect(edicionesDeCambiar({ 'l.ts': LISTA }, {})).toEqual([]);
  });
});

describe('bastanParaElPaso4', () => {
  const seUneLaDeuda = (fichero: string): boolean => fichero === 'deuda.md';

  it('sí, sin ediciones, con las de tipo 1 aunque haya varias en un fichero, y con las de tipo 3 en un fichero que git une', () => {
    expect(bastanParaElPaso4([], seUneLaDeuda)).toBe(true);
    const ediciones: Edicion[] = [
      { fichero: 'a.ts', linea: 3, tipo: 1 },
      { fichero: 'a.ts', linea: 9, tipo: 1 },
      { fichero: 'deuda.md', linea: 40, tipo: 3 },
      { fichero: 'deuda.md', linea: 52, tipo: 3 },
    ];
    expect(bastanParaElPaso4(ediciones, seUneLaDeuda)).toBe(true);
  });

  it('no, con una de tipo 2, aunque git una el fichero, o con una de tipo 3 en un fichero que git no une', () => {
    expect(bastanParaElPaso4([{ fichero: 'a.ts', linea: 3, tipo: 2 }], seUneLaDeuda)).toBe(false);
    expect(bastanParaElPaso4([{ fichero: 'deuda.md', linea: 3, tipo: 2 }], seUneLaDeuda)).toBe(false);
    expect(bastanParaElPaso4([{ fichero: 'plan.md', linea: 3, tipo: 3 }], seUneLaDeuda)).toBe(false);
  });
});

describe('resumenPorFichero', () => {
  it('una línea por fichero, en orden, con cuántas ediciones hay de cada tipo y en qué líneas', () => {
    const ediciones: Edicion[] = [
      { fichero: 'b.ts', linea: 20, tipo: 2 },
      { fichero: 'b.ts', linea: 3, tipo: 1 },
      { fichero: 'a.md', linea: 1, tipo: 3 },
      { fichero: 'b.ts', linea: 9, tipo: 1 },
      { fichero: 'b.ts', linea: 12, tipo: 1 },
    ];
    expect(resumenPorFichero(ediciones)).toEqual([
      'a.md: 1 de tipo 3 (línea 1)',
      'b.ts: 3 de tipo 1 (líneas 3, 9 y 12); 1 de tipo 2 (línea 20)',
    ]);
  });
});
