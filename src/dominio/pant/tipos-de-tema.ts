// Los tipos de los temas de la interfaz (PANT-4 a PANT-8) que comparten el cálculo de sus colores, la comprobación y la propuesta.
// `src/aplicacion/pant/temas.ts` los reexporta con el resto de la interfaz de los casos de uso.

/** Los cuatro temas de fábrica. Un tema personal parte siempre de uno de ellos, nunca de otro personal. */
export type NombreDeTemaBase = 'Base' | 'Mar' | 'Arcilla' | 'Prado';

/** Los bloques de color de los temas, con el nombre de sus variables CSS (`--bloque-<nombre>`). */
export type NombreDeBloque = 'melocoton' | 'menta' | 'cielo' | 'limon';

/** Cada modo de un color: el que se ve con el sistema claro y con el oscuro. No es `Tema` (de `preferencias.ts`), que además tiene `automatico`. */
export type ModoDeColor = 'claro' | 'oscuro';

/** Las variables de color de un tema, sin los guiones de `--nombre`, tal como las declara `tokens.css` con `light-dark()`. */
export type NombreDeColor =
  | 'papel'
  | 'superficie'
  | 'tinta'
  | 'tinta-suave'
  | 'linea'
  | 'linea-suave'
  | `bloque-${NombreDeBloque}`
  | 'elegida'
  | 'elegida-tinta'
  | 'boton'
  | 'boton-texto'
  | 'boton-pulsado'
  | 'pestana-activa'
  | 'pestana-activa-tinta'
  | 'pista'
  | 'pista-borde'
  | 'acierto'
  | 'acierto-tinta'
  | 'fallo'
  | 'fallo-tinta'
  | 'error'
  | 'foco';

/** Todos los colores de un tema, cada uno en `#rrggbb` y en sus dos modos. */
export type ColoresDelTema = Readonly<Record<NombreDeColor, Readonly<Record<ModoDeColor, string>>>>;

/** Los cuatro rangos de un objetivo, el gris de lo que aún no tiene rango y las cuatro fases de un dominio (PANT-13). */
type ColorDeRangoSinTinta =
  | 'rango-bronce'
  | 'rango-plata'
  | 'rango-oro'
  | 'rango-diamante'
  | 'sin-rango'
  | 'fase-novato'
  | 'fase-intermedio'
  | 'fase-avanzado'
  | 'fase-experto';

/**
 * Las variables de color de los rangos y de las fases (PANT-13), sin los guiones: cada color y su texto, `<color>-tinta`. Las
 * declara `componentes/rangos.css`, no `tokens.css`. No forman parte de `NombreDeColor` porque la persona no los cambia en
 * un tema: son los mismos en todos.
 */
export type NombreDeColorDeRango = ColorDeRangoSinTinta | `${ColorDeRangoSinTinta}-tinta`;

/** Los 18 colores de los rangos y de las fases, cada uno en `#rrggbb` y en sus dos modos; iguales en los cuatro temas base. */
export type ColoresDeRango = Readonly<Record<NombreDeColorDeRango, Readonly<Record<ModoDeColor, string>>>>;

/**
 * Lo que decide la persona de un tema personal, un solo color de cada uno, el del modo claro, en `#rrggbb`: la aplicación calcula
 * el del oscuro y el resto de los colores (PANT-5). El fondo es el papel, el acento es el color del botón principal.
 */
export interface BorradorDeTema {
  readonly base: NombreDeTemaBase;
  readonly fondo: string;
  readonly acento: string;
  readonly bloques: Readonly<Record<NombreDeBloque, string>>;
}

/** Lo que el editor deja cambiar, y nada más (PANT-5.2). */
export type CampoEditable = 'fondo' | 'acento' | `bloque-${NombreDeBloque}`;

/** Un modo de la vista de los colores con el que se mide, además de la visión normal. */
export type VisionDeColor = 'normal' | 'deuteranopia' | 'protanopia';

/**
 * Lo que no pasa la comprobación de un tema (PANT-6). Cada aviso dice qué colores y en qué modo, no con qué frase: la frase es de
 * la interfaz.
 * - `contraste_de_texto`: un texto no llega a `contraste_minimo_texto` sobre uno de sus fondos.
 * - `contraste_de_control`: el foco o el borde de un control no llega a `contraste_minimo_foco_y_bordes` sobre un fondo.
 * - `colores_confundibles`: dos colores que tienen que distinguirse (el acierto, el fallo, la opción elegida y una sin elegir,
 *   que es la superficie) quedan a menos de `distancia_minima_daltonismo` con esa visión.
 */
export type AvisoDeTema =
  | {
      readonly tipo: 'contraste_de_texto';
      readonly texto: NombreDeColor;
      readonly fondo: NombreDeColor;
      readonly modo: ModoDeColor;
      readonly contraste: number;
      readonly minimo: number;
    }
  | {
      readonly tipo: 'contraste_de_control';
      readonly elemento: NombreDeColor;
      readonly fondo: NombreDeColor;
      readonly modo: ModoDeColor;
      readonly contraste: number;
      readonly minimo: number;
    }
  | {
      readonly tipo: 'colores_confundibles';
      readonly uno: NombreDeColor;
      readonly otro: NombreDeColor;
      readonly modo: ModoDeColor;
      readonly vision: VisionDeColor;
      readonly distancia: number;
      readonly minimo: number;
    };

/** El color de un campo con el que su texto llega al contraste mínimo y que menos se aleja del elegido (ΔE en OKLab, PANT-6.3). */
export interface PropuestaDeColor {
  readonly campo: CampoEditable;
  readonly color: string;
}

/**
 * Lo que no pasa de los colores de los rangos y de las fases (PANT-13.1), con la misma forma que `AvisoDeTema`, pero con sus
 * colores. Aparte de `AvisoDeTema` porque el editor de temas no los ve: la persona no cambia estos colores.
 * - `contraste_de_texto`: un `<color>-tinta` no llega a `contraste_minimo_texto` sobre su color.
 * - `colores_confundibles`: dos rangos (o el gris de «sin rango»), o dos fases, quedan a menos de `distancia_minima_daltonismo`.
 */
export type AvisoDeColorDeRango =
  | {
      readonly tipo: 'contraste_de_texto';
      readonly texto: NombreDeColorDeRango;
      readonly fondo: NombreDeColorDeRango;
      readonly modo: ModoDeColor;
      readonly contraste: number;
      readonly minimo: number;
    }
  | {
      readonly tipo: 'colores_confundibles';
      readonly uno: NombreDeColorDeRango;
      readonly otro: NombreDeColorDeRango;
      readonly modo: ModoDeColor;
      readonly vision: VisionDeColor;
      readonly distancia: number;
      readonly minimo: number;
    };
