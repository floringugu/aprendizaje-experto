import type { SiluetaDeCalibracion } from './siluetas.ts';
import { ETIQUETAS_DE_TARJETA, type TarjetasDeRetencion } from './tarjetas.ts';

/** Lo que enseña el paso 2 del bucle en la calibración (CALI-6): tarjetas o siluetas, nunca las dos. */
export interface PantallaDeCalibracion {
  /** Las tarjetas de un solo objetivo, o `undefined` si la pantalla enseña siluetas. */
  readonly tarjetas?: TarjetasDeRetencion;
  /** Vacías si la pantalla enseña tarjetas. */
  readonly siluetas: readonly SiluetaDeCalibracion[];
  /**
   * Todos los textos de la pantalla, en el orden en que salen: con tarjetas, el recuento y la etiqueta de cada
   * una; con siluetas, por cada una el título y, o el aviso, o la frecuencia y la frase. Son plantillas con los
   * datos: ninguno habla de cómo estudiar ni de la persona (CALI-6.2 a CALI-6.4).
   */
  readonly textos: readonly string[];
}

export interface EntradaDePantalla {
  /** Las tarjetas aún no enseñadas, de un objetivo cada una, en el orden en que toca enseñarlas (CALI-5.9). */
  readonly tarjetasPendientes: readonly TarjetasDeRetencion[];
  readonly siluetas: readonly SiluetaDeCalibracion[];
}

/**
 * La pantalla de calibración de un bucle (CALI-6.1): las tarjetas del primer objetivo pendiente y, si no hay
 * tarjetas, las siluetas, que esperan al siguiente bucle mientras queden tarjetas. Quien llama pasa solo las
 * tarjetas que no se han enseñado y apunta las que enseña: así salen una sola vez y de un objetivo por bucle
 * (CALI-5.9). Sin tarjetas ni siluetas, la pantalla está vacía.
 */
export function pantallaDeCalibracion(entrada: EntradaDePantalla): PantallaDeCalibracion {
  // Un solo objetivo por bucle: el primero pendiente (CALI-5.9). Si lo hay, las siluetas esperan (CALI-6.1).
  const [tarjetas] = entrada.tarjetasPendientes;
  if (tarjetas !== undefined) {
    const etiquetas = tarjetas.tarjetas.map((tarjeta) => ETIQUETAS_DE_TARJETA[tarjeta.estado]);
    return { tarjetas, siluetas: [], textos: [tarjetas.recuento, ...etiquetas] };
  }
  return { siluetas: entrada.siluetas, textos: entrada.siluetas.flatMap(textosDeLaSilueta) };
}

/** El título de la silueta y, o su aviso, o su frecuencia y su frase, sin nada más (CALI-6.2). */
function textosDeLaSilueta(silueta: SiluetaDeCalibracion): string[] {
  const { dibujo } = silueta;
  if (dibujo === undefined) return [silueta.titulo, silueta.texto];
  return [silueta.titulo, dibujo.frecuencia, dibujo.frase];
}
