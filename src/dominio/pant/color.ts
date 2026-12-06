import {
  BASE_HEXADECIMAL,
  CANAL_MAXIMO,
  CENTESIMAS_POR_UNIDAD,
  CIFRAS_POR_CANAL,
  DESPLAZAMIENTO_SRGB,
  ESCALA_SRGB,
  EXPONENTE_SRGB,
  HOLGURA_DE_CONTRASTE,
  LINEAL_A_LMS,
  LMS_A_LINEAL,
  MITAD,
  MATRIZ_DE_DEUTERANOPIA,
  MATRIZ_DE_PROTANOPIA,
  OKLAB_A_RAIZ_DE_LMS,
  PASOS_DE_BISECCION,
  PENDIENTE_SRGB,
  PESOS_DE_LUMINANCIA,
  RAIZ_DE_LMS_A_OKLAB,
  TOLERANCIA_DE_GAMA,
  UMBRAL_LINEAL,
  UMBRAL_SRGB,
} from '../comun/unidades.ts';
import type { Matriz, Terna } from '../comun/unidades.ts';
import type { VisionDeColor } from './tipos-de-tema.ts';

// El color de los temas (PANT-5 a PANT-8): la razón de luminancias de WCAG 2.2, las matrices de Machado, Oliveira y Fernandes (2009)
// para la visión con daltonismo y la distancia en OKLab (Ottosson), que es la de la comprobación de `tokens.css` y la que mide el
// color válido más cercano. Los colores entran y salen como `#rrggbb` en minúsculas.

/** Un color en OKLab: la claridad `l` (de 0 a 1) y los dos ejes de matiz `a` y `b`. */
export interface Oklab {
  readonly l: number;
  readonly a: number;
  readonly b: number;
}

const COLOR = /^#[\da-f]{6}$/u;

/** Si es un color `#rrggbb` en minúsculas, que es como los guardan los temas. */
export function esColor(texto: string): boolean {
  return COLOR.test(texto);
}

function acotar(numero: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, numero));
}

/** El canal sRGB de 8 bits en luz lineal (WCAG 2.2). */
function canalALineal(canal: number): number {
  const s = canal / CANAL_MAXIMO;
  return s <= UMBRAL_SRGB ? s / PENDIENTE_SRGB : ((s + DESPLAZAMIENTO_SRGB) / ESCALA_SRGB) ** EXPONENTE_SRGB;
}

/** Aplica la misma función a los tres números. */
function enCadaUno([x, y, z]: Terna, funcion: (numero: number) => number): Terna {
  return [funcion(x), funcion(y), funcion(z)];
}

/** El canal de 8 bits de una luz lineal, ya recortada a `[0, 1]`. */
function linealACanal(lineal: number): number {
  const s =
    lineal <= UMBRAL_LINEAL
      ? lineal * PENDIENTE_SRGB
      : ESCALA_SRGB * lineal ** (1 / EXPONENTE_SRGB) - DESPLAZAMIENTO_SRGB;
  return Math.round(s * CANAL_MAXIMO);
}

/** Los tres canales del color en luz lineal; un texto que no es `#rrggbb` es un fallo del programa, no una entrada de la persona. */
function aLineal(color: string): Terna {
  if (!COLOR.test(color)) {
    throw new Error(`«${color}» no es un color #rrggbb`);
  }
  const canal = (desde: number): number =>
    canalALineal(Number.parseInt(color.slice(desde, desde + CIFRAS_POR_CANAL), BASE_HEXADECIMAL));
  return [canal(1), canal(1 + CIFRAS_POR_CANAL), canal(1 + CIFRAS_POR_CANAL + CIFRAS_POR_CANAL)];
}

function luminanciaLineal([rojo, verde, azul]: Terna): number {
  const [pesoRojo, pesoVerde, pesoAzul] = PESOS_DE_LUMINANCIA;
  return pesoRojo * rojo + pesoVerde * verde + pesoAzul * azul;
}

/** La luminancia relativa de WCAG 2.2, de 0 a 1. */
export function luminancia(color: string): number {
  return luminanciaLineal(aLineal(color));
}

