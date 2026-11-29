import { defineParameterType } from '@cucumber/cucumber';

// Tipos de parámetro de los pasos de las tarjetas (CALI-5): cómo dice un escenario lo que la persona respondió.

const PORCENTAJE = 100;

// «I1 tenía una confianza del 85 %»: lo que dice un escenario de un ítem con nombre.
export interface ItemConConfianza {
  readonly item: string;
  readonly confianza: number;
}

defineParameterType({
  name: 'item_con_confianza',
  regexp: /([A-Z]\d+) tenía una confianza del (\d+(?:,\d+)?) %/,
  transformer: (item: string, confianza: string): ItemConConfianza => ({
    item,
    confianza: Math.round(Number(confianza.replace(',', '.'))),
  }),
});

/** «6 de los 12»: cuántos de un grupo de ítems se aciertan en la prueba. */
export interface AciertosDeTotal {
  readonly aciertos: number;
  readonly total: number;
}

defineParameterType({
  name: 'aciertos_de_total',
  regexp: /(\d+) de los (\d+)/,
  transformer: (aciertos: string, total: string): AciertosDeTotal => ({
    aciertos: Number(aciertos),
    total: Number(total),
  }),
});

/** La confianza de una fracción («85 %» → 0,85) en puntos, que es como la guardan los intentos. */
export function enPuntos(fraccion: number): number {
  return Math.round(fraccion * PORCENTAJE);
}


/** «6 «sigue en pie»»: cuántas tarjetas hay con esa etiqueta. */
export interface CuentaDeEtiqueta {
  readonly cantidad: number;
  readonly etiqueta: string;
}

defineParameterType({
  name: 'cuenta_de_etiqueta',
  regexp: /(\d+) «([^»]*)»/,
  transformer: (cantidad: string, etiqueta: string): CuentaDeEtiqueta => ({ cantidad: Number(cantidad), etiqueta }),
});
