import { contraste, distancia } from './color.ts';
import { BLOQUES, MODOS } from './temas-de-fabrica.ts';
import type { AvisoDeTema, ColoresDelTema, ModoDeColor, NombreDeColor, VisionDeColor } from './tipos-de-tema.ts';

// Cuándo un tema se lee bien (PANT-6), con los mismos pares que la comprobación de `maquetas.test.ts`: cada texto sobre sus fondos
// a `contraste_minimo_texto`, el foco y los bordes de los controles a `contraste_minimo_foco_y_bordes`, y los colores que no pueden
// parecerse a `distancia_minima_daltonismo`, con visión normal, deuteranopia y protanopia, en claro y en oscuro.

/** Los tres números de `config/parametros/` con los que se mide un tema. */
export interface Umbrales {
  readonly distancia: number;
  readonly texto: number;
  readonly control: number;
}

/** Cada color, con los fondos sobre los que se mide. */
type SobreFondos = Readonly<Partial<Record<NombreDeColor, readonly NombreDeColor[]>>>;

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
const QUE_SE_DISTINGUEN: readonly (readonly [NombreDeColor, NombreDeColor])[] = [
  ['acierto', 'fallo'],
  ['elegida', 'acierto'],
  ['elegida', 'fallo'],
  ['elegida', 'superficie'],
];

const VISIONES: readonly VisionDeColor[] = ['normal', 'deuteranopia', 'protanopia'];

/** Un color sobre un fondo, en un modo, que no llega al contraste que se le pide. */
interface ContrasteCorto {
  readonly color: NombreDeColor;
  readonly fondo: NombreDeColor;
  readonly modo: ModoDeColor;
  readonly contraste: number;
}

function contrastesCortos(colores: ColoresDelTema, pares: SobreFondos, minimo: number): ContrasteCorto[] {
  return (Object.entries(pares) as [NombreDeColor, readonly NombreDeColor[]][]).flatMap(([color, fondos]) =>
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

function avisosDeTexto(colores: ColoresDelTema, minimo: number): AvisoDeTema[] {
  return contrastesCortos(colores, TEXTOS, minimo).map(({ color, fondo, modo, contraste: medido }) => ({
    tipo: 'contraste_de_texto',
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

function avisosDeConfusion(colores: ColoresDelTema, minimo: number): AvisoDeTema[] {
  return QUE_SE_DISTINGUEN.flatMap(([uno, otro]) =>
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
    ...avisosDeTexto(colores, umbrales.texto),
    ...avisosDeControl(colores, umbrales.control),
    ...avisosDeConfusion(colores, umbrales.distancia),
  ];
}