/** La razón de contraste de WCAG 2.2 entre dos luminancias, de 1 a 21. */
function razonDeContraste(uno: number, otro: number): number {
  return (Math.max(uno, otro) + HOLGURA_DE_CONTRASTE) / (Math.min(uno, otro) + HOLGURA_DE_CONTRASTE);
}

/** La razón de contraste de WCAG 2.2 entre dos colores, de 1 a 21. */
export function contraste(uno: string, otro: string): number {
  return razonDeContraste(luminancia(uno), luminancia(otro));
}

/** Multiplica la matriz de 3×3, fila a fila, por los tres números. */
function aplicar([primera, segunda, tercera]: Matriz, [x, y, z]: Terna): Terna {
  const fila = ([a, b, c]: Terna): number => a * x + b * y + c * z;
  return [fila(primera), fila(segunda), fila(tercera)];
}

function cuadrado(numero: number): number {
  return numero * numero;
}

function cubo(numero: number): number {
  return numero * cuadrado(numero);
}

/** De luz lineal a OKLab. */
function linealAOklab(lineal: Terna): Oklab {
  const [l, m, s] = aplicar(LINEAL_A_LMS, lineal);
  const [claridad, a, b] = aplicar(RAIZ_DE_LMS_A_OKLAB, [Math.cbrt(l), Math.cbrt(m), Math.cbrt(s)]);
  return { l: claridad, a, b };
}

/** El color en OKLab. */
export function aOklab(color: string): Oklab {
  return linealAOklab(aLineal(color));
}

const DEFICIENCIAS: Readonly<Record<Exclude<VisionDeColor, 'normal'>, Matriz>> = {
  deuteranopia: MATRIZ_DE_DEUTERANOPIA,
  protanopia: MATRIZ_DE_PROTANOPIA,
};

function comoLoVe(lineal: Terna, vision: VisionDeColor): Terna {
  if (vision === 'normal') {
    return lineal;
  }
  return enCadaUno(aplicar(DEFICIENCIAS[vision], lineal), (canal) => acotar(canal, 0, 1));
}

/** La distancia entre dos colores en OKLab, por cien, con la visión dada. */
export function distancia(uno: string, otro: string, vision: VisionDeColor): number {
  const a = linealAOklab(comoLoVe(aLineal(uno), vision));
  const b = linealAOklab(comoLoVe(aLineal(otro), vision));
  return CENTESIMAS_POR_UNIDAD * Math.hypot(a.l - b.l, a.a - b.a, a.b - b.b);
}

/** La luz lineal de un color OKLab, sin recortar: fuera de `[0, 1]` el color no cabe en sRGB. */
function oklabALineal({ l, a, b }: Oklab): Terna {
  const [raizL, raizM, raizS] = aplicar(OKLAB_A_RAIZ_DE_LMS, [l, a, b]);
  return aplicar(LMS_A_LINEAL, [cubo(raizL), cubo(raizM), cubo(raizS)]);
}

function cabeEnSrgb(lineal: Terna): boolean {
  return lineal.every((canal) => canal >= -TOLERANCIA_DE_GAMA && canal <= 1 + TOLERANCIA_DE_GAMA);
}

/** Los tres canales de 8 bits como `#rrggbb`. */
function canalesAHex(canales: Terna): string {
  return `#${canales.map((canal) => canal.toString(BASE_HEXADECIMAL).padStart(CIFRAS_POR_CANAL, '0')).join('')}`;
}

function aHex(lineal: Terna): string {
  return canalesAHex(enCadaUno(lineal, (canal) => linealACanal(acotar(canal, 0, 1))));
}

/** Cuánto color se queda, de 0 a 1, para que el color OKLab de claridad `l` quepa en sRGB: lo más cerca de 1 que se pueda. */
function cuantoColorCabe(color: Oklab): number {
  let [poco, mucho] = [0, 1];
  for (let paso = 0; paso < PASOS_DE_BISECCION; paso += 1) {
    const medio = (poco + mucho) * MITAD;
    if (cabeEnSrgb(oklabALineal({ l: color.l, a: color.a * medio, b: color.b * medio }))) {
      poco = medio;
    } else {
      mucho = medio;
    }
  }
  return poco;
}

