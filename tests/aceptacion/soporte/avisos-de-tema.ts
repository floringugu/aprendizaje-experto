import assert from 'node:assert/strict';
import type { AvisoDeTema, ColoresDelTema } from '../../../src/aplicacion/pant/temas.ts';
import { umbrales } from './acciones-de-temas.ts';
import { contrasteDelPar, distanciaDelPar } from './comprobacion-de-tema.ts';
import { presente } from './comprobar.ts';

// Los avisos del editor (PANT-6) y de la importación (PANT-7.5): cada uno ha de existir y ser verdad, medido con las cuentas de
// `color.ts` sobre los colores del tema y no con los números que trae el aviso.

/** Lo que mira un paso: los avisos que dio la aplicación y los colores del tema al que se refieren. */
export interface AvisosDeUnTema {
  readonly avisos: readonly AvisoDeTema[];
  readonly colores: ColoresDelTema;
}

/** El texto sobre el bloque no llega al contraste mínimo del texto. */
export function esperarAvisoDeTexto({ avisos, colores }: AvisosDeUnTema, bloque: string): void {
  const aviso = presente(
    avisos.find((candidato) => candidato.tipo === 'contraste_de_texto' && candidato.fondo === `bloque-${bloque}`),
    `un aviso del texto sobre el bloque «${bloque}»`,
  );
  assert.equal(aviso.tipo, 'contraste_de_texto');
  const medido = contrasteDelPar(colores, { uno: aviso.texto, otro: aviso.fondo, modo: aviso.modo });
  assert.ok(
    medido < umbrales().texto,
    `El aviso dice que el texto no llega, pero el contraste medido es ${String(medido)}`,
  );
}

/** El borde de la pista del deslizador no llega al mínimo del foco y de los bordes. */
export function esperarAvisoDeLaPista({ avisos, colores }: AvisosDeUnTema): void {
  const aviso = presente(
    avisos.find((candidato) => candidato.tipo === 'contraste_de_control' && candidato.elemento === 'pista-borde'),
    'un aviso del borde de la pista del deslizador',
  );
  assert.equal(aviso.tipo, 'contraste_de_control');
  const medido = contrasteDelPar(colores, { uno: aviso.elemento, otro: aviso.fondo, modo: aviso.modo });
  assert.ok(
    medido < umbrales().control,
    `El aviso dice que el borde no llega, pero el contraste medido es ${String(medido)}`,
  );
}

/** La opción elegida y una sin elegir (la superficie) quedan a menos de la distancia mínima con alguna visión. */
export function esperarAvisoDeConfusion({ avisos, colores }: AvisosDeUnTema): void {
  const aviso = presente(
    avisos.find(
      (candidato) =>
        candidato.tipo === 'colores_confundibles' &&
        [candidato.uno, candidato.otro].sort().join() === ['elegida', 'superficie'].join(),
    ),
    'un aviso de que la opción elegida y una sin elegir se confunden',
  );
  assert.equal(aviso.tipo, 'colores_confundibles');
  const medido = distanciaDelPar(colores, { uno: aviso.uno, otro: aviso.otro, modo: aviso.modo }, aviso.vision);
  assert.ok(
    medido < umbrales().distancia,
    `El aviso dice que se confunden, pero la distancia medida es ${String(medido)}`,
  );
}

const AVISO_DEL_TEXTO = /^que el texto sobre el bloque «([^»]*)» no llega al contraste mínimo$/u;
const AVISO_DE_LA_PISTA = 'que el borde de la pista del deslizador no llega al mínimo del foco y de los bordes';
const AVISO_DE_LA_CONFUSION = 'que la opción elegida y una opción sin elegir se confunden';

/** Mira el aviso que dice una frase del feature («que el texto sobre el bloque «cielo» no llega…»); si no la conoce, falla. */
export function esperarAvisoDe(revisado: AvisosDeUnTema, frase: string): void {
  const bloque = AVISO_DEL_TEXTO.exec(frase)?.[1];
  if (bloque !== undefined) {
    esperarAvisoDeTexto(revisado, bloque);
  } else if (frase === AVISO_DE_LA_PISTA) {
    esperarAvisoDeLaPista(revisado);
  } else if (frase === AVISO_DE_LA_CONFUSION) {
    esperarAvisoDeConfusion(revisado);
  } else {
    throw new Error(`Ningún paso sabe comprobar el aviso «${frase}»`);
  }
}
