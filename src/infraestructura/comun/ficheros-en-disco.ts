import { randomUUID } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Ficheros } from '../../aplicacion/comun/puertos.ts';

// Adaptador del puerto `Ficheros` sobre la carpeta de datos (PANT, docs/areas/PANT.md, «Adaptadores»).

/** La ruta pedida sale de la carpeta de datos: lleva `..`, es absoluta o, por un enlace simbólico, acaba fuera. */
export class RutaFueraDeLaCarpeta extends Error {
  readonly ruta: string;
  constructor(ruta: string) {
    super(`La ruta «${ruta}» sale de la carpeta de datos.`);
    this.name = 'RutaFueraDeLaCarpeta';
    this.ruta = ruta;
  }
}

/**
 * `Ficheros` sobre `carpeta` (ruta absoluta; puede no existir todavía). Cada ruta del puerto es relativa a ella.
 * Reglas, en este orden, para `leer` y `escribir`:
 * 1. **Ruta.** Rechaza (lanza `RutaFueraDeLaCarpeta`) la ruta vacía, la absoluta, la que tiene un segmento `..`
 *    o un byte nulo, y la que no se queda dentro de `carpeta` tras normalizarla.
 * 2. **Enlaces simbólicos.** Resuelve con `realpath` la carpeta y el ancestro más profundo de la ruta que ya
 *    existe; si el resultado no está dentro de la carpeta real, lanza `RutaFueraDeLaCarpeta`. Vale también para
 *    el último segmento si ya existe y es un enlace.
 * `leer` da los bytes del fichero, o `undefined` si no existe (ENOENT o un segmento intermedio que no es una
 * carpeta); cualquier otro error del sistema se propaga. `escribir` crea las carpetas que falten, escribe los
 * bytes a un fichero temporal de la misma carpeta y lo renombra al destino, así que quien lee nunca ve un
 * fichero a medias; si falla, no deja el temporal.
 */
export function crearFicherosEnDisco(carpeta: string): Ficheros {
  const carpetaAbsoluta = path.resolve(carpeta);
  return {
    leer(ruta) {
      const destino = resolverDentroDeLaCarpeta(carpetaAbsoluta, ruta);
      try {
        return readFileSync(destino);
      } catch (error) {
        // Un fichero que no existe, o una ruta que pasa por un fichero como si fuera carpeta, es «no hay nada».
        if (esErrorDeSistema(error, ['ENOENT', 'ENOTDIR'])) return undefined;
        throw error;
      }
    },
    escribir(ruta, bytes) {
      const destino = resolverDentroDeLaCarpeta(carpetaAbsoluta, ruta);
      mkdirSync(path.dirname(destino), { recursive: true });
      escribirAtomico(destino, bytes);
    },
  };
}

/** Regla 1: filtra la ruta por su texto y la une a la carpeta; luego pasa la regla 2 (enlaces simbólicos). */
function resolverDentroDeLaCarpeta(carpeta: string, ruta: string): string {
  const segmentos = ruta.split(/[\\/]/);
  if (ruta === '' || ruta.includes('\0') || path.isAbsolute(ruta) || segmentos.includes('..')) {
    throw new RutaFueraDeLaCarpeta(ruta);
  }
  const destino = path.resolve(carpeta, ruta);
  // La ruta «.» (o «a/..» ya descartada) da la propia carpeta: no es un fichero dentro de ella.
  if (destino === carpeta || !estaDentro(carpeta, destino)) throw new RutaFueraDeLaCarpeta(ruta);
  if (!estaDentro(rutaReal(carpeta, ruta), rutaReal(destino, ruta))) throw new RutaFueraDeLaCarpeta(ruta);
  return destino;
}

/** ¿`destino` es `base` o cuelga de ella? Se mira con `path.relative`, que ya normaliza los separadores. */
function estaDentro(base: string, destino: string): boolean {
  const relativa = path.relative(base, destino);
  return relativa !== '..' && !relativa.startsWith(`..${path.sep}`) && !path.isAbsolute(relativa);
}

/**
 * La ruta real de `ruta`: `realpath` del ancestro más profundo que existe, más el resto (que aún no existe y
 * por tanto no puede ser un enlace). Un enlace roto no se puede comprobar adónde apunta, así que se rechaza.
 */
function rutaReal(ruta: string, rutaPedida: string): string {
  try {
    return realpathSync(ruta);
  } catch (error) {
    if (!esErrorDeSistema(error, ['ENOENT', 'ENOTDIR'])) throw error;
    if (existeComoEnlace(ruta)) throw new RutaFueraDeLaCarpeta(rutaPedida);
    // Se sube un nivel: la raíz siempre existe, así que la recursión termina.
    return path.join(rutaReal(path.dirname(ruta), rutaPedida), path.basename(ruta));
  }
}

/** ¿Hay algo en `ruta` que `realpath` no ha podido resolver? Solo puede ser un enlace simbólico roto. */
function existeComoEnlace(ruta: string): boolean {
  try {
    return lstatSync(ruta).isSymbolicLink();
  } catch (error) {
    if (esErrorDeSistema(error, ['ENOENT', 'ENOTDIR'])) return false;
    throw error;
  }
}

/**
 * Escribe a un temporal de la misma carpeta y lo renombra: `rename` es atómico dentro de un mismo sistema de
 * ficheros, y por eso el temporal no puede ir a `os.tmpdir()`. Con la bandera `wx` no se sigue ni se pisa nada.
 */
function escribirAtomico(destino: string, bytes: Uint8Array): void {
  const temporal = `${destino}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporal, bytes, { flag: 'wx' });
    renameSync(temporal, destino);
  } catch (error) {
    rmSync(temporal, { force: true });
    throw error;
  }
}

function esErrorDeSistema(error: unknown, codigos: readonly string[]): boolean {
  return error instanceof Error && 'code' in error && typeof error.code === 'string' && codigos.includes(error.code);
}
