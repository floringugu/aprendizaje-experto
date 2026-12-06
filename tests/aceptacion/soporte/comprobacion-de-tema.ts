import type { ColoresDelTema, ModoDeColor, NombreDeColor, VisionDeColor } from '../../../src/aplicacion/pant/temas.ts';
import { contraste, distancia } from './color.ts';
import { BLOQUES, MODOS } from './temas-de-fabrica.ts';

// Cuándo un tema se lee bien (PANT-6), con las cuentas de `color.ts` y los pares de `maquetas.test.ts`: cada texto sobre sus
// fondos a `contraste_minimo_texto`, el foco y los bordes de los controles a `contraste_minimo_foco_y_bordes`, y los colores que
// no pueden parecerse a `distancia_minima_daltonismo`, con visión normal, deuteranopia y protanopia, en claro y en oscuro.

/** Los tres números de `config/parametros/` con los que se mide un tema. */
export interface Umbrales {
  readonly texto: number;
  readonly control: number;
  readonly distancia: number;
}

type Pares = readonly (readonly [NombreDeColor, readonly NombreDeColor[]])[];

const FONDOS_DE_TEXTO: readonly NombreDeColor[] = [
  'papel',
  'superficie',
  ...BLOQUES.map((bloque) => `bloque-${bloque}` as const),
];

/** Cada texto con los fondos sobre los que va. */
const TEXTOS: Pares = [
  ['tinta', [...FONDOS_DE_TEXTO, 'pista']],
  ['tinta-suave', FONDOS_DE_TEXTO],
  ['boton-texto', ['boton', 'boton-pulsado']],
  ['pestana-activa-tinta', ['pestana-activa']],
  ['elegida-tinta', ['elegida']],
  ['acierto-tinta', ['acierto']],
  ['fallo-tinta', ['fallo']],
  ['error', ['papel', 'superficie']],
];

/** Lo que no es texto pero hay que ver: el foco y el borde de los controles. */
const CONTROLES: Pares = [
  ['foco', [...FONDOS_DE_TEXTO, 'acierto', 'fallo']],
  ['linea', FONDOS_DE_TEXTO],
  ['boton', [...FONDOS_DE_TEXTO, 'acierto', 'fallo']],
  ['pista-borde', FONDOS_DE_TEXTO],
  ['elegida-tinta', ['elegida']],
];

/** Lo que no puede parecerse: el acierto y el fallo, y la opción elegida con el veredicto y con una sin elegir. */
export const QUE_SE_DISTINGUEN: readonly (readonly [NombreDeColor, NombreDeColor])[] = [
  ['acierto', 'fallo'],
  ['elegida', 'acierto'],
  ['elegida', 'fallo'],
  ['elegida', 'superficie'],
];

export const VISIONES: readonly VisionDeColor[] = ['normal', 'deuteranopia', 'protanopia'];

/** Dos colores de un tema y el modo en que se miden. */
export interface ParEnModo {
  readonly uno: NombreDeColor;
  readonly otro: NombreDeColor;
  readonly modo: ModoDeColor;
}

/** Un par de colores de un tema que no pasa, con lo que se midió. */
export interface Fallo extends ParEnModo {
  readonly tipo: 'texto' | 'control' | 'distingue';
  readonly vision?: VisionDeColor;
  readonly medido: number;
}

/** El contraste de un par en un modo, con los colores del tema. */
export function contrasteDelPar(colores: ColoresDelTema, { uno, otro, modo }: ParEnModo): number {
  return contraste(colores[uno][modo], colores[otro][modo]);
}

/** La distancia de un par en un modo, con una visión. */
export function distanciaDelPar(
  colores: ColoresDelTema,
  { uno, otro, modo }: ParEnModo,
  vision: VisionDeColor,
): number {
  return distancia(colores[uno][modo], colores[otro][modo], vision);
}

/** Qué pares se miden, contra qué mínimo y de qué tipo es el fallo. */
interface Medida {
  readonly pares: Pares;
  readonly minimo: number;
  readonly tipo: 'texto' | 'control';
}

function fallosDeContraste(colores: ColoresDelTema, { pares, minimo, tipo }: Medida): Fallo[] {
  return pares.flatMap(([uno, fondos]) =>
    fondos.flatMap((otro) =>
      MODOS.map((modo) => ({ tipo, uno, otro, modo, medido: contrasteDelPar(colores, { uno, otro, modo }) })).filter(
        ({ medido }) => medido < minimo,
      ),
    ),
  );
}

/** Los pares de `QUE_SE_DISTINGUEN` que quedan a menos de `minimo` con alguna visión, en algún modo. */
export function fallosDeDistancia(colores: ColoresDelTema, pares: typeof QUE_SE_DISTINGUEN, minimo: number): Fallo[] {
  return pares.flatMap(([uno, otro]) =>
    MODOS.flatMap((modo) =>
      VISIONES.map((vision) => ({
        tipo: 'distingue' as const,
        uno,
        otro,
        modo,
        vision,
        medido: distanciaDelPar(colores, { uno, otro, modo }, vision),
      })).filter(({ medido }) => medido < minimo),
    ),
  );
}

/** Todo lo que no pasa de un tema, en claro y en oscuro; vacío si se lee bien. */
export function fallosDelTema(colores: ColoresDelTema, umbrales: Umbrales): Fallo[] {
  return [
    ...fallosDeContraste(colores, { pares: TEXTOS, minimo: umbrales.texto, tipo: 'texto' }),
    ...fallosDeContraste(colores, { pares: CONTROLES, minimo: umbrales.control, tipo: 'control' }),
    ...fallosDeDistancia(colores, QUE_SE_DISTINGUEN, umbrales.distancia),
  ];
}
