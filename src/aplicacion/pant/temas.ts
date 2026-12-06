import type { Resultado } from '../comun/resultado.ts';

// Los temas de la interfaz (PANT-4 a PANT-8): el selector de los cuatro temas base, el editor de temas personales con su
// vista previa, la comprobación del contraste, el fichero que se exporta y se importa, y borrar y renombrar. Los colores salen
// como datos, sin HTML: el modelo de cada pantalla lleva el tema elegido (`TemaVisible`) y el servidor lo pinta en las
// variables del CSS (`docs/areas/PANT.md`, «Cómo se prueban las pantallas»). No hay estado en el editor: el borrador lo lleva
// quien lo edita (el formulario) y cada cambio se revisa con `revisarTemaPersonal`.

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

/**
 * Un tema con sus colores ya resueltos, en claro y en oscuro. No lleva la fuente, los tamaños ni las formas: un tema solo cambia
 * los colores (PANT-4.3), y lo demás es del CSS común.
 */
export interface TemaVisible {
  readonly nombre: string;
  /** El tema de fábrica del que parte; en un tema base, él mismo. De él salen el acierto y el fallo de un tema personal (PANT-5.6). */
  readonly base: NombreDeTemaBase;
  readonly personal: boolean;
  readonly colores: ColoresDelTema;
}

/** Un tema del selector, con lo que se puede hacer con él en Ajustes. Los temas base no se borran ni se renombran (PANT-8.5). */
export interface OpcionDeTema extends TemaVisible {
  readonly puedeBorrarse: boolean;
  readonly puedeRenombrarse: boolean;
}

/** El selector de tema de Ajustes: los cuatro temas base y, detrás, los personales en el orden en que se guardaron. */
export interface SelectorDeTema {
  readonly opciones: readonly OpcionDeTema[];
  /** El nombre del tema elegido; Base en una instalación nueva (PANT-4.2). */
  readonly elegido: string;
}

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

/** El editor de un tema personal, con el borrador del que parte. */
export interface EditorDeTema {
  readonly borrador: BorradorDeTema;
  readonly camposEditables: readonly CampoEditable[];
  /** Los modos de la vista previa, entre los que cambia su interruptor (PANT-5.3). */
  readonly modosDeLaVistaPrevia: readonly ModoDeColor[];
  /** Salir del editor sin guardar descarta sin preguntar (PANT-5.4). */
  readonly pideConfirmarAlSalir: false;
}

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

/** La vista previa y la comprobación de un borrador, en cada cambio del editor. */
export interface RevisionDeTema {
  /** El tema como quedaría, en claro y en oscuro: el botón principal lleva el acento del borrador (PANT-5.3). */
  readonly vistaPrevia: TemaVisible;
  readonly avisos: readonly AvisoDeTema[];
  /** Un color por cada texto que no llega al contraste mínimo sobre su bloque; solo en el editor, nunca al importar (PANT-7.5). */
  readonly propuestas: readonly PropuestaDeColor[];
  /** Si el editor deja guardar el tema: no tiene ningún aviso. */
  readonly puedeGuardarse: boolean;
}

/** El fichero de un tema personal (`docs/areas/PANT.md`, «El fichero de un tema»). */
export interface FicheroDeTema {
  /** El nombre con el que el navegador lo descarga; no es el del tema, que va dentro. */
  readonly nombreDeFichero: string;
  readonly bytes: Uint8Array;
}

/** Lo que lleva un fichero de tema que se ha podido leer: el nombre que propone y el borrador, sin guardar nada. */
export interface TemaLeido {
  readonly nombre: string;
  readonly borrador: BorradorDeTema;
}

/**
 * Por qué se rechaza una petición de los temas, en `causa`:
 * - `sin_nombre`: el nombre está vacío (PANT-5.8, PANT-8.9).
 * - `nombre_repetido`: ya hay un tema, de fábrica o personal, con ese nombre (PANT-5.9, PANT-7.8, PANT-8.4).
 * - `maximo_de_temas`: ya hay `maximo_temas_personales` temas personales (PANT-8.6, PANT-8.7).
 * - `no_se_lee`: el tema no pasa la comprobación (PANT-6.5, PANT-6.6).
 * - `tema_no_encontrado`: no hay ningún tema personal con ese nombre.
 * - `tema_base`: se pide borrar o renombrar un tema de fábrica (PANT-8.5).
 * - `fichero_no_valido`: el fichero no es solo un tema de colores (PANT-7.4).
 * - `fichero_demasiado_grande`: pasa de `tamano_maximo_fichero_tema_bytes` (PANT-7.9).
 */
