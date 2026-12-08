import { contraste, distancia } from './color.ts';
import { BLOQUES, MODOS } from './temas-de-fabrica.ts';
import type {
  AvisoDeColorDeRango,
  AvisoDeTema,
  ColoresDeRango,
  ColoresDelTema,
  ModoDeColor,
  NombreDeColor,
  NombreDeColorDeRango,
  VisionDeColor,
} from './tipos-de-tema.ts';

// Cuándo un tema se lee bien (PANT-6), con los mismos pares que la comprobación de `maquetas.test.ts`: cada texto sobre sus fondos
// a `contraste_minimo_texto`, el foco y los bordes de los controles a `contraste_minimo_foco_y_bordes`, y los colores que no pueden
// parecerse a `distancia_minima_daltonismo`, con visión normal, deuteranopia y protanopia, en claro y en oscuro.

/** Los tres números de `config/parametros/` con los que se mide un tema. */
export interface Umbrales {
  readonly distancia: number;
  readonly texto: number;
  readonly control: number;
}

/**
 * Las funciones de medir valen para los colores de un tema (`NombreDeColor`) y para los de los rangos y las fases
 * (`NombreDeColorDeRango`, PANT-13.1): `C` es el nombre de los colores que se miden.
 */
type Colores<C extends string> = Readonly<Record<C, Readonly<Record<ModoDeColor, string>>>>;

/** Cada color, con los fondos sobre los que se mide. */
type SobreFondos<C extends string = NombreDeColor> = Readonly<Partial<Record<C, readonly C[]>>>;

/** Un par de colores que no pueden parecerse. */
type Par<C extends string = NombreDeColor> = readonly [C, C];

const SOBRE_PAPEL_Y_BLOQUES: readonly NombreDeColor[] = [
  'papel',
  'superficie',
  ...BLOQUES.map((bloque) => `bloque-${bloque}` as const),
];
const SOBRE_EL_VEREDICTO: readonly NombreDeColor[] = ['acierto', 'fallo'];

/** Cada texto con los fondos sobre los que va. */
const TEXTOS: SobreFondos = {
  tinta: [...SOBRE_PAPEL_Y_BLOQUES, 'pista'],
  'tinta-suave': SOBRE_PAPEL_Y_BLOQUES,
  'boton-texto': ['boton', 'boton-pulsado'],
  'pestana-activa-tinta': ['pestana-activa'],
  'elegida-tinta': ['elegida'],
  'acierto-tinta': ['acierto'],
  'fallo-tinta': ['fallo'],
  error: ['papel', 'superficie'],
};

/** Lo que no es texto pero hay que ver: el foco y el borde de los controles. */
const CONTROLES: SobreFondos = {
  foco: [...SOBRE_PAPEL_Y_BLOQUES, ...SOBRE_EL_VEREDICTO],
  linea: SOBRE_PAPEL_Y_BLOQUES,
  boton: [...SOBRE_PAPEL_Y_BLOQUES, ...SOBRE_EL_VEREDICTO],
  'pista-borde': SOBRE_PAPEL_Y_BLOQUES,
  'elegida-tinta': ['elegida'],
};

/** Lo que no puede parecerse: el acierto y el fallo, y la opción elegida con el veredicto y con una sin elegir. */
const QUE_SE_DISTINGUEN: readonly Par[] = [
  ['acierto', 'fallo'],
  ['elegida', 'acierto'],
  ['elegida', 'fallo'],
  ['elegida', 'superficie'],
];

/** Los colores de los rangos y de las fases (PANT-13.1): cada uno lleva encima su `<color>-tinta`. */
const RANGOS: readonly NombreDeColorDeRango[] = [
  'rango-bronce',
  'rango-plata',
  'rango-oro',
  'rango-diamante',
  'sin-rango',
];
const FASES: readonly NombreDeColorDeRango[] = ['fase-novato', 'fase-intermedio', 'fase-avanzado', 'fase-experto'];

/** Cada texto de un color de rango o de fase sobre su color: `rango-oro-tinta` sobre `rango-oro`. */
const TINTAS_DE_RANGO: SobreFondos<NombreDeColorDeRango> = Object.fromEntries(
  [...RANGOS, ...FASES].map((color): [string, readonly NombreDeColorDeRango[]] => [`${color}-tinta`, [color]]),
);

