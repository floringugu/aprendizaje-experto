// El nombre y el icono de un objetivo (MATE-10): qué vale como nombre, qué vale como icono y cómo se completa la
// lista de iconos sugeridos. Lógica pura: no lee configuración; quien llama pasa las reglas que lee de
// `config/parametros/longitud_maxima_nombre_objetivo.json` y `catalogo_iconos_objetivo.json`.

import { ICONOS_SUGERIDOS_POR_OBJETIVO } from '../comun/unidades.ts';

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
  return typeof nombre === 'string' ? nombre.trim() : undefined;
}

/** Cuántos caracteres tiene un texto. `Array.from` recorre puntos de código: un emoji cuenta 1, no 2 (@MATE-10.2). */
function largoEnPuntosDeCodigo(texto: string): number {
  return Array.from(texto).length;
}

/** El fallo del nombre, o `undefined` si vale (@MATE-10.1, @MATE-10.2). */
function fallaNombre(nombre: unknown, maximo: number): FalloDeNombre | undefined {
  const limpio = nombreLimpio(nombre);
  if (limpio === undefined || limpio === '') {
    return { falta: 'nombre' };
  }
  if (largoEnPuntosDeCodigo(limpio) > maximo) {
    return { falta: 'nombre', motivo: `su nombre pasa de ${String(maximo)} caracteres` };
  }
  return undefined;
}

/** Todos los ids de iconos del catálogo, en su orden. */
function idsDelCatalogo(catalogo: CatalogoDeIconos): string[] {
  return catalogo.flatMap((ambito) => ambito.iconos.map((icono) => icono.id));
}

/** El fallo del icono, o `undefined` si vale. Solo vale el id de un icono del catálogo; un SVG no (@MATE-10.10). */
function fallaIcono(icono: unknown, catalogo: CatalogoDeIconos): FalloDeNombre | undefined {
  if (typeof icono !== 'string') {
    return { falta: 'icono' };
  }
  if (!idsDelCatalogo(catalogo).includes(icono)) {
    return { falta: 'icono', motivo: 'su icono no está en el catálogo' };
  }
  return undefined;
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
  return fallaNombre(nombre, reglas.maximo) ?? fallaIcono(icono, reglas.catalogo);
}

/** De lo que dijo la IA, los ids que valen: del catálogo, sin repetir (se queda el primero) y sin el icono elegido. */
function idsValidosDeLaIa(icono: string, dicho: unknown, catalogo: CatalogoDeIconos): string[] {
  if (!Array.isArray(dicho)) {
    return [];
  }
  const delCatalogo = new Set(idsDelCatalogo(catalogo));
  const vistos = new Set<unknown>();
  const validos: string[] = [];
  for (const id of dicho as unknown[]) {
    if (typeof id === 'string' && id !== icono && delCatalogo.has(id) && !vistos.has(id)) {
      vistos.add(id);
      validos.push(id);
    }
  }
  return validos;
}

/** Los ids para completar: primero los del ámbito del elegido y luego los de los demás ámbitos, cada uno en su orden. */
function idsParaCompletar(icono: string, catalogo: CatalogoDeIconos): string[] {
  const delElegido = catalogo.filter((ambito) => ambito.iconos.some((i) => i.id === icono));
  const otros = catalogo.filter((ambito) => !delElegido.includes(ambito));
  return idsDelCatalogo([...delElegido, ...otros]);
}

/**
 * Los `ICONOS_SUGERIDOS_POR_OBJETIVO` (11) iconos sugeridos de un objetivo con `icono` (que ya vale), a partir de lo que dijo la IA (MATE-10.16):
 * 1. De `dicho` se quita lo que no es un id del catálogo, lo que se repite (se queda el primero) y el propio `icono`.
 * 2. Si quedan menos de `ICONOS_SUGERIDOS_POR_OBJETIVO`, se completa con los demás iconos del ámbito del elegido en el orden del catálogo y después
 *    con los de los otros ámbitos, también en su orden, sin repetir ninguno ni poner el elegido.
 * 3. Si quedan más, se quedan los primeros `ICONOS_SUGERIDOS_POR_OBJETIVO`.
 * `dicho` puede ser cualquier cosa (la IA puede no dar la lista, o dar otra): lo que no es una lista cuenta como vacía.
 */
export function iconosSugeridos(icono: string, dicho: unknown, catalogo: CatalogoDeIconos): readonly string[] {
  const dichos = idsValidosDeLaIa(icono, dicho, catalogo);
  // Completar sin repetir ni poner el elegido; si ya hay de sobra, el `slice` se queda con los primeros.
  const faltan = idsParaCompletar(icono, catalogo).filter((id) => id !== icono && !dichos.includes(id));
  return [...dichos, ...faltan].slice(0, ICONOS_SUGERIDOS_POR_OBJETIVO);
}

/**
 * El nombre corto de un icono a partir de su tema: lo que va antes de la primera coma, sin espacios en los extremos y con
 * la inicial en mayúscula («límites, continuidad, convergencia…» da «Límites»). Un tema sin coma da el tema entero. El
 * catálogo solo guarda el tema; este nombre es lo que se escribe al lado del dibujo (MATE-10.18).
 */
export function nombreDelIcono(tema: string): string {
  const [primera = ''] = tema.split(',');
  const [inicial = '', ...resto] = Array.from(primera.trim());
  // `Array.from` separa por puntos de código: así la inicial es siempre un carácter entero.
  return inicial.toUpperCase() + resto.join('');
}

/**
 * El nombre corto de cada icono, por su id: lo que lee en voz alta un lector de pantalla y lo que la persona ve al
 * elegir. El catálogo solo guarda el tema de cada icono (la frase larga que se le cuenta a la IA); el nombre es su
 * primera expresión, con la inicial en mayúscula (`nombreDelIcono`).
 */
export type NombresDeLosIconos = Readonly<Record<string, string>>;

/** El nombre de cada icono del catálogo, por su id (MATE-10.18). */
export function nombresDeLosIconos(catalogo: CatalogoDeIconos): NombresDeLosIconos {
  const iconos = catalogo.flatMap((ambito) => ambito.iconos);
  return Object.fromEntries(iconos.map(({ id, tema }) => [id, nombreDelIcono(tema)]));
}
