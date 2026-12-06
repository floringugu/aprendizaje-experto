import type { VisionDeColor } from '../../../src/aplicacion/pant/temas.ts';

// El color de los escenarios de los temas (PANT-5 a PANT-8), sin nada de `src/`: la razón de luminancias de WCAG 2.2, las
// matrices de Machado, Oliveira y Fernandes (2009) y la distancia en OKLab (Ottosson), como mide
// `tests/unidad/interfaz/maquetas.test.ts`. Así un fallo del cálculo de la aplicación no se esconde detrás de sí mismo.

const CANALES = 256;
const NIVELES = 255;

/** El canal sRGB de 8 bits en luz lineal (WCAG 2.2). */
function aLineal(canal: number): number {
  const s = canal / NIVELES;
  return s <= 0.040_45 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

const LINEAL = Float64Array.from({ length: CANALES }, (_, canal) => aLineal(canal));

const COLOR = /^#[\da-f]{6}$/u;

/** Si es un color `#rrggbb` en minúsculas, que es como los guardan los temas. */
export function esColor(texto: string): boolean {
  return COLOR.test(texto);
}

/** Los tres canales del color en luz lineal. */
function enLineal(color: string): readonly [number, number, number] {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(
    (desde) => LINEAL[Number.parseInt(color.slice(desde, desde + 2), 16)] ?? 0,
  );
  return [r, g, b];
}

const PESO_ROJO = 0.2126;
const PESO_VERDE = 0.7152;
const PESO_AZUL = 0.0722;
const HOLGURA = 0.05;

function luminancia(color: string): number {
  const [r, g, b] = enLineal(color);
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

const A_LMS: Matriz = [
  0.412_221_470_8, 0.536_332_536_3, 0.051_445_992_9, 0.211_903_498_2, 0.680_699_545_1, 0.107_396_956_6, 0.088_302_461_9,
  0.281_718_837_6, 0.629_978_700_5,
];
const A_OKLAB: Matriz = [
  0.210_454_255_3, 0.793_617_785, -0.004_072_046_8, 1.977_998_495_1, -2.428_592_205, 0.450_593_709_9, 0.025_904_037_1,
  0.782_771_766_2, -0.808_675_766,
];

type Terna = readonly [number, number, number];

function aplicar(matriz: Matriz, [x, y, z]: Terna): Terna {
  const fila = (desde: number): number =>
    (matriz[desde] ?? 0) * x + (matriz[desde + 1] ?? 0) * y + (matriz[desde + 2] ?? 0) * z;
  return [fila(0), fila(3), fila(6)];
}

/** De los tres canales en luz lineal, ya como los ve la visión, a OKLab. */
function aOklab(lineal: Terna): Terna {
  const [l, m, s] = aplicar(A_LMS, lineal);
  return aplicar(A_OKLAB, [Math.cbrt(l), Math.cbrt(m), Math.cbrt(s)]);
}

function comoLoVe(lineal: Terna, vision: VisionDeColor): Terna {
  if (vision === 'normal') {
    return lineal;
  }
  const [r, g, b] = aplicar(DEFICIENCIA[vision], lineal);
  return [Math.min(1, Math.max(0, r)), Math.min(1, Math.max(0, g)), Math.min(1, Math.max(0, b))];
}

const POR_CIEN = 100;

/** La distancia entre dos colores en OKLab, por cien, con la visión dada. */
export function distancia(uno: string, otro: string, vision: VisionDeColor): number {
  const [l1, a1, b1] = aOklab(comoLoVe(enLineal(uno), vision));
  const [l2, a2, b2] = aOklab(comoLoVe(enLineal(otro), vision));
  return POR_CIEN * Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

/** El color válido más cercano al elegido, con su distancia (visión normal). */
export interface MasCercano {
  readonly color: string;
  readonly distancia: number;
}

const TOTAL_DE_COLORES = CANALES ** 3;
const BITS_POR_CANAL = 8;

/** Los canales de un color por su número, de 0 a 16 777 215: rojo, verde y azul de a ocho bits. */
function canalesDe(indice: number): readonly [number, number, number] {
  return [indice >> (2 * BITS_POR_CANAL), (indice >> BITS_POR_CANAL) % CANALES, indice % CANALES];
}

function aHex(indice: number): string {
  return `#${indice.toString(16).padStart(6, '0')}`;
}

/** Los pesos de los que sale OKLab del elegido y los contrastes que hay que cumplir. */
interface Busqueda {
  readonly luminanciasDeLosTextos: readonly number[];
  readonly minimo: number;
  readonly elegido: Terna;
}

/** El cuadrado de la distancia al elegido si el color llega al contraste con todos los textos; si no, infinito. */
function cuadradoSiLlega(indice: number, busqueda: Busqueda): number {
  const lineal = canalesDe(indice).map((canal) => LINEAL[canal] ?? 0) as unknown as Terna;
  const y = PESO_ROJO * lineal[0] + PESO_VERDE * lineal[1] + PESO_AZUL * lineal[2];
  const llega = busqueda.luminanciasDeLosTextos.every(
    (texto) => (Math.max(y, texto) + HOLGURA) / (Math.min(y, texto) + HOLGURA) >= busqueda.minimo,
  );
  if (!llega) {
    return Number.POSITIVE_INFINITY;
  }
  const [l, a, b] = aOklab(lineal);
  return (l - busqueda.elegido[0]) ** 2 + (a - busqueda.elegido[1]) ** 2 + (b - busqueda.elegido[2]) ** 2;
}

/**
 * Busca por fuerza bruta, entre los 16 777 216 colores `#rrggbb`, el más cercano a `elegido` en OKLab de entre los que llegan
 * a `minimo` de contraste con todos los `textos` (PANT-6.3). Si ninguno llega, `undefined`.
 */
export function masCercanoConContraste(
  elegido: string,
  textos: readonly string[],
  minimo: number,
): MasCercano | undefined {
  const busqueda: Busqueda = {
    luminanciasDeLosTextos: textos.map(luminancia),
    minimo,
    elegido: aOklab(enLineal(elegido)),
  };
  let mejor = Number.POSITIVE_INFINITY;
  let indiceDelMejor = -1;
  for (let indice = 0; indice < TOTAL_DE_COLORES; indice += 1) {
    const cuadrado = cuadradoSiLlega(indice, busqueda);
    if (cuadrado < mejor) {
      mejor = cuadrado;
      indiceDelMejor = indice;
    }
  }
  return indiceDelMejor < 0 ? undefined : { color: aHex(indiceDelMejor), distancia: POR_CIEN * Math.sqrt(mejor) };
}
