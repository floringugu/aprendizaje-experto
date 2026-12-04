// La receta del área de juguete, JUGU, que make juguete añade en un worktree temporal (area-de-prueba.ts)
// y que nunca llega a main. Es la forma más pequeña de un área completa y cerrada: su feature con un
// escenario, sus pasos y su `Escenario<Área>`, sus casos de uso, una parte del estado, un parámetro, su
// archivo de área, su deuda y su fichero en config/cerradas/, para que make check ejecute su escenario.
// Las inserciones son las líneas que un área nueva aún tiene que añadir en ficheros existentes. Si la
// forma de un área cambia en main, esta receta cambia con ella: make juguete falla si ya no encaja.
import type { AreaDePrueba } from './area-de-prueba.ts';

/** Las líneas de un fichero, cada una terminada en salto de línea. */
function fichero(...lineas: readonly string[]): string {
  return lineas.map((linea) => `${linea}\n`).join('');
}

const FEATURE = fichero(
  '# language: es',
  '@JUGU @extrapolacion',
  'Característica: Caja de juguetes del área de prueba del arnés',
  '  Área de prueba que make juguete añade en un worktree temporal y borra al acabar: nunca llega a main.',
  '',
  '  @JUGU-1 @extrapolacion',
  '  Regla: La caja de juguetes no pasa de su capacidad configurada',
  '',
  '    @JUGU-1.1 @extrapolacion',
  '    Escenario: Los juguetes que no caben se quedan fuera de la caja',
  '      Dado el dominio de prueba «ficticio» con los objetivos O1, O2 y O3, en ese orden',
  '      Y que se cambia el parámetro «capacidad_caja_juguetes» a 2',
  '      Cuando la persona guarda 3 juguetes en la caja',
  '      Entonces la caja de juguetes tiene 2 juguetes',
);

// Escrito ya con el formato de Prettier, que pide el paso formato de make check: JSON.stringify pondría
// la sección en varias líneas.
const PARAMETRO = fichero(
  '{',
  '  "descripcion": "Juguetes que caben en la caja del área de prueba de make juguete.",',
  '  "valor": 5,',
  '  "seccion": ["4"],',
  '  "nivel_evidencia": "extrapolación del autor",',
  '  "extrapolacion": true,',
  '  "nota": "El informe no dice nada de cajas de juguetes: es el parámetro del área de prueba, que nunca llega a main."',
  '}',
);

const PASOS = fichero(
  "import assert from 'node:assert/strict';",
  "import { Then, When } from '@cucumber/cucumber';",
  "import { aceptado, mundo } from '../soporte/mundo.ts';",
  '',
  '// Pasos de la caja de juguetes (JUGU), el área de prueba de make juguete.',
  '',
  "When('la persona guarda {int} juguetes en la caja', (juguetes: number) => {",
  '  const actual = mundo();',
  '  actual.juguete.guardados = aceptado(actual.listo().guardarJuguetes({ dominio: actual.dominio, juguetes }));',
  '});',
  '',
  "Then('la caja de juguetes tiene {int} juguetes', (juguetes: number) => {",
  '  assert.equal(mundo().juguete.guardados, juguetes);',
  '});',
);

const ESCENARIO = fichero(
  '/** Lo que recuerdan los pasos de JUGU entre el «Cuando» y el «Entonces». */',
  'export class EscenarioJuguete {',
  '  /** Los juguetes que hay en la caja después de guardar (JUGU-1.1). */',
  '  guardados: number | undefined;',
  '}',
);

const CASOS = fichero(
  "import type { PeticionDominio } from '../comun/peticiones.ts';",
  "import type { Resultado } from '../comun/resultado.ts';",
  '',
  'export interface CasosDeJuguete {',
  '  /** Guarda los juguetes en la caja del dominio, hasta su capacidad configurada, y dice cuántos tiene (JUGU-1.1). */',
  '  guardarJuguetes(peticion: PeticionDominio & { readonly juguetes: number }): Resultado<number>;',
  '}',
);

const CREAR_CASOS = fichero(
  "import { enDominio } from '../comun/estado.ts';",
  "import type { Entorno } from '../comun/estado.ts';",
  "import type { CasosDeJuguete } from './juguete.ts';",
  "import { parametroNumerico } from '../comun/parametros.ts';",
  "import { aceptar } from '../comun/resultado.ts';",
  '',
  '/** Los casos de la caja de juguetes (JUGU), el área de prueba de make juguete. */',
  'export function crearCasosDeJuguete(entorno: Entorno): CasosDeJuguete {',
  '  return {',
  '    guardarJuguetes: ({ dominio, juguetes }) =>',
  '      enDominio(entorno, dominio, ({ estado }) => {',
  "        const capacidad = parametroNumerico(entorno.dependencias.leerParametros(), 'capacidad_caja_juguetes');",
  '        return aceptar(estado.juguete.guardar(juguetes, capacidad));',
  '      }),',
  '  };',
  '}',
);

