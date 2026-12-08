import { parametroNumerico } from '../comun/parametros.ts';
import type { ParametrosJson } from '../comun/puertos.ts';
import { aceptar, rechazarElCampo, type Resultado } from '../comun/resultado.ts';

// Los trozos de páginas de un PDF que se redactan por separado (MATE-2.19 a 2.36): qué trozo vale, cómo se junta lo
// redactado y cuál se propone después. Es lógica pura, sin ficheros ni IA; las páginas se cuentan desde 1.

const PARAMETRO_MAXIMO = 'maximo_paginas_por_borrador';

/** Un trozo de páginas, las dos incluidas: las páginas `desde` a `hasta` del documento entero. */
export interface TrozoDePaginas {
  readonly desde: number;
  readonly hasta: number;
}

/**
 * Las páginas que la IA lee de una vez (`maximo_paginas_por_borrador`). Lanza si el parámetro falta, no es un número
 * o no es un entero de 1 o más: es un error de configuración, no de la persona.
 */
export function maximoDePaginas(parametros: ParametrosJson): number {
  const maximo = parametroNumerico(parametros, PARAMETRO_MAXIMO);
  if (!Number.isInteger(maximo) || maximo < 1) {
    throw new Error(`El parámetro «${PARAMETRO_MAXIMO}» de config/parametros/ no es un entero de 1 o más`);
  }
  return maximo;
}

/**
 * El trozo que se redacta de un PDF de `total` páginas, o el rechazo con el `motivo` que ve la persona. Sin `desde` ni
 * `hasta` (la persona no eligió páginas) vale el documento entero si tiene `maximo` páginas o menos (@MATE-2.19); con
 * más, rechaza con `campo` `desde`: hay que elegir. Con solo uno de los dos, rechaza con `campo` el que falta.
 * Con los dos, comprueba por este orden y rechaza con el primer fallo (@MATE-2.21, @MATE-2.36):
 * 1. **Fuera del documento.** Un número que no es entero, menor que 1 o mayor que `total`: `campo` `desde` o `hasta`, el
 *    que falle, y «el documento va de la página 1 a la <total>».
 * 2. **Al revés.** `desde` mayor que `hasta`: `campo` `desde` y ««desde» es mayor que «hasta»».
 * 3. **Demasiado largo.** Más de `maximo` páginas: `campo` `hasta` y «el máximo es de <maximo> páginas por borrador».
 * Cada `motivo` es una frase que contiene ese texto, tal cual.
 */
export function trozoARedactar(
  elegido: { readonly desde?: number; readonly hasta?: number },
  total: number,
  maximo: number,
): Resultado<TrozoDePaginas> {
  const { desde, hasta } = elegido;
  if (desde === undefined || hasta === undefined) {
    return trozoSinElegir(elegido, total, maximo);
  }
  const rechazo = rechazoDelTrozo({ desde, hasta }, total, maximo);
  return rechazo ?? aceptar({ desde, hasta });
}

/** Los casos en que falta `desde`, `hasta` o los dos. */
function trozoSinElegir(
  { desde, hasta }: { readonly desde?: number; readonly hasta?: number },
  total: number,
  maximo: number,
): Resultado<TrozoDePaginas> {
  if (desde !== undefined || hasta !== undefined) {
    return rechazarElCampo(desde === undefined ? 'desde' : 'hasta', 'Faltan las páginas: escribe «desde» y «hasta».');
  }
  if (total > maximo) {
    return rechazarElCampo(
      'desde',
      `El documento tiene ${String(total)} páginas y el máximo es de ${String(maximo)} por borrador: elige las páginas «desde» y «hasta».`,
    );
  }
  return aceptar({ desde: 1, hasta: total });
}

function estaEnElDocumento(pagina: number, total: number): boolean {
  return Number.isInteger(pagina) && pagina >= 1 && pagina <= total;
}