export type CausaDeTemas =
  | 'sin_nombre'
  | 'nombre_repetido'
  | 'maximo_de_temas'
  | 'no_se_lee'
  | 'tema_no_encontrado'
  | 'tema_base'
  | 'fichero_no_valido'
  | 'fichero_demasiado_grande';

/** Lo que devuelve la lectura de un fichero: como un `Resultado`, y si rechaza por `no_se_lee`, con lo que falla y sin proponer colores. */
export type LecturaDeFichero =
  | { readonly ok: true; readonly valor: TemaLeido }
  | {
      readonly ok: false;
      readonly motivo: string;
      readonly causa: CausaDeTemas;
      /** Lo que no pasa la comprobación; vacío si el rechazo no es `no_se_lee`. */
      readonly avisos: readonly AvisoDeTema[];
    };

export interface CasosDeTemas {
  /**
   * Elige un tema, de fábrica o personal, y lo guarda con las preferencias; el modo (`cambiarPreferencias`) no cambia
   * (PANT-4.3, PANT-4.4, PANT-4.5). Rechaza con `tema_no_encontrado` el que no está en el selector.
   */
  elegirTema(peticion: { readonly nombre: string }): Resultado<TemaVisible>;
  /** El editor de un tema personal nuevo, con los colores del tema base del que parte (PANT-5.1). No guarda nada. */
  empezarTemaPersonal(peticion: { readonly base: NombreDeTemaBase }): Resultado<EditorDeTema>;
  /** El editor de un tema personal ya guardado, con sus colores. Rechaza con `tema_no_encontrado`. */
  editarTemaPersonal(peticion: { readonly nombre: string }): Resultado<EditorDeTema>;
  /**
   * La vista previa y la comprobación de un borrador, sin guardar nada. Rechaza con `campo` el color que no es `#rrggbb` y el
   * tema base que no existe.
   */
  revisarTemaPersonal(borrador: BorradorDeTema): Resultado<RevisionDeTema>;
  /**
   * Guarda un tema personal: un editor nuevo, o `reemplaza` con el nombre del tema que se edita. Rechaza, sin guardar nada y en
   * este orden, con `sin_nombre`, `nombre_repetido` (el de otro tema, no el del que se reemplaza), `maximo_de_temas` (solo si es
   * nuevo) y `no_se_lee` (PANT-5.8, PANT-5.9, PANT-6.5, PANT-6.6, PANT-8.6).
   */
  guardarTemaPersonal(peticion: {
    readonly nombre: string;
    readonly borrador: BorradorDeTema;
    readonly reemplaza?: string | undefined;
  }): Resultado<TemaVisible>;
  /** Cambia el nombre de un tema personal sin tocar sus colores. Rechaza con `sin_nombre`, `nombre_repetido`, `tema_base` y `tema_no_encontrado` (PANT-8.3, PANT-8.4, PANT-8.9). */
  renombrarTemaPersonal(peticion: { readonly nombre: string; readonly nuevoNombre: string }): Resultado<TemaVisible>;
  /**
   * Borra un tema personal; si era el elegido, vuelve Base y el modo no cambia. Devuelve el selector que queda. Rechaza con
   * `tema_base` y `tema_no_encontrado` (PANT-8.1, PANT-8.2).
   */
  borrarTemaPersonal(peticion: { readonly nombre: string }): Resultado<SelectorDeTema>;
  /** El fichero de un tema personal. Rechaza con `tema_no_encontrado` y `tema_base` (PANT-7.1). */
  exportarTemaPersonal(peticion: { readonly nombre: string }): Resultado<FicheroDeTema>;
  /**
   * Lee un fichero de tema sin guardar nada: la persona puede cambiar el nombre y pasa el borrador a `guardarTemaPersonal`
   * (PANT-7.2, PANT-7.6). Rechaza, en este orden, con `fichero_demasiado_grande`, `fichero_no_valido`, `maximo_de_temas` y
   * `no_se_lee`, esta con los avisos y sin proponer ningún color (PANT-7.4, PANT-7.5, PANT-7.9, PANT-8.7).
   */
  leerFicheroDeTema(peticion: { readonly bytes: Uint8Array }): LecturaDeFichero;
}
