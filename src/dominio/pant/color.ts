import type { VisionDeColor } from './tipos-de-tema.ts';

// El color de los temas (PANT-5 a PANT-8): la razón de luminancias de WCAG 2.2, las matrices de Machado, Oliveira y Fernandes (2009)
// para la visión con daltonismo y la distancia en OKLab (Ottosson), que es la de la comprobación de `tokens.css` y la que mide el
// color válido más cercano. Los colores entran y salen como `#rrggbb` en minúsculas.

const CANALES = 256;
const NIVELES = 255;

/** Un color en OKLab: la claridad `l` (de 0 a 1) y los dos ejes de matiz `a` y `b`. */
export interface Oklab {
  readonly l: number;
  readonly a: number;
  readonly b: number;
}

/** Los tres canales de un color en luz lineal, de 0 a 1. */
export type Lineal = readonly [number, number, number];

const COLOR = /^#[\da-f]{6}$/u;

/** Si es un color `#rrggbb` en minúsculas, que es como los guardan los temas. */
export function esColor(texto: string): boolean {
  return COLOR.test(texto);
}

const UMBRAL_SRGB = 0.040_45;
const PENDIENTE_SRGB = 12.92;
const DESPLAZAMIENTO_SRGB = 0.055;
const ESCALA_SRGB = 1.055;
const EXPONENTE_SRGB = 2.4;

/** El canal sRGB de 8 bits en luz lineal (WCAG 2.2). */
function canalALineal(canal: number): number {
  const s = canal / NIVELES;
  return s <= UMBRAL_SRGB ? s / PENDIENTE_SRGB : ((s + DESPLAZAMIENTO_SRGB) / ESCALA_SRGB) ** EXPONENTE_SRGB;
}

/** La luz lineal de cada uno de los 256 valores de un canal, calculada una vez: la búsqueda del color más cercano la usa 16 millones de veces. */
export const LINEAL_DE_CANAL: Float64Array = Float64Array.from({ length: CANALES }, (_, canal) => canalALineal(canal));

const UMBRAL_LINEAL = 0.003_130_8;
const EXPONENTE_INVERSO = 1 / EXPONENTE_SRGB;

function linealACanal(lineal: number): number {
  const s =
    lineal <= UMBRAL_LINEAL ? lineal * PENDIENTE_SRGB : ESCALA_SRGB * lineal ** EXPONENTE_INVERSO - DESPLAZAMIENTO_SRGB;
  return Math.round(s * NIVELES);
}

/** Los tres canales del color en luz lineal. */
export function aLineal(color: string): Lineal {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(
    (desde) => LINEAL_DE_CANAL[Number.parseInt(color.slice(desde, desde + 2), 16)] ?? 0,
  );
  return [r, g, b];
}

export const PESO_ROJO = 0.2126;
export const PESO_VERDE = 0.7152;
export const PESO_AZUL = 0.0722;
/** La holgura que suma WCAG a las dos luminancias antes de dividir. */
export const HOLGURA = 0.05;

/** La luminancia relativa de WCAG 2.2, de 0 a 1. */
export function luminancia(color: string): number {
  const [r, g, b] = aLineal(color);
  return PESO_ROJO * r + PESO_VERDE * g + PESO_AZUL * b;
}

/** La razón de contraste de WCAG 2.2 entre dos colores, de 1 a 21. */
export function contraste(uno: string, otro: string): number {
  const [a, b] = [luminancia(uno), luminancia(otro)];
  return (Math.max(a, b) + HOLGURA) / (Math.min(a, b) + HOLGURA);
}

/** Cada fila saca un canal del resultado: nueve números seguidos, de tres en tres. */
type Matriz = readonly number[];

const DEFICIENCIA: Readonly<Record<Exclude<VisionDeColor, 'normal'>, Matriz>> = {
  deuteranopia: [0.367_322, 0.860_646, -0.227_968, 0.280_085, 0.672_501, 0.047_413, -0.011_82, 0.042_94, 0.968_881],
  protanopia: [0.152_286, 1.052_583, -0.204_868, 0.114_503, 0.786_281, 0.099_216, -0.003_882, -0.048_116, 1.051_998],
};

