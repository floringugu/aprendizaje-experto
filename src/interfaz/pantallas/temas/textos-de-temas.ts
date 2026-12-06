import type { AvisoDeTema, ModoDeColor, NombreDeColor, VisionDeColor } from '../../../aplicacion/pant/temas.ts';
import { CENTESIMAS_POR_UNIDAD } from '../../../dominio/comun/unidades.ts';

// Las frases de la comprobación de un tema (PANT-6) que ve la persona en el editor. La aplicación da los avisos como datos
// (qué colores, en qué modo, con qué número); la frase es de la interfaz.

/** Un `Record` y no un `switch`: el compilador avisa si un color nuevo se queda sin su nombre. */
const ETIQUETAS_DE_COLOR: Readonly<Record<NombreDeColor, string>> = {
  papel: 'el fondo',
  superficie: 'las tarjetas',
  tinta: 'el texto',
  'tinta-suave': 'el texto suave',
  linea: 'el borde',
  'linea-suave': 'el borde suave',
  'bloque-melocoton': 'el bloque melocotón',
  'bloque-menta': 'el bloque menta',
  'bloque-cielo': 'el bloque cielo',
  'bloque-limon': 'el bloque limón',
  elegida: 'la opción elegida',
  'elegida-tinta': 'el texto de la opción elegida',
  boton: 'el botón principal',
  'boton-texto': 'el texto del botón principal',
  'boton-pulsado': 'el botón principal pulsado',
  'pestana-activa': 'la pestaña activa',
  'pestana-activa-tinta': 'el texto de la pestaña activa',
  pista: 'la pista de la confianza',
  'pista-borde': 'el borde de la pista de la confianza',
  acierto: 'el acierto',
  'acierto-tinta': 'el texto del acierto',
  fallo: 'el fallo',
  'fallo-tinta': 'el texto del fallo',
  error: 'el mensaje de error',
  foco: 'el foco',
};

const FRASES_DE_MODO: Readonly<Record<ModoDeColor, string>> = {
  claro: 'el modo claro',
  oscuro: 'el modo oscuro',
};

const FRASES_DE_VISION: Readonly<Record<VisionDeColor, string>> = {
  normal: 'visión normal',
  deuteranopia: 'deuteranopia',
  protanopia: 'protanopia',
};

/** Los decimales de las cifras de un aviso: dos, que son los ceros de 100 (`CENTESIMAS_POR_UNIDAD`). */
const DECIMALES_DE_UN_AVISO = Math.log10(CENTESIMAS_POR_UNIDAD);

/** Una cifra con dos decimales y coma decimal, como se escribe en español: `3,20`. */
function cifra(numero: number): string {
  return numero.toFixed(DECIMALES_DE_UN_AVISO).replace('.', ',');
}

/** «el contraste es 3,20 y el mínimo, 4,50», o «la distancia es …»: lo que dice la frase de lo medido. */
function medida(magnitud: 'contraste' | 'distancia', medido: number, minimo: number): string {
  const articulo = magnitud === 'contraste' ? 'el' : 'la';
  return `${articulo} ${magnitud} es ${cifra(medido)} y el mínimo, ${cifra(minimo)}`;
}

/** La frase del aviso, todavía con la primera letra en minúscula (viene del nombre de un color). */
function fraseDelAviso(aviso: AvisoDeTema): string {
  const modo = FRASES_DE_MODO[aviso.modo];
  switch (aviso.tipo) {
    case 'contraste_de_texto':
      return `${etiquetaDelColor(aviso.texto)} sobre ${etiquetaDelColor(aviso.fondo)} se lee mal en ${modo}: ${medida('contraste', aviso.contraste, aviso.minimo)}.`;
    case 'contraste_de_control':
      return `${etiquetaDelColor(aviso.elemento)} sobre ${etiquetaDelColor(aviso.fondo)} casi no se ve en ${modo}: ${medida('contraste', aviso.contraste, aviso.minimo)}.`;
    case 'colores_confundibles':
      return `${etiquetaDelColor(aviso.uno)} y ${etiquetaDelColor(aviso.otro)} se confunden en ${modo} con ${FRASES_DE_VISION[aviso.vision]}: ${medida('distancia', aviso.distancia, aviso.minimo)}.`;
  }
}

/**
 * Cómo se llama un color de un tema para una persona, con su artículo y en minúsculas, para que quepa en una frase:
 * `papel` «el fondo», `superficie` «las tarjetas», `tinta` «el texto», `tinta-suave` «el texto suave», `linea` «el borde»,
 * `linea-suave` «el borde suave», `bloque-melocoton|menta|cielo|limon` «el bloque melocotón|menta|cielo|limón», `elegida`
 * «la opción elegida», `elegida-tinta` «el texto de la opción elegida», `boton` «el botón principal», `boton-texto` «el texto
 * del botón principal», `boton-pulsado` «el botón principal pulsado», `pestana-activa` «la pestaña activa»,
 * `pestana-activa-tinta` «el texto de la pestaña activa», `pista` «la pista de la confianza», `pista-borde` «el borde de la
 * pista de la confianza», `acierto` «el acierto», `acierto-tinta` «el texto del acierto», `fallo` «el fallo», `fallo-tinta`
 * «el texto del fallo», `error` «el mensaje de error», `foco` «el foco».
 */
export function etiquetaDelColor(color: NombreDeColor): string {
  return ETIQUETAS_DE_COLOR[color];
}

/**
 * La frase de un aviso, que dice QUÉ texto o color falla y EN QUÉ modo («en el modo claro» / «en el modo oscuro»), con los
 * números con coma decimal y dos decimales, y sin escapar (la escapa quien la pinta):
 * - `contraste_de_texto`: «<Texto> sobre <fondo> se lee mal en el modo oscuro: el contraste es 3,20 y el mínimo, 4,50.»
 * - `contraste_de_control`: «<Elemento> sobre <fondo> casi no se ve en el modo claro: el contraste es 2,10 y el mínimo, 3,00.»
 * - `colores_confundibles`: «<Uno> y <otro> se confunden en el modo claro con <visión>: la distancia es 5,00 y el mínimo, 8,00.»
 *   con la visión como «visión normal», «deuteranopia» o «protanopia».
 * La primera letra de la frase va en mayúscula; los nombres de los colores son los de `etiquetaDelColor`.
 */
export function textoDelAviso(aviso: AvisoDeTema): string {
  const frase = fraseDelAviso(aviso);
  return frase.charAt(0).toUpperCase() + frase.slice(1);
}
