// make juguete (scripts/arnes/area-juguete.ts): mide cuánto chocarían dos áreas nuevas en paralelo.
// En un worktree temporal desde origin/main añade un área de prueba (la receta, juguete.ts) con sus
// ficheros nuevos y las pocas líneas que aún tiene que añadir en ficheros existentes, pasa make check
// y enumera esas ediciones con su tipo (ediciones.ts). Después borra el worktree, pase lo que pase.
// Es el criterio de «hecho» del paso 4 del rediseño del arnés y la condición para abrir varios
// carriles de la misma fase (docs/plan.md §6).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { carpetaPrincipal } from './checkout.ts';
import { bastanParaElPaso4, edicionesDelDiff, insertar, resumenPorFichero, TIPOS_DE_EDICION } from './ediciones.ts';
import type { Edicion, Insercion } from './ediciones.ts';
import { git } from './git.ts';
import type { ResultadoDeMake } from './make.ts';
import { RAMA_DE_ORIGEN, traerOrigen } from './ramas.ts';

export interface AreaDePrueba {
  /** Los ficheros que el área crea: ruta relativa a la raíz → contenido. Ninguno puede existir ya. */
  readonly ficheros: Readonly<Record<string, string>>;
  /** Las líneas que aún tiene que añadir en ficheros que ya existen, en el orden en que se aplican. */
  readonly inserciones: readonly Insercion[];
}

export interface Medida {
  /** make check en verde y ediciones que bastan para el paso 4 (bastanParaElPaso4). */
  readonly ok: boolean;
  readonly mensajes: readonly string[];
}

/**
 * Añade `area` en un worktree temporal desde origin/main (después de traerlo), pasa `comprobar` sobre
 * él y dice qué ediciones hizo en ficheros existentes. El worktree desaparece al acabar, también si
 * algo falla. `comprobar` recibe el directorio del worktree: el script le pasa make check.
 */
export function medirAreaDePrueba(
  raiz: string,
  area: AreaDePrueba,
  comprobar: (directorio: string) => ResultadoDeMake,
): Medida {
  const sinOrigen = traerOrigen(raiz);
  if (sinOrigen !== undefined) return falla(sinOrigen);
  const temporal = mkdtempSync(path.join(os.tmpdir(), 'area-de-prueba-'));
  const directorio = path.join(temporal, 'worktree');
  try {
    const crear = git(raiz, ['worktree', 'add', '--quiet', '--detach', directorio, RAMA_DE_ORIGEN]);
    if (crear.codigo !== 0) return falla(`git worktree add ha fallado:\n${crear.errores}`);
    // node_modules está en .gitignore: el worktree usa el de la carpeta principal, como los carriles.
    const modulos = path.join(carpetaPrincipal(raiz), 'node_modules');
    if (existsSync(modulos)) symlinkSync(modulos, path.join(directorio, 'node_modules'));
    return medirEnElWorktree(directorio, area, comprobar);
  } finally {
    // rmSync no sigue el enlace de node_modules: borra el enlace, no la carpeta de la principal.
    rmSync(temporal, { recursive: true, force: true });
    git(raiz, ['worktree', 'prune']);
  }
}

function falla(...mensajes: string[]): Medida {
  return { ok: false, mensajes };
}

function medirEnElWorktree(
  directorio: string,
  area: AreaDePrueba,
  comprobar: (directorio: string) => ResultadoDeMake,
): Medida {
  const yaExisten = Object.keys(area.ficheros).filter((fichero) => existsSync(path.join(directorio, fichero)));
  if (yaExisten.length > 0) {
    return falla(`${RAMA_DE_ORIGEN} ya tiene estos ficheros del área de prueba: ${yaExisten.join(', ')}.`);
  }
  const problema = anadirArea(directorio, area);
  if (problema !== undefined) return falla(problema);
  return informe(Object.keys(area.ficheros).length, comprobar(directorio), edicionesHechas(directorio));
}

/** ¿Git une `fichero` al fusionar, en vez de marcar conflicto? Lo dice su atributo merge=union. */
function seUne(directorio: string, fichero: string): boolean {
  // Con -z, la salida es «<fichero>\0merge\0<valor>\0».
  return git(directorio, ['check-attr', '-z', 'merge', '--', fichero]).salida.split('\0')[2] === 'union';
}

/** Escribe los ficheros y aplica las inserciones. Devuelve el motivo si una inserción no encuentra su sitio. */
function anadirArea(directorio: string, area: AreaDePrueba): string | undefined {
  for (const [fichero, contenido] of Object.entries(area.ficheros)) {
    const ruta = path.join(directorio, fichero);
    mkdirSync(path.dirname(ruta), { recursive: true });
    writeFileSync(ruta, contenido);
  }
  try {
    for (const insercion of area.inserciones) {
      const ruta = path.join(directorio, insercion.fichero);
      writeFileSync(ruta, insertar(readFileSync(ruta, 'utf8'), insercion));
    }
  } catch (error) {
    return `No se ha podido añadir una línea del área de prueba: ${(error as Error).message}`;
  }
  return undefined;
}

interface EdicionesHechas {
  readonly ediciones: readonly Edicion[];
  /** bastanParaElPaso4, con los ficheros que git une según el .gitattributes del worktree. */
  readonly bastan: boolean;
}

/** Las ediciones en ficheros que ya estaban en el commit del worktree: los nuevos no cuentan. */
function edicionesHechas(directorio: string): EdicionesHechas {
  const argumentos = ['-c', 'core.quotePath=false', 'diff', '-U0', '--no-color', '--no-ext-diff', '--diff-filter=M'];
  const { salida } = git(directorio, [...argumentos, 'HEAD']);
  const lineasDe = (fichero: string): string[] => readFileSync(path.join(directorio, fichero), 'utf8').split('\n');
  const ediciones = edicionesDelDiff(salida, lineasDe);
  return { ediciones, bastan: bastanParaElPaso4(ediciones, (fichero) => seUne(directorio, fichero)) };
}

const LO_QUE_BASTA = 'solo líneas de tipo 1, en cualquier número, y de tipo 3 en ficheros que git une (merge=union)';

function informe(nuevos: number, comprobacion: ResultadoDeMake, { ediciones, bastan }: EdicionesHechas): Medida {
  const editados = resumenPorFichero(ediciones);
  return {
    ok: comprobacion.verde && bastan,
    mensajes: [
      `Área de prueba en un worktree temporal desde ${RAMA_DE_ORIGEN}, ya borrado: ${String(nuevos)} ficheros nuevos.`,
      comprobacion.verde ? 'make check: en verde.' : `make check: en rojo.\n${ultimoPaso(comprobacion.salida)}`,
      `Ficheros existentes editados: ${String(editados.length)}.`,
      ...editados.map((linea) => `  ${linea}`),
      TIPOS_DE_EDICION,
      bastan
        ? `✓ Bastan para el paso 4 del rediseño del arnés: ${LO_QUE_BASTA}.`
        : `✗ No bastan para el paso 4 del rediseño del arnés: hacen falta ${LO_QUE_BASTA}.`,
    ],
  };
}

/** La salida de make check desde el último paso que empezó (los «▶ <paso>» del Makefile): el que ha fallado. */
function ultimoPaso(salida: string): string {
  const inicio = salida.lastIndexOf('▶');
  return (inicio === -1 ? salida : salida.slice(inicio)).trimEnd();
}
