import type { DocumentoParaLeer, TarjetasParaAnki } from '../../../src/aplicacion/mate/descarga.ts';
import type { Resultado } from '../../../src/aplicacion/comun/resultado.ts';

// Lo que la persona descarga de un dominio (MATE-9): su forma y su estado en el escenario.
// Las comprobaciones que comparten los pasos están en `descarga-en-curso.ts`, que importa el mundo. Los pasos hablan con la aplicación, que da modelos y no el HTML ni
// el fichero: lo que se ve en la página y el texto con tabuladores lo prueba `mate-descarga` en `render/`.

export type FormaDeDescarga = 'leer' | 'anki';

/** Lo que dio la aplicación al descargar, con la forma que pidió la persona. */
export type Descarga =
  | { readonly forma: 'leer'; readonly resultado: Resultado<DocumentoParaLeer> }
  | { readonly forma: 'anki'; readonly resultado: Resultado<TarjetasParaAnki> };

/** «para leer» → leer; «para Anki» → anki. */
export function formaDeDescarga(frase: string): FormaDeDescarga {
  return frase === 'para leer' ? 'leer' : 'anki';
}