/**
 * El color OKLab como `#rrggbb`. Si no cabe en sRGB, mantiene la claridad y el matiz y le quita color hasta que cabe: así un cambio
 * grande de matiz no desplaza el color a otro de otra claridad. La claridad se recorta a `[0, 1]`.
 */
export function deOklab(color: Oklab): string {
  const acotado = { l: acotar(color.l, 0, 1), a: color.a, b: color.b };
  const resto = cuantoColorCabe(acotado);
  return aHex(oklabALineal({ l: acotado.l, a: acotado.a * resto, b: acotado.b * resto }));
}

/** El color válido más cercano al elegido, con su distancia (visión normal). */
export interface MasCercano {
  readonly color: string;
  readonly distancia: number;
}

/** Lo que busca el recorrido: el color elegido, las luminancias de los textos y el contraste que ha de dar con todos. */
interface Busqueda {
  readonly objetivo: Oklab;
  readonly textos: readonly number[];
  readonly minimo: number;
}

/** El mejor de los colores vistos hasta ahora: su distancia al cuadrado y sus canales; sin canales, ninguno llegaba. */
interface Candidato {
  readonly cuadrado: number;
  readonly canales: Terna | undefined;
}

/** Los valores de un canal que abarca una caja, de `desde` a `hasta`, ambos incluidos. */
type Rango = readonly [desde: number, hasta: number];

/** Un bloque del cubo de colores `#rrggbb`: un rango de rojo, de verde y de azul. */
type Caja = readonly [rojo: Rango, verde: Rango, azul: Rango];

const CUBO_ENTERO: Caja = [
  [0, CANAL_MAXIMO],
  [0, CANAL_MAXIMO],
  [0, CANAL_MAXIMO],
];

/** El color de una esquina de la caja, en luz lineal: la más baja (`0`) o la más alta (`1`) de sus tres rangos. */
function esquina([rojo, verde, azul]: Caja, extremo: 0 | 1): Terna {
  return [canalALineal(rojo[extremo]), canalALineal(verde[extremo]), canalALineal(azul[extremo])];
}

/** Una caja de un solo color. Los tres rangos miden siempre lo mismo, así que basta mirar uno. */
function esHoja([[desde, hasta]]: Caja): boolean {
  return desde === hasta;
}

/**
 * Si algún color de la caja puede llegar al contraste. La luminancia crece con cada canal, así que va de la de la esquina baja a la
 * de la alta, y la razón con un texto solo baja y sube una vez: si en las dos esquinas se queda corta, se queda corta en toda la caja.
 */
function puedeLlegarAlContraste(busqueda: Busqueda, caja: Caja): boolean {
  const bajo = luminanciaLineal(esquina(caja, 0));
  const alto = luminanciaLineal(esquina(caja, 1));
  return busqueda.textos.every(
    (texto) => razonDeContraste(bajo, texto) >= busqueda.minimo || razonDeContraste(alto, texto) >= busqueda.minimo,
  );
}

function raizDeLms(lineal: Terna): Terna {
  return enCadaUno(aplicar(LINEAL_A_LMS, lineal), Math.cbrt);
}

function sumar([a, b, c]: Terna, [d, e, f]: Terna): Terna {
  return [a + d, b + e, c + f];
}

/** La parte positiva (o negativa) de una matriz: la que suma (o resta) al crecer el número que multiplica. */
function parteDeMatriz([primera, segunda, tercera]: Matriz, parte: (peso: number) => number): Matriz {
  const fila = (pesos: Terna): Terna => enCadaUno(pesos, parte);
  return [fila(primera), fila(segunda), fila(tercera)];
}

const SUMAN = parteDeMatriz(RAIZ_DE_LMS_A_OKLAB, (peso) => Math.max(peso, 0));
const RESTAN = parteDeMatriz(RAIZ_DE_LMS_A_OKLAB, (peso) => Math.min(peso, 0));