/** De luz lineal a las respuestas de los conos (LMS) de OKLab. */
export const A_LMS: Matriz = [
  0.412_221_470_8, 0.536_332_536_3, 0.051_445_992_9, 0.211_903_498_2, 0.680_699_545_1, 0.107_396_956_6, 0.088_302_461_9,
  0.281_718_837_6, 0.629_978_700_5,
];
/** De la raíz cúbica de los LMS a OKLab. */
const A_OKLAB: Matriz = [
  0.210_454_255_3, 0.793_617_785, -0.004_072_046_8, 1.977_998_495_1, -2.428_592_205, 0.450_593_709_9, 0.025_904_037_1,
  0.782_771_766_2, -0.808_675_766,
];
/** De OKLab a la raíz cúbica de los LMS. */
const DE_OKLAB: Matriz = [
  1, 0.396_337_777_4, 0.215_803_757_3, 1, -0.105_561_345_8, -0.063_854_172_8, 1, -0.089_484_177_5, -1.291_485_548,
];
/** De los LMS a luz lineal. */
const DE_LMS: Matriz = [
  4.076_741_662_1, -3.307_711_591_3, 0.230_969_929_2, -1.268_438_004_6, 2.609_757_401_1, -0.341_319_396_5,
  -0.004_196_086_3, -0.703_418_614_7, 1.707_614_701,
];

type Terna = readonly [number, number, number];

/** Multiplica la matriz de 3×3, fila a fila, por los tres números. */
function aplicar(matriz: Matriz, [x, y, z]: Terna): Terna {
  const fila = (desde: number): number =>
    (matriz[desde] ?? 0) * x + (matriz[desde + 1] ?? 0) * y + (matriz[desde + 2] ?? 0) * z;
  return [fila(0), fila(3), fila(6)];
}

/** De luz lineal a OKLab. */
export function linealAOklab(lineal: Lineal): Oklab {
  const [l, m, s] = aplicar(A_LMS, lineal);
  const [claridad, a, b] = aplicar(A_OKLAB, [Math.cbrt(l), Math.cbrt(m), Math.cbrt(s)]);
  return { l: claridad, a, b };
}

/** El color en OKLab. */
export function aOklab(color: string): Oklab {
  return linealAOklab(aLineal(color));
}

function comoLoVe(lineal: Lineal, vision: VisionDeColor): Lineal {
  if (vision === 'normal') {
    return lineal;
  }
  const [r, g, b] = aplicar(DEFICIENCIA[vision], lineal);
  return [Math.min(1, Math.max(0, r)), Math.min(1, Math.max(0, g)), Math.min(1, Math.max(0, b))];
}

const POR_CIEN = 100;

/** La distancia entre dos colores en OKLab, por cien, con la visión dada. */
export function distancia(uno: string, otro: string, vision: VisionDeColor): number {
  const a = linealAOklab(comoLoVe(aLineal(uno), vision));
  const b = linealAOklab(comoLoVe(aLineal(otro), vision));
  return POR_CIEN * Math.hypot(a.l - b.l, a.a - b.a, a.b - b.b);
}

/** La luz lineal de un color OKLab, sin recortar: fuera de `[0, 1]` el color no cabe en sRGB. */
function oklabALineal({ l, a, b }: Oklab): Lineal {
  const [r, g, azul] = aplicar(DE_LMS, aplicar(DE_OKLAB, [l, a, b]).map((raiz) => raiz ** 3) as unknown as Terna);
  return [r, g, azul];
}

/** Lo que se tolera fuera de `[0, 1]` por redondeo antes de dar el color por fuera de sRGB. */
const TOLERANCIA_DE_GAMA = 1e-9;
const PASOS_DE_BISECCION = 24;

function cabeEnSrgb(lineal: Lineal): boolean {
  return lineal.every((canal) => canal >= -TOLERANCIA_DE_GAMA && canal <= 1 + TOLERANCIA_DE_GAMA);
}

