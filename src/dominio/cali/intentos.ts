/** De dónde viene un intento: solo el `'intento'` cuenta en la calibración (CALI-2.3, CALI-2.5, CALI-2.6). */
export type OrigenDelIntento = 'intento' | 'exploracion' | 'prepregunta' | 'reintento';

/** Los orígenes que piden confianza: todos menos el reintento. */
type OrigenConConfianza = Exclude<OrigenDelIntento, 'reintento'>;

interface DatosDelIntento {
  readonly item: string;
  readonly objetivo: string;
  /** Si acertó. */
  readonly correcta: boolean;
  /** Si lo hizo sin ayuda (la definición de MAST); la silueta de CALI-4 rellena con `correcta && sinAyuda`. */
  readonly sinAyuda: boolean;
  /** Si el ítem es un reservado (MAST-8): tiene su propia silueta y no tiene tarjeta. */
  readonly reservado: boolean;
  readonly fecha: Date;
}

/**
 * Un intento ya leído, con lo que necesitan las reglas de la calibración. Los intentos de los experimentos
 * (CALI-12, CALI-13) no se pasan. El reintento no pide confianza, así que no la lleva.
 */
export type IntentoDeCalibracion =
  | (DatosDelIntento & { readonly origen: OrigenConConfianza; readonly confianza: number })
  | (DatosDelIntento & { readonly origen: 'reintento' });

/** Un intento que cuenta en la calibración: es del ítem y declara su confianza, de 0 a 100. */
export type IntentoQueCuenta = DatosDelIntento & { readonly origen: 'intento'; readonly confianza: number };

/** Si el intento cuenta en la calibración (CALI-2.3, CALI-2.5, CALI-2.6). */
export function cuenta(intento: IntentoDeCalibracion): intento is IntentoQueCuenta {
  return intento.origen === 'intento';
}

/**
 * El último intento de cada ítem entre los que cuentan: el más reciente por `fecha`, que es el primero de
 * la última sesión en que se respondió el ítem, porque el reintento no cuenta (CALI-4). `intentos` llega en el
 * orden en que se hicieron: con la misma fecha gana el último de la lista, el más reciente. Los ítems salen en el
 * orden en que aparecen por primera vez en `intentos`.
 */
export function ultimoIntentoDeCadaItem(intentos: readonly IntentoDeCalibracion[]): IntentoQueCuenta[] {
  // Un `Map` conserva el orden en que se inserta cada clave por primera vez: al sustituir el valor de un
  // ítem ya visto, el ítem no cambia de sitio.
  const ultimos = new Map<string, IntentoQueCuenta>();
  for (const intento of intentos.filter(cuenta)) {
    const anterior = ultimos.get(intento.item);
    // Con la misma fecha manda el que viene después en la lista, que es el hecho más tarde.
    if (anterior === undefined || intento.fecha.getTime() >= anterior.fecha.getTime()) {
      ultimos.set(intento.item, intento);
    }
  }
  return [...ultimos.values()];
}

/** Los extremos de la escala en que la persona declara su confianza (`escala_confianza`), los dos incluidos. */
export interface EscalaDeConfianza {
  readonly minimo: number;
  readonly maximo: number;
  /** La unidad con que se enseña («%»), si el parámetro la lleva. */
  readonly unidad?: string;
}

/** Si la confianza es un número de la escala, los extremos incluidos (CALI-1.2). */
export function confianzaEnLaEscala(confianza: number, escala: EscalaDeConfianza): boolean {
  return confianza >= escala.minimo && confianza <= escala.maximo;
}