/** Cada par distinto de un grupo de colores, en el orden del grupo. */
function paresDe(grupo: readonly NombreDeColorDeRango[]): Par<NombreDeColorDeRango>[] {
  return grupo.flatMap((uno, posicion) => grupo.slice(posicion + 1).map((otro) => [uno, otro] as const));
}

/** Lo que no puede parecerse entre los rangos: los cuatro y el gris de «sin rango» entre sí, y las cuatro fases entre sí. */
const QUE_SE_DISTINGUEN_EN_RANGOS: readonly Par<NombreDeColorDeRango>[] = [...paresDe(RANGOS), ...paresDe(FASES)];

const VISIONES: readonly VisionDeColor[] = ['normal', 'deuteranopia', 'protanopia'];

/** Un color sobre un fondo, en un modo, que no llega al contraste que se le pide. */
interface ContrasteCorto<C extends string = NombreDeColor> {
  readonly color: C;
  readonly fondo: C;
  readonly modo: ModoDeColor;
  readonly contraste: number;
}

function contrastesCortos<C extends string>(
  colores: Colores<C>,
  pares: SobreFondos<C>,
  minimo: number,
): ContrasteCorto<C>[] {
  return (Object.entries(pares) as [C, readonly C[]][]).flatMap(([color, fondos]) =>
    fondos.flatMap((fondo) =>
      MODOS.map((modo) => ({
        color,
        fondo,
        modo,
        contraste: contraste(colores[color][modo], colores[fondo][modo]),
      })).filter((medido) => medido.contraste < minimo),
    ),
  );
}

function avisosDeTexto<C extends string>(colores: Colores<C>, pares: SobreFondos<C>, minimo: number) {
  return contrastesCortos(colores, pares, minimo).map(({ color, fondo, modo, contraste: medido }) => ({
    tipo: 'contraste_de_texto' as const,
    texto: color,
    fondo,
    modo,
    contraste: medido,
    minimo,
  }));
}

function avisosDeControl(colores: ColoresDelTema, minimo: number): AvisoDeTema[] {
  return contrastesCortos(colores, CONTROLES, minimo).map(({ color, fondo, modo, contraste: medido }) => ({
    tipo: 'contraste_de_control',
    elemento: color,
    fondo,
    modo,
    contraste: medido,
    minimo,
  }));
}

function avisosDeConfusion<C extends string>(colores: Colores<C>, pares: readonly Par<C>[], minimo: number) {
  return pares.flatMap(([uno, otro]) =>
    MODOS.flatMap((modo) =>
      VISIONES.map((vision) => ({ vision, medido: distancia(colores[uno][modo], colores[otro][modo], vision) }))
        .filter(({ medido }) => medido < minimo)
        .map(({ vision, medido }) => ({
          tipo: 'colores_confundibles' as const,
          uno,
          otro,
          modo,
          vision,
          distancia: medido,
          minimo,
        })),
    ),
  );
}

/** Todo lo que no pasa de un tema, en claro y en oscuro; vacío si se lee bien. */
export function comprobarTema(colores: ColoresDelTema, umbrales: Umbrales): AvisoDeTema[] {
  return [
    ...avisosDeTexto(colores, TEXTOS, umbrales.texto),
    ...avisosDeControl(colores, umbrales.control),
    ...avisosDeConfusion(colores, QUE_SE_DISTINGUEN, umbrales.distancia),
  ];
}

/**
 * Todo lo que no pasa de los colores de los rangos y de las fases (PANT-13.1), en claro y en oscuro; vacío si se leen bien: cada
 * `<color>-tinta` sobre su color a `texto`, y los cuatro rangos con el gris de «sin rango», y las cuatro fases, separados entre
 * sí por `distancia` con las tres visiones. Son los mismos en todos los temas, así que se comprueban aparte de `comprobarTema`.
 */
export function comprobarColoresDeRango(colores: ColoresDeRango, umbrales: Umbrales): AvisoDeColorDeRango[] {
  return [
    ...avisosDeTexto(colores, TINTAS_DE_RANGO, umbrales.texto),
    ...avisosDeConfusion(colores, QUE_SE_DISTINGUEN_EN_RANGOS, umbrales.distancia),
  ];
}
