import { type IntentoDeCalibracion, ultimoIntentoDeCadaItem } from './intentos.ts';

export type EstadoDeLaTarjeta = 'sigue_en_pie' | 'fallada_en_la_prueba';

/** Cómo llaman las tarjetas a sus dos estados (CALI-5): es texto que ve la persona. */
export const ETIQUETAS_DE_TARJETA: Readonly<Record<EstadoDeLaTarjeta, string>> = {
  sigue_en_pie: 'sigue en pie',
  fallada_en_la_prueba: 'fallada en la prueba',
};

/** Un ítem dado por seguro antes de la prueba de retención. */
export interface TarjetaDeRetencion {
  readonly item: string;
  readonly estado: EstadoDeLaTarjeta;
  /** La que declaró en su último intento antes de la prueba: es lo que enseña la tarjeta abierta (CALI-5.6). */
  readonly confianza: number;
}

/** Las tarjetas de la prueba de retención de un objetivo. */
export interface TarjetasDeRetencion {
  readonly objetivo: string;
  readonly tarjetas: readonly TarjetaDeRetencion[];
  /** «Siguen en pie 6 de 12». */
  readonly recuento: string;
}

/** Un intento hecho en la prueba de retención, uno por ítem. */
export interface IntentoDePrueba {
  readonly item: string;
  readonly correcta: boolean;
  readonly reservado: boolean;
  readonly fecha: Date;
}

export interface EntradaDeTarjetas {
  readonly objetivo: string;
  /** La semana de la prueba que se hizo desde el último bucle. */
  readonly semana: number;
  /** `retencion_diferida_semanas`, ya leído por quien llama. */
  readonly semanasDeRetencion: readonly number[];
  readonly prueba: readonly IntentoDePrueba[];
  /** Los intentos del objetivo, de los que solo cuentan los anteriores a cada intento de la prueba. */
  readonly previos: readonly IntentoDeCalibracion[];
  /** `confianza_alta_minima`, ya leído por quien llama. */
  readonly confianzaAltaMinima: number;
  /** `minimo_items_calibracion_visual`, ya leído por quien llama. */
  readonly minimoItems: number;
}

/**
 * Las tarjetas de la pantalla 2 (CALI-5). Solo la prueba de la última semana configurada las da (CALI-5.8).
 * Hay una por cada ítem no reservado de la prueba (CALI-5.5) cuyo último intento que cuenta antes de ella
 * tuvo una confianza igual o mayor que `confianzaAltaMinima` (CALI-5.2 a CALI-5.4, CALI-5.10): «sigue en pie»
 * si la prueba lo acertó (`correcta`), «fallada en la prueba» si no. Con menos tarjetas que `minimoItems`
 * no se enseña ninguna (CALI-5.7) y el resultado es `undefined`.
 */
export function tarjetasDeRetencion(entrada: EntradaDeTarjetas): TarjetasDeRetencion | undefined {
  // Solo la última semana configurada da tarjetas, y la última es la mayor, esté o no la lista ordenada (CALI-5.8).
  if (entrada.semana !== Math.max(...entrada.semanasDeRetencion)) return undefined;
  const tarjetas = entrada.prueba.flatMap((intento) => {
    const tarjeta = tarjetaDelIntento(intento, entrada);
    return tarjeta === undefined ? [] : [tarjeta];
  });
  // Con menos tarjetas que el mínimo no se enseña ninguna (CALI-5.7): con exactamente el mínimo, sí.
  if (tarjetas.length < entrada.minimoItems) return undefined;
  const siguenEnPie = tarjetas.filter((tarjeta) => tarjeta.estado === 'sigue_en_pie').length;
  return {
    objetivo: entrada.objetivo,
    tarjetas,
    recuento: `Siguen en pie ${String(siguenEnPie)} de ${String(tarjetas.length)}`,
  };
}

/** La tarjeta de un intento de la prueba, o `undefined` si el ítem no se dio por seguro (CALI-5.2 a CALI-5.5). */
function tarjetaDelIntento(intento: IntentoDePrueba, entrada: EntradaDeTarjetas): TarjetaDeRetencion | undefined {
  // Los reservados se presentan una sola vez y no tienen tarjeta (CALI-5.5).
  if (intento.reservado) return undefined;
  const confianza = confianzaAntesDeLaPrueba(intento, entrada.previos);
  // «Seguro» es igual o mayor que el mínimo, no solo mayor (CALI-5.2).
  if (confianza === undefined || confianza < entrada.confianzaAltaMinima) return undefined;
  return { item: intento.item, estado: intento.correcta ? 'sigue_en_pie' : 'fallada_en_la_prueba', confianza };
}

/**
 * La confianza del último intento del ítem anterior a su intento de la prueba (CALI-5.4), o `undefined` si no
 * hay ninguno. `ultimoIntentoDeCadaItem` deja fuera la exploración, las prepreguntas y los reintentos (CALI-5.5,
 * CALI-5.10). Un intento hecho a la vez que la prueba o después de ella no es «antes».
 */
function confianzaAntesDeLaPrueba(
  intento: IntentoDePrueba,
  previos: readonly IntentoDeCalibracion[],
): number | undefined {
  const anteriores = previos.filter(
    (previo) => previo.item === intento.item && previo.fecha.getTime() < intento.fecha.getTime(),
  );
  return ultimoIntentoDeCadaItem(anteriores)[0]?.confianza;
}