function distanciaAlIntervalo(minimo: number, maximo: number, punto: number): number {
  return Math.max(minimo - punto, punto - maximo, 0);
}

/**
 * Una cota inferior de la distancia al cuadrado entre el color elegido y cualquiera de la caja. Las raíces de LMS crecen con cada
 * canal, así que en la caja quedan entre las de sus esquinas, y OKLab es lineal en ellas: cada componente cae en un intervalo.
 */
function cotaInferior({ l, a, b }: Oklab, caja: Caja): number {
  const bajo = raizDeLms(esquina(caja, 0));
  const alto = raizDeLms(esquina(caja, 1));
  const [minimoL, minimoA, minimoB] = sumar(aplicar(SUMAN, bajo), aplicar(RESTAN, alto));
  const [maximoL, maximoA, maximoB] = sumar(aplicar(SUMAN, alto), aplicar(RESTAN, bajo));
  return (
    cuadrado(distanciaAlIntervalo(minimoL, maximoL, l)) +
    cuadrado(distanciaAlIntervalo(minimoA, maximoA, a)) +
    cuadrado(distanciaAlIntervalo(minimoB, maximoB, b))
  );
}

/** Las dos mitades de un rango de más de un valor. Los tres rangos de una caja miden siempre lo mismo (256, 128, 64… 1). */
function mitades([desde, hasta]: Rango): readonly Rango[] {
  const medio = Math.floor((desde + hasta) * MITAD);
  return [
    [desde, medio],
    [medio + 1, hasta],
  ];
}

/** Las ocho cajas que salen de partir cada rango por la mitad. */
function hijas([rojo, verde, azul]: Caja): readonly Caja[] {
  return mitades(rojo).flatMap((r) => mitades(verde).flatMap((v) => mitades(azul).map((a): Caja => [r, v, a])));
}

/** El candidato que sale de una caja de un solo color, que ya se sabe que llega al contraste y que está más cerca que el mejor visto. */
function candidatoDeLaHoja(busqueda: Busqueda, caja: Caja): Candidato {
  const { l, a, b } = linealAOklab(esquina(caja, 0));
  const alCuadrado =
    cuadrado(l - busqueda.objetivo.l) + cuadrado(a - busqueda.objetivo.a) + cuadrado(b - busqueda.objetivo.b);
  const [[rojo], [verde], [azul]] = caja;
  return { cuadrado: alCuadrado, canales: [rojo, verde, azul] };
}

/** Parte la caja y recorre sus mitades; descarta las que no pueden mejorar al mejor visto. */
function explorar(busqueda: Busqueda, caja: Caja, previo: Candidato): Candidato {
  if (!puedeLlegarAlContraste(busqueda, caja)) {
    return previo;
  }
  if (esHoja(caja)) {
    return candidatoDeLaHoja(busqueda, caja);
  }
  let mejor = previo;
  for (const hija of hijas(caja)) {
    mejor = cotaInferior(busqueda.objetivo, hija) < mejor.cuadrado ? explorar(busqueda, hija, mejor) : mejor;
  }
  return mejor;
}

/**
 * Busca, entre los 16 777 216 colores `#rrggbb`, el más cercano a `elegido` en OKLab de entre los que llegan a `minimo` de contraste
 * con todos los `textos` (PANT-6.3). Si ninguno llega, `undefined`. No los mira uno a uno: parte el cubo en cajas y descarta las que
 * no llegan al contraste o que no pueden estar más cerca que el mejor visto, y da el mismo color que el recorrido completo.
 */
export function masCercanoConContraste(
  elegido: string,
  textos: readonly string[],
  minimo: number,
): MasCercano | undefined {
  const busqueda = { objetivo: aOklab(elegido), textos: textos.map(luminancia), minimo };
  const { cuadrado: alCuadrado, canales } = explorar(busqueda, CUBO_ENTERO, {
    cuadrado: Number.POSITIVE_INFINITY,
    canales: undefined,
  });
  return canales === undefined
    ? undefined
    : { color: canalesAHex(canales), distancia: CENTESIMAS_POR_UNIDAD * Math.sqrt(alCuadrado) };
}
