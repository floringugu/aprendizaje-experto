import type { Feedback } from '../../../aplicacion/comun/sesiones.ts';

// Las frases con que el feedback explica el fallo de un ítem numérico (RECU-5.9 a RECU-5.13). Va aparte para no alargar
// `pant-practica.ts`.

/** La escala del tanto por ciento. ESLint no admite números sueltos. */
const CIEN = Number('100');

type UnidadQueFalla = NonNullable<NonNullable<Feedback['numerico']>['unidad']>;

/** Cuando el valor está dentro del margen o no se lee, la unidad se explica sola; si no, junto al valor. */
const FRASE_DE_LA_UNIDAD: Readonly<Record<UnidadQueFalla, string>> = {
  distinta: 'La unidad no es la esperada.',
  falta: 'Falta la unidad.',
  sobra: 'Sobra la unidad.',
};

const FRASE_DEL_VALOR_Y_LA_UNIDAD: Readonly<Record<UnidadQueFalla, string>> = {
  distinta: 'El valor y la unidad no son los esperados.',
  falta: 'El valor no es el esperado y falta la unidad.',
  sobra: 'El valor no es el esperado y sobra la unidad.',
};

/** La frase de lo que falla, o `undefined` si ni el valor ni la unidad fallan. Un valor ilegible no mira la unidad. */
function fraseDeLoQueFalla(fallo: NonNullable<Feedback['numerico']>): string | undefined {
  const { valor, unidad } = fallo;
  if (valor === 'ilegible') {
    return 'No se entiende como un número.';
  }
  if (valor === 'distinto') {
    return unidad === undefined ? 'El valor no es el esperado.' : FRASE_DEL_VALOR_Y_LA_UNIDAD[unidad];
  }
  return unidad === undefined ? undefined : FRASE_DE_LA_UNIDAD[unidad];
}

/**
 * «Se acepta un margen del 1 % sobre «9,81 m/s²».», o `undefined` con margen 0 o negativo. El margen va en tanto por
 * ciento con dos decimales: se multiplica por cien dos veces y se divide una, y `Math.round` quita el error de
 * coma flotante de 0,07 × 100 = 7,000000000000001.
 */
function fraseDelMargen(margen: number, respuestaCorrecta: string): string | undefined {
  if (margen <= 0) {
    return undefined;
  }
  const porCiento = String(Math.round(margen * CIEN * CIEN) / CIEN).replace('.', ',');
  return `Se acepta un margen del ${porCiento} % sobre «${respuestaCorrecta}».`;
}

/**
 * Las frases que explican el fallo de un ítem numérico (RECU-5.9 a RECU-5.13), en este orden:
 * - lo que falla, en una frase: «El valor no es el esperado.», «La unidad no es la esperada.», «El valor y la
 *   unidad no son los esperados.», «Falta la unidad.», «Sobra la unidad.», «El valor no es el esperado y falta
 *   la unidad.», «El valor no es el esperado y sobra la unidad.»; con el valor `ilegible`, «No se entiende como
 *   un número.»;
 * - con `margen` mayor que 0: «Se acepta un margen del <margen> % sobre «<respuestaCorrecta>».», con el margen en
 *   tanto por ciento redondeado a dos decimales, coma decimal y sin ceros de sobra (0,01 → «1 %», 0,005 → «0,5 %»,
 *   0,07 → «7 %», aunque 0,07 × 100 no dé 7 exacto); con margen 0 no sale;
 * - con `formato`: el texto de `formato` tal cual.
 * Sin escapar: lo escapa quien las pone en el HTML.
 */
export function frasesDelFalloNumerico(
  fallo: NonNullable<Feedback['numerico']>,
  respuestaCorrecta: string,
): readonly string[] {
  return [
    fraseDeLoQueFalla(fallo),
    fallo.margen === undefined ? undefined : fraseDelMargen(fallo.margen, respuestaCorrecta),
    fallo.formato,
  ].filter((frase): frase is string => frase !== undefined);
}