function aHex(lineal: Lineal): string {
  const canales = lineal.map((canal) => Math.min(NIVELES, Math.max(0, linealACanal(Math.min(1, Math.max(0, canal))))));
  return `#${canales.map((canal) => canal.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * El color OKLab como `#rrggbb`. Si no cabe en sRGB, mantiene la claridad y el matiz y le quita color hasta que cabe: así un cambio
 * grande de matiz no desplaza el color a otro de otra claridad. La claridad se recorta a `[0, 1]`.
 */
export function deOklab(color: Oklab): string {
  const l = Math.min(1, Math.max(0, color.l));
  const pleno = oklabALineal({ l, a: color.a, b: color.b });
  if (cabeEnSrgb(pleno)) {
    return aHex(pleno);
  }
  let [poco, mucho] = [0, 1];
  for (let paso = 0; paso < PASOS_DE_BISECCION; paso += 1) {
    const medio = (poco + mucho) / 2;
    if (cabeEnSrgb(oklabALineal({ l, a: color.a * medio, b: color.b * medio }))) {
      poco = medio;
    } else {
      mucho = medio;
    }
  }
  return aHex(oklabALineal({ l, a: color.a * poco, b: color.b * poco }));
}

/** El color válido más cercano al elegido, con su distancia (visión normal). */
export interface MasCercano {
  readonly color: string;
  readonly distancia: number;
}

const TOTAL_DE_COLORES = CANALES ** 3;
const BITS_POR_CANAL = 8;

/** Los canales de un color por su número, de 0 a 16 777 215: rojo, verde y azul de a ocho bits. */
function aHexDeIndice(indice: number): string {
  return `#${indice.toString(16).padStart((2 * BITS_POR_CANAL) / 4 + 2, '0')}`;
}

const memoria = new Map<string, MasCercano | undefined>();

/** Cuántas búsquedas guarda `masCercanoConContraste` para repetir el resultado sin volver a recorrer los 16 millones de colores. */
const BUSQUEDAS_GUARDADAS = 32;

function recorrer(elegido: string, luminanciasDeLosTextos: readonly number[], minimo: number): MasCercano | undefined {
  const objetivo = aOklab(elegido);
  const cotaMinima = luminanciasDeLosTextos.map((texto) => [Math.min(texto, 1), texto] as const);
  let mejor = Number.POSITIVE_INFINITY;
  let indiceDelMejor = -1;
  for (let rojo = 0; rojo < CANALES; rojo += 1) {
    const lr = LINEAL_DE_CANAL[rojo] ?? 0;
    for (let verde = 0; verde < CANALES; verde += 1) {
      const lg = LINEAL_DE_CANAL[verde] ?? 0;
      const base = PESO_ROJO * lr + PESO_VERDE * lg;
      for (let azul = 0; azul < CANALES; azul += 1) {
        const lb = LINEAL_DE_CANAL[azul] ?? 0;
        const y = base + PESO_AZUL * lb;
        if (!llegaAlContraste(y, cotaMinima, minimo)) {
          continue;
        }
        const { l, a, b } = linealAOklab([lr, lg, lb]);
        const cuadrado = (l - objetivo.l) ** 2 + (a - objetivo.a) ** 2 + (b - objetivo.b) ** 2;
        if (cuadrado < mejor) {
          mejor = cuadrado;
          indiceDelMejor = rojo * CANALES * CANALES + verde * CANALES + azul;
        }
      }
    }
  }
  return indiceDelMejor < 0
    ? undefined
    : { color: aHexDeIndice(indiceDelMejor), distancia: POR_CIEN * Math.sqrt(mejor) };
}

function llegaAlContraste(y: number, textos: readonly (readonly [number, number])[], minimo: number): boolean {
  return textos.every(([, texto]) => (Math.max(y, texto) + HOLGURA) / (Math.min(y, texto) + HOLGURA) >= minimo);
}

/**
 * Busca por fuerza bruta, entre los 16 777 216 colores `#rrggbb`, el más cercano a `elegido` en OKLab de entre los que llegan a
 * `minimo` de contraste con todos los `textos` (PANT-6.3). Si ninguno llega, `undefined`. Recuerda las últimas búsquedas.
 */
export function masCercanoConContraste(
  elegido: string,
  textos: readonly string[],
  minimo: number,
): MasCercano | undefined {
  const clave = [elegido, minimo, ...textos].join('|');
  if (memoria.has(clave)) {
    return memoria.get(clave);
  }
  const resultado = recorrer(elegido, textos.map(luminancia), minimo);
  if (memoria.size >= BUSQUEDAS_GUARDADAS) {
    memoria.clear();
  }
  memoria.set(clave, resultado);
  return resultado;
}

export const TOTAL = TOTAL_DE_COLORES;
