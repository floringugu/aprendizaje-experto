import { contraste, masCercanoConContraste } from './color.ts';
import { BLOQUES } from './temas-de-fabrica.ts';
import type { BorradorDeTema, ColoresDelTema, PropuestaDeColor } from './tipos-de-tema.ts';

// La propuesta del color válido más cercano (PANT-6.3). Solo la hay para un bloque, porque es el único color que la persona elige
// cuyo texto (`tinta` y `tinta-suave`) puede quedarse sin contraste sin que haga falta cambiar otro color. Se mide en el modo claro,
// que es el que elige la persona y el de la vista previa; el editor la ofrece, y la importación nunca (PANT-7.5).

/** Los textos que van sobre un bloque y el contraste que han de dar con él. */
interface Exigencia {
  readonly textos: readonly string[];
  readonly minimo: number;
}

/** El color más cercano al elegido con el que todos los textos llegan al mínimo; nada si el elegido ya llega o ninguno llega. */
function colorPropuesto(elegido: string, { textos, minimo }: Exigencia): string | undefined {
  if (textos.every((texto) => contraste(texto, elegido) >= minimo)) {
    return undefined;
  }
  return masCercanoConContraste(elegido, textos, minimo)?.color;
}

/** Un color por cada bloque cuyo texto no llega a `minimo` de contraste, el más cercano al elegido con el que sí llega. */
export function proponerColores(
  borrador: BorradorDeTema,
  colores: ColoresDelTema,
  minimo: number,
): readonly PropuestaDeColor[] {
  const exigencia = { textos: [colores.tinta.claro, colores['tinta-suave'].claro], minimo };
  return BLOQUES.flatMap((bloque): PropuestaDeColor[] => {
    const color = colorPropuesto(borrador.bloques[bloque], exigencia);
    return color === undefined ? [] : [{ campo: `bloque-${bloque}`, color }];
  });
}
