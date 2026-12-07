/** De dónde viene una respuesta de la semana: solo las de un `'problema'` cuentan para el ajuste (@AYUD-5.6, @AYUD-8.12). */
export type OrigenDeRespuesta = 'problema' | 'exploracion' | 'prepregunta';

/** Una respuesta de la persona a un ítem del objetivo durante la semana. */
export interface RespuestaDeLaSemana {
  readonly correcta: boolean;
  readonly origen: OrigenDeRespuesta;
}

/** Lo que necesita el ajuste de la ayuda de un objetivo. */
export interface EntradaDeAjuste {
  /** Los pasos retirados ahora, de 0 a `pasosTotales`. */
  readonly pasosRetirados: number;
  /** Los pasos que tienen los ejemplos resueltos del objetivo. */
  readonly pasosTotales: number;
  /** Todas las respuestas de la semana a ítems del objetivo, cada una con su origen. */
  readonly respuestas: readonly RespuestaDeLaSemana[];
  /** `umbral_retirada_ayuda`, ya leído por quien llama. */
  readonly umbralRetiradaAyuda: number;
  /** `pasos_retirados_por_ajuste`, ya leído por quien llama. */
  readonly pasosRetiradosPorAjuste: number;
}

/**
 * El acierto en problemas de la semana, de 0 a 1: solo cuentan las respuestas de origen `'problema'`. `undefined` si no
 * hay ninguna, porque entonces no hay acierto que medir (@AYUD-2.5).
 */
export function aciertoEnProblemas(respuestas: readonly RespuestaDeLaSemana[]): number | undefined {
  const problemas = respuestas.filter((respuesta) => respuesta.origen === 'problema');
  if (problemas.length === 0) return undefined;
  return problemas.filter((respuesta) => respuesta.correcta).length / problemas.length;
}

/**
 * Los pasos retirados de un objetivo tras el bucle semanal (@AYUD-2.1 a 2.7). Con el acierto en problemas
 * de la semana igual o mayor que el umbral se retiran `pasosRetiradosPorAjuste` pasos más (se ocultan los
 * últimos, sin pasar de `pasosTotales`); por debajo se devuelven (sin bajar de 0). Sin problemas respondidos
 * no cambia. El intento de exploración y las prepreguntas no cuentan.
 * Si el resultado es igual a `pasosRetirados`, no hay cambio que registrar.
 */
export function ajustarPasosRetirados(entrada: EntradaDeAjuste): number {
  const { pasosRetirados, pasosTotales, umbralRetiradaAyuda, pasosRetiradosPorAjuste } = entrada;
  // Solo los problemas deciden: la exploración y las prepreguntas se descartan (@AYUD-5.6, @AYUD-8.12).
  const acierto = aciertoEnProblemas(entrada.respuestas);
  // Sin problemas no hay acierto que medir y no se divide entre 0 (@AYUD-2.5).
  if (acierto === undefined) return pasosRetirados;
  // Un acierto igual al umbral ya retira; el tope es la ayuda toda retirada (@AYUD-2.1, @AYUD-2.3).
  if (acierto >= umbralRetiradaAyuda) {
    return Math.min(pasosTotales, pasosRetirados + pasosRetiradosPorAjuste);
  }
  // Por debajo se devuelven pasos, sin bajar de la ayuda completa (@AYUD-2.2, @AYUD-2.4).
  return Math.max(0, pasosRetirados - pasosRetiradosPorAjuste);
}