/** El primer fallo de un trozo con sus dos números, o `undefined` si vale (los tres pasos de `trozoARedactar`). */
function rechazoDelTrozo(trozo: TrozoDePaginas, total: number, maximo: number): Resultado<never> | undefined {
  const { desde, hasta } = trozo;
  if (!estaEnElDocumento(desde, total) || !estaEnElDocumento(hasta, total)) {
    const campo = estaEnElDocumento(desde, total) ? 'hasta' : 'desde';
    return rechazarElCampo(
      campo,
      `No es un trozo del documento: el documento va de la página 1 a la ${String(total)}.`,
    );
  }
  if (desde > hasta) {
    return rechazarElCampo('desde', 'No es un trozo: «desde» es mayor que «hasta».');
  }
  if (hasta - desde + 1 > maximo) {
    return rechazarElCampo('hasta', `Son demasiadas páginas: el máximo es de ${String(maximo)} páginas por borrador.`);
  }
  return undefined;
}

/**
 * Lo redactado con un trozo más: los trozos que se tocan o se solapan se juntan en uno (1–20 y 21–40 son 1–40; 1–20 y
 * 10–30, 1–30) y el resultado va en orden de páginas (@MATE-2.25). No cambia `redactados`.
 */
export function juntarTrozos(redactados: readonly TrozoDePaginas[], nuevo: TrozoDePaginas): readonly TrozoDePaginas[] {
  const ordenados = [...redactados, nuevo].sort((a, b) => a.desde - b.desde);
  const juntos: TrozoDePaginas[] = [];
  for (const trozo of ordenados) {
    const ultimo = juntos.at(-1);
    if (ultimo !== undefined && trozo.desde <= ultimo.hasta + 1) {
      juntos[juntos.length - 1] = { desde: ultimo.desde, hasta: Math.max(ultimo.hasta, trozo.hasta) };
    } else {
      juntos.push(trozo);
    }
  }
  return juntos;
}

/** Lo redactado como lo dice Material: «1–20, 41–50» (rayita corta entre las páginas, coma y espacio entre trozos). */
export function redactadoEnTexto(redactados: readonly TrozoDePaginas[]): string {
  return redactados.map(({ desde, hasta }) => `${String(desde)}–${String(hasta)}`).join(', ');
}

/**
 * El trozo que Material propone después de lo `redactado` (trozos ya juntos y en orden) en un PDF de `total` páginas
 * (decisión 4 de specs-paginas-redactar y sus dudas respondidas):
 * - Empieza en la primera página sin redactar y llega hasta `maximo` páginas, sin pasar de `total` ni de donde empieza
 *   el siguiente trozo ya redactado: con 1–20 y 31–50 redactadas, propone 21–30 (@MATE-2.26).
 * - Con todo el documento redactado, vuelve a proponer 1 a `maximo` (sin pasar de `total`), como al añadirlo otra vez.
 */
export function trozoPropuesto(redactados: readonly TrozoDePaginas[], total: number, maximo: number): TrozoDePaginas {
  const primeraSinRedactar = primeraPaginaSinRedactar(redactados, total);
  if (primeraSinRedactar === undefined) {
    return { desde: 1, hasta: Math.min(total, maximo) };
  }
  const siguiente = redactados.find((trozo) => trozo.desde > primeraSinRedactar);
  const tope = siguiente === undefined ? total : siguiente.desde - 1;
  return { desde: primeraSinRedactar, hasta: Math.min(tope, primeraSinRedactar + maximo - 1) };
}

function primeraPaginaSinRedactar(redactados: readonly TrozoDePaginas[], total: number): number | undefined {
  let pagina = 1;
  for (const trozo of redactados) {
    if (trozo.desde > pagina) {
      break;
    }
    pagina = Math.max(pagina, trozo.hasta + 1);
  }
  return pagina > total ? undefined : pagina;
}

/**
 * El texto de las páginas `desde` a `hasta` de un documento, para la IA: delante de cada página, «--- Página N ---» con
 * N el número en el documento entero (no en el trozo) y su texto en la línea siguiente; las páginas, separadas por una
 * línea en blanco (@MATE-2.20, @MATE-2.22). `paginas` es el texto de cada página del documento, desde la 1.
 */
export function textoDeLasPaginas(paginas: readonly string[], trozo: TrozoDePaginas): string {
  return paginas
    .slice(trozo.desde - 1, trozo.hasta)
    .map((texto, posicion) => `--- Página ${String(trozo.desde + posicion)} ---\n${texto}`)
    .join('\n\n');
}
