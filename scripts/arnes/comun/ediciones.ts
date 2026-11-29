// Las ediciones que un cambio hace en ficheros que ya existían, con su tipo, para medir cuánto chocan
// dos áreas nuevas en paralelo (make juguete, comun/area-de-prueba.ts). Los tipos son los de la prueba
// del área de juguete hecha a mano (28-11-2026, ticket arnes-area-juguete):
//   1, una línea en una lista ordenada: dos áreas que añaden la suya casi nunca escriben en el mismo sitio;
//   2, una edición de estructura: cambia o borra líneas, o añade líneas que no son de una lista ordenada;
//   3, prosa o una tabla de docs: cualquier edición de un .md.
// También inserta una línea en un fichero, que es como el área de prueba edita los existentes.

type TipoDeEdicion = 1 | 2 | 3;

export const TIPOS_DE_EDICION =
  'Tipos: 1, una línea en una lista ordenada; 2, una edición de estructura; 3, prosa o una tabla de docs.';

export interface Edicion {
  /** Relativo a la raíz del checkout. */
  readonly fichero: string;
  /** Dónde empieza en el fichero ya editado, desde 1. */
  readonly linea: number;
  readonly tipo: TipoDeEdicion;
}

/**
 * Una línea que se añade a un fichero existente. `enLaLista`: en su sitio, por orden (claveDeOrden),
 * dentro del primer bloque de líneas seguidas que casan con el patrón. `trasLaUltima`: después de la
 * última línea del fichero que casa con el patrón, como una fila al final de una tabla.
 */
export type Insercion =
  | { readonly fichero: string; readonly linea: string; readonly enLaLista: RegExp }
  | { readonly fichero: string; readonly linea: string; readonly trasLaUltima: RegExp };

/** Lo que decide el orden de una línea en su lista: la ruta de un `import` o un `export … from`; si no, la línea sin sangría. */
export function claveDeOrden(linea: string): string {
  return /\bfrom '([^']+)'/.exec(linea)?.[1] ?? linea.trim();
}

/** `contenido` con la línea de `insercion` en su sitio. Lanza si ninguna línea casa con su patrón. */
export function insertar(contenido: string, insercion: Insercion): string {
  const lineas = contenido.split('\n');
  const patron = 'enLaLista' in insercion ? insercion.enLaLista : insercion.trasLaUltima;
  const posicion =
    'enLaLista' in insercion
      ? posicionEnLaLista(lineas, insercion.linea, patron)
      : posicionTrasLaUltima(lineas, patron);
  if (posicion === undefined) throw new Error(`${insercion.fichero}: ninguna línea casa con ${String(patron)}.`);
  return [...lineas.slice(0, posicion), insercion.linea, ...lineas.slice(posicion)].join('\n');
}

/** Tras la última línea del bloque que va antes que `nueva`, o al principio del bloque. undefined si no hay bloque. */
function posicionEnLaLista(lineas: readonly string[], nueva: string, patron: RegExp): number | undefined {
  const inicio = lineas.findIndex((linea) => patron.test(linea));
  if (inicio === -1) return undefined;
  const clave = claveDeOrden(nueva);
  let posicion = inicio;
  for (let indice = inicio; indice < lineas.length && patron.test(lineas[indice] ?? ''); indice++) {
    if (claveDeOrden(lineas[indice] ?? '') < clave) posicion = indice + 1;
  }
  return posicion;
}

/** Tras la última línea que casa con el patrón. undefined si no casa ninguna. */
function posicionTrasLaUltima(lineas: readonly string[], patron: RegExp): number | undefined {
  const ultima = lineas.findLastIndex((linea) => patron.test(linea));
  return ultima === -1 ? undefined : ultima + 1;
}

/** Un tramo de `git diff -U0`: lo que cambia en un sitio de un fichero, sin contexto. */
interface Tramo {
  readonly fichero: string;
  /** Primera línea del tramo en el fichero ya editado, desde 1. */
  readonly inicio: number;
  readonly quitadas: number;
  readonly anadidas: readonly string[];
}

/**
 * Las ediciones de la salida de `git diff -U0` (sin renombrados), con su tipo. `lineasDe` da las
 * líneas de un fichero tal como queda, para ver las vecinas de lo añadido.
 */
export function edicionesDelDiff(diff: string, lineasDe: (fichero: string) => readonly string[]): Edicion[] {
  return tramosDelDiff(diff).flatMap((tramo) => edicionesDelTramo(tramo, lineasDe(tramo.fichero)));
}

