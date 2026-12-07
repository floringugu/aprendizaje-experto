// Ayudantes de los tests de la exportación en CSV (`*-csv.test.ts`): un entorno con los parámetros que se le den y el
// texto de un fichero exportado. No es un fichero de tests: vitest solo recoge los *.test.ts, así que aquí no se
// ejecuta nada.
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { exportarCsv } from '../../../../src/aplicacion/inst/csv.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';

/** Un entorno con una persona sin dominios y `parametros` como configuración; los demás puertos no se usan al exportar. */
export function entornoDePrueba(parametros: ParametrosJson = {}): Entorno {
  const { ficheros } = ficherosEnMemoria();
  return { dependencias: dependenciasDePrueba(ficheros, () => parametros), persona: new EstadoPersona() };
}

/** El texto de `fichero` exportado; si se rechaza, el test falla con el motivo. */
export function exportar(entorno: Entorno, fichero: string): string {
  const resultado = exportarCsv(entorno, { fichero });
  if (!resultado.ok) throw new Error(`Se esperaba el CSV y se rechazó: ${resultado.motivo}`);
  return resultado.valor;
}
