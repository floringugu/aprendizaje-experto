// La aplicación de los tests de los temas (PANT-4 a PANT-8): ficheros en memoria y los parámetros de los temas con los valores
// de `config/parametros/`, salvo los que se piden. No es un fichero de tests: vitest solo recoge los *.test.ts.
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import type { BorradorDeTema } from '../../../../src/aplicacion/pant/temas.ts';
import { borradorDeFabrica } from '../../../../src/dominio/pant/temas-de-fabrica.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';

/** Los parámetros de los temas tal como están en `config/parametros/`. */
const PARAMETROS_DE_LOS_TEMAS = {
  contraste_minimo_texto: 4.5,
  contraste_minimo_foco_y_bordes: 3,
  distancia_minima_daltonismo: 8,
  tamano_maximo_fichero_tema_bytes: 4096,
  maximo_temas_personales: 12,
};

/** La aplicación con los ficheros en memoria; `cambios` sustituye algún parámetro (un tope pequeño, por ejemplo). */
export function escenaDeTemas(cambios: Readonly<Record<string, number>> = {}) {
  const { ficheros, contenidos } = ficherosEnMemoria();
  const valores = { ...PARAMETROS_DE_LOS_TEMAS, ...cambios };
  const parametros: ParametrosJson = Object.fromEntries(
    Object.entries(valores).map(([nombre, valor]) => [nombre, { valor }]),
  );
  const app = crearAplicacion(dependenciasDePrueba(ficheros, () => parametros));
  return { app, ficheros, contenidos };
}

/** Lo que hay en `preferencias.json`, ya leído; `undefined` si no existe. */
export function preferenciasGuardadas(contenidos: Map<string, Uint8Array>): unknown {
  const bytes = contenidos.get('preferencias.json');
  return bytes === undefined ? undefined : JSON.parse(new TextDecoder().decode(bytes));
}

/** El borrador de un tema de fábrica con otro acento, que se lee bien (PANT-5.5). */
export function borradorValido(acento = '#1d6a4f'): BorradorDeTema {
  return { ...borradorDeFabrica('Mar'), acento };
}

/** Un borrador cuyo bloque «melocoton» es negro: el texto no llega al contraste mínimo y el tema no se lee (PANT-6.5). */
export function borradorQueNoSeLee(): BorradorDeTema {
  const base = borradorDeFabrica('Base');
  return { ...base, bloques: { ...base.bloques, melocoton: '#000000' } };
}