const ESTADO = fichero(
  '/** La caja de juguetes de un dominio (JUGU): nunca tiene más juguetes que su capacidad (@JUGU-1.1). */',
  'export class CajaDeJuguetes {',
  '  private juguetes = 0;',
  '',
  '  /** Añade los juguetes hasta llenar la caja y dice cuántos tiene. */',
  '  guardar(juguetes: number, capacidad: number): number {',
  '    this.juguetes = Math.min(this.juguetes + juguetes, capacidad);',
  '    return this.juguetes;',
  '  }',
  '}',
);

const TEST_UNITARIO = fichero(
  "import { describe, expect, it } from 'vitest';",
  "import { CajaDeJuguetes } from '../../../../src/aplicacion/jugu/estado-juguete.ts';",
  '',
  "describe('CajaDeJuguetes', () => {",
  "  it('@JUGU-1.1 los juguetes que no caben se quedan fuera', () => {",
  '    expect(new CajaDeJuguetes().guardar(3, 2)).toBe(2);',
  '  });',
  '',
  "  it('@JUGU-1.1 suma los juguetes de cada vez mientras caben', () => {",
  '    const caja = new CajaDeJuguetes();',
  '    caja.guardar(1, 5);',
  '    expect(caja.guardar(2, 5)).toBe(3);',
  '  });',
  '});',
);

const ARCHIVO_DEL_AREA = fichero(
  '# JUGU: caja de juguetes',
  '',
  'Área de prueba de `make juguete`: se añade en un worktree temporal y no llega a main.',
  '',
  '## Mecanismo',
  '',
  'Dominio puro: sin paso de mecanismo.',
  '',
  '## Interfaces descartadas y por qué',
  '',
  '- **Elegida:** `CajaDeJuguetes.guardar(juguetes, capacidad)`, que dice cuántos tiene.',
  '- **Descartada:** una caja que lee la capacidad. Motivo: el estado no lee parámetros.',
  '',
  '## Deuda pagada',
  '',
  'Ninguna.',
);

// Los ficheros existentes con más de una inserción.
const APLICACION = 'src/aplicacion/comun/aplicacion.ts';
const MUNDO = 'tests/aceptacion/soporte/mundo.ts';
const DEUDA = 'docs/deuda-diseno.md';

export const AREA_DE_JUGUETE: AreaDePrueba = {
  ficheros: {
    'features/juguete.feature': FEATURE,
    'config/parametros/capacidad_caja_juguetes.json': PARAMETRO,
    'config/cerradas/JUGU': '',
    'tests/aceptacion/pasos/juguete.ts': PASOS,
    'tests/aceptacion/soporte/escenario-juguete.ts': ESCENARIO,
    'src/aplicacion/jugu/juguete.ts': CASOS,
    'src/aplicacion/jugu/casos-de-juguete.ts': CREAR_CASOS,
    'src/aplicacion/jugu/estado-juguete.ts': ESTADO,
    'tests/unidad/aplicacion/jugu/estado-juguete.test.ts': TEST_UNITARIO,
    'docs/areas/JUGU.md': ARCHIVO_DEL_AREA,
  },
  inserciones: [
    {
      fichero: 'src/aplicacion/comun/estado-partes.ts',
      linea: "export { CajaDeJuguetes as juguete } from '../jugu/estado-juguete.ts';",
      enLaLista: /^export \{/,
    },
    {
      fichero: APLICACION,
      linea: "import { crearCasosDeJuguete } from '../jugu/casos-de-juguete.ts';",
      enLaLista: /^import /,
    },
    { fichero: APLICACION, linea: "import type { CasosDeJuguete } from '../jugu/juguete.ts';", enLaLista: /^import / },
    { fichero: APLICACION, linea: '  CasosDeJuguete,', enLaLista: /^ {2}CasosDe\w+,$/ },
    { fichero: APLICACION, linea: '    ...crearCasosDeJuguete(entorno),', enLaLista: /^ {4}\.\.\.crear/ },
    { fichero: MUNDO, linea: "import { EscenarioJuguete } from './escenario-juguete.ts';", enLaLista: /^import / },
    {
      fichero: MUNDO,
      linea: '  readonly juguete = new EscenarioJuguete();',
      enLaLista: /^ {2}readonly \w+ = new Escenario/,
    },
    {
      fichero: DEUDA,
      linea:
        '| D-JUGU-1 | JUGU | Ejemplo | `src/aplicacion/jugu/estado-juguete.ts:1` | Partida de prueba de `make juguete`. | Ninguna: el área no llega a main. | pequeña |',
      trasLaUltima: /^\| D/,
    },
    { fichero: DEUDA, linea: '- JUGU: ninguna; es el área de prueba de `make juguete`.', trasLaUltima: /^- [A-Z]+: / },
  ],
};
