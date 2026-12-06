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
 * la última sesión en que se respondió el ítem, porque el reintento no cuenta (CALI-4). Con la misma fecha
 * gana el primero de la lista. Los ítems salen en el orden en que aparecen por primera vez en `intentos`.
 */
export function ultimoIntentoDeCadaItem(intentos: readonly IntentoDeCalibracion[]): IntentoQueCuenta[] {
  // Un `Map` conserva el orden en que se inserta cada clave por primera vez: al sustituir el valor de un
  // ítem ya visto, el ítem no cambia de sitio.
  const ultimos = new Map<string, IntentoQueCuenta>();
  for (const intento of intentos.filter(cuenta)) {
    const anterior = ultimos.get(intento.item);
    // Estrictamente posterior: con la misma fecha se queda el que vino antes en la lista.
    if (anterior === undefined || intento.fecha.getTime() > anterior.fecha.getTime()) {
      ultimos.set(intento.item, intento);
    }
  }
  return [...ultimos.values()];
}