function tramosDelDiff(diff: string): Tramo[] {
  return diff.split(/^diff --git /m).flatMap((parte) => {
    const [cabecera = '', ...cuerpos] = parte.split(/^(?=@@ )/m);
    const fichero = /^\+\+\+ b\/(.+)$/m.exec(cabecera)?.[1];
    return fichero === undefined ? [] : cuerpos.map((cuerpo) => tramo(fichero, cuerpo));
  });
}

function tramo(fichero: string, cuerpo: string): Tramo {
  const [cabecera = '', ...lineas] = cuerpo.split('\n');
  const numeros = /^@@ -\d+(?:,(\d+))? \+(\d+)/.exec(cabecera);
  return {
    fichero,
    inicio: Number(numeros?.[2]),
    quitadas: Number(numeros?.[1] ?? 1),
    anadidas: lineas.filter((linea) => linea.startsWith('+')).map((linea) => linea.slice(1)),
  };
}

function edicionesDelTramo(tramo: Tramo, lineas: readonly string[]): Edicion[] {
  const { fichero, inicio, anadidas } = tramo;
  if (fichero.endsWith('.md')) return [{ fichero, linea: inicio, tipo: 3 }];
  if (tramo.quitadas === 0 && enListaOrdenada(tramo, lineas)) {
    return anadidas.map((_, indice) => ({ fichero, linea: inicio + indice, tipo: 1 }));
  }
  return [{ fichero, linea: inicio, tipo: 2 }];
}

/**
 * ¿Lo añadido son líneas de una lista ordenada? Lo son si tienen la misma forma (misma sangría, y con
 * `from` o sin él) que una vecina al menos, y si, con sus vecinas de esa forma, quedan en orden.
 */
function enListaOrdenada({ inicio, anadidas }: Tramo, lineas: readonly string[]): boolean {
  const [primera] = anadidas;
  if (primera === undefined || !anadidas.every((linea) => mismaForma(linea, primera))) return false;
  const vecinas = [lineas[inicio - 2], lineas[inicio - 1 + anadidas.length]];
  const [anterior, siguiente] = vecinas.map((vecina) =>
    vecina !== undefined && mismaForma(vecina, primera) ? [vecina] : [],
  );
  const lista = [...(anterior ?? []), ...anadidas, ...(siguiente ?? [])];
  if (lista.length === anadidas.length) return false;
  const claves = lista.map(claveDeOrden);
  return claves.every((clave, indice) => indice === 0 || (claves[indice - 1] ?? '') <= clave);
}

function mismaForma(una: string, otra: string): boolean {
  const sangria = (linea: string): string => /^\s*/.exec(linea)?.[0] ?? '';
  const conFrom = (linea: string): boolean => /\bfrom '/.test(linea);
  return una.trim() !== '' && sangria(una) === sangria(otra) && conFrom(una) === conFrom(otra);
}

/**
 * ¿Bastan para el paso 4 del rediseño del arnés, y para abrir varios carriles de la misma fase? Sí si
 * todas son de tipo 1, en cualquier número, o de tipo 3 en un fichero que git une al fusionar en vez de
 * marcar conflicto (`seUne`: merge=union en .gitattributes). Dos áreas chocan en una lista ordenada
 * solo si sus nombres quedan seguidos, tenga el fichero una línea suya o varias (dueño, 29-11-2026).
 */
export function bastanParaElPaso4(ediciones: readonly Edicion[], seUne: (fichero: string) => boolean): boolean {
  return ediciones.every(({ fichero, tipo }) => tipo === 1 || (tipo === 3 && seUne(fichero)));
}

/** Una línea por fichero, en orden: «src/a.ts: 2 de tipo 1 (líneas 3 y 9); 1 de tipo 2 (línea 20)». */
export function resumenPorFichero(ediciones: readonly Edicion[]): string[] {
  const ficheros = [...new Set(ediciones.map(({ fichero }) => fichero))].sort();
  return ficheros.map((fichero) => {
    const suyas = ediciones.filter((edicion) => edicion.fichero === fichero);
    const tipos = [...new Set(suyas.map(({ tipo }) => tipo))].sort();
    const porTipo = tipos.map((tipo) => {
      const lineas = suyas.filter((edicion) => edicion.tipo === tipo).map(({ linea }) => String(linea));
      const donde = lineas.length === 1 ? 'línea' : 'líneas';
      return `${String(lineas.length)} de tipo ${String(tipo)} (${donde} ${conY(lineas)})`;
    });
    return `${fichero}: ${porTipo.join('; ')}`;
  });
}

/** «a», «a y b», «a, b y c». */
function conY(partes: readonly string[]): string {
  return partes.length <= 1 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
}
