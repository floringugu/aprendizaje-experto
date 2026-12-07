// El nombre y el icono de un objetivo (MATE-10): qué vale como nombre, qué vale como icono y cómo se completa la
// lista de iconos sugeridos. Lógica pura: no lee configuración; quien llama pasa las reglas que lee de
// `config/parametros/longitud_maxima_nombre_objetivo.json` y `catalogo_iconos_objetivo.json`.

/** Un icono del catálogo: su id, el que la IA elige y la aplicación guarda, y el tema que la petición le cuenta a la IA. */
export interface IconoDelCatalogo {
  readonly id: string;
  readonly tema: string;
}

/** Un ámbito del catálogo con sus iconos, en su orden. */
export interface AmbitoDeIconos {
  readonly ambito: string;
  readonly iconos: readonly IconoDelCatalogo[];
}

/** El catálogo fijo: los ámbitos en su orden. El último («Tema general») es el de respaldo. */
export type CatalogoDeIconos = readonly AmbitoDeIconos[];

/** El icono que se enseña si un objetivo no tiene ninguno (PANT-14.2). */
export const ICONO_DE_RESPALDO = 'tema-general';

// Pendiente de la duda 1 del ticket `mate-iconos-datos`: cuántos sugeridos lleva un objetivo (11) no está en
// `config/parametros/` y el lint no deja un número suelto en src/. Hasta que se resuelva, `iconosSugeridos` recibe la
// cantidad como parámetro `cuantos`.

/** Lo que fija la configuración: el largo máximo del nombre y el catálogo. */
export interface ReglasDeNombre {
  readonly maximo: number;
  readonly catalogo: CatalogoDeIconos;
}

/**
 * Por qué no vale un nombre o un icono. `falta` es la propiedad, `nombre` o `icono`; sin `motivo` es que no está («le
 * falta el nombre»). Con `motivo` está pero no vale, y `motivo` es la frase para la persona, empezando por «su»: «su
 * nombre pasa de 30 caracteres», «su icono no está en el catálogo» (MATE-10.2, 10.10).
 */
export interface FalloDeNombre {
  readonly falta: 'nombre' | 'icono';
  readonly motivo?: string;
}

/**
 * El nombre sin los espacios del principio y del final: así se guarda y así se cuenta (MATE-10.1). Un valor que no
 * es texto da `undefined`.
 */
export function nombreLimpio(nombre: unknown): string | undefined {
  throw new Error('Sin implementar');
}

/**
 * El primer fallo del par, mirando antes el nombre que el icono, o `undefined` si valen los dos.
 * - Nombre: tiene que ser un texto que, limpio, no esté vacío (si no, `falta` sin `motivo`) y que no pase de
 *   `reglas.maximo` caracteres, contados como puntos de código y no como unidades UTF-16.
 * - Icono: tiene que ser un texto (si no, `falta` sin `motivo`) que sea el `id` de un icono del catálogo; un SVG o
 *   cualquier otro texto no vale.
 * El motivo del nombre largo lleva el máximo configurado: «su nombre pasa de 30 caracteres».
 */
export function fallaNombreEIcono(nombre: unknown, icono: unknown, reglas: ReglasDeNombre): FalloDeNombre | undefined {
  throw new Error('Sin implementar');
}

/**
 * Los `cuantos` (11) iconos sugeridos de un objetivo con `icono` (que ya vale), a partir de lo que dijo la IA (MATE-10.16):
 * 1. De `dicho` se quita lo que no es un id del catálogo, lo que se repite (se queda el primero) y el propio `icono`.
 * 2. Si quedan menos de `cuantos`, se completa con los demás iconos del ámbito del elegido en el orden del catálogo y después
 *    con los de los otros ámbitos, también en su orden, sin repetir ninguno ni poner el elegido.
 * 3. Si quedan más, se quedan los `cuantos` primeros.
 * `dicho` puede ser cualquier cosa (la IA puede no dar la lista, o dar otra): lo que no es una lista cuenta como vacía.
 */
export function iconosSugeridos(
  icono: string,
  dicho: unknown,
  catalogo: CatalogoDeIconos,
  cuantos: number,
): readonly string[] {
  throw new Error('Sin implementar');
}
