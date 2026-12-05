import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { ParametrosJson } from '../../aplicacion/comun/puertos.ts';

// Lector de `config/parametros/` (PANT, docs/areas/PANT.md, «Adaptadores»).

const EXTENSION = '.json';

/**
 * El `leerParametros` de producción: una función que, en cada llamada, lee de `carpeta` (ruta absoluta de
 * `config/parametros/`) todos los `<clave>.json` y los devuelve por clave (el nombre del fichero sin `.json`).
 * No guarda nada entre llamadas, para que un cambio de configuración se note enseguida. Ignora lo que no
 * termina en `.json`. Lanza un error que nombra el fichero si uno no es JSON, no es un objeto o no tiene
 * `valor`; y el error del sistema si la carpeta no existe: sin parámetros la aplicación no puede decidir nada.
 */
export function crearLectorDeParametros(carpeta: string): () => ParametrosJson {
  return () => {
    const ficheros = readdirSync(carpeta).filter((nombre) => nombre.endsWith(EXTENSION));
    return Object.fromEntries(
      ficheros.map((nombre) => [nombre.slice(0, -EXTENSION.length), leerParametro(path.join(carpeta, nombre))]),
    );
  };
}

/** Lee un fichero de parámetros y comprueba lo único que la aplicación usa: que sea un objeto con `valor`. */
function leerParametro(ruta: string): { readonly valor: unknown } {
  const nombre = path.basename(ruta);
  let contenido: unknown;
  try {
    contenido = JSON.parse(readFileSync(ruta, 'utf8'));
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`El parámetro «${nombre}» no es JSON válido: ${error.message}`, { cause: error });
    }
    throw error;
  }
  if (typeof contenido !== 'object' || contenido === null || Array.isArray(contenido)) {
    throw new Error(`El parámetro «${nombre}» no es un objeto JSON.`);
  }
  if (!('valor' in contenido)) throw new Error(`El parámetro «${nombre}» no tiene «valor».`);
  return { valor: contenido.valor };
}
