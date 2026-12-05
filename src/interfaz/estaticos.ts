import { readFile, stat } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import path from 'node:path';

// Los ficheros que el servidor da sin emparejar (PANT, «El servidor»): el CSS, las fuentes y el código del
// navegador. No llevan nada del progreso, y la página del QR del PC, que nunca se empareja, los necesita.

export interface Estatico {
  readonly tipo: string;
  readonly cuerpo: string | Buffer;
}

export interface CarpetasEstaticas {
  /** `src/interfaz/publico/`: se sirve tal cual, con la misma ruta que tiene dentro. */
  readonly publica: string;
  /** `src/interfaz/cliente/`: se sirve en `/cliente/<nombre>.ts`, con los tipos quitados. */
  readonly cliente: string;
}

const PREFIJO_DEL_CLIENTE = '/cliente/';

const TIPOS_POR_EXTENSION: ReadonlyMap<string, string> = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.woff2', 'font/woff2'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.js', 'text/javascript; charset=utf-8'],
  // La regla de precarga (`reglas/precarga.json`): con otro tipo, Chrome la ignora sin avisar (decisión 4).
  ['.json', 'application/speculationrules+json'],
]);

const TIPO_DEL_CLIENTE = 'text/javascript; charset=utf-8';

/** Un módulo del cliente suelto en su carpeta: `hoja.ts`, nunca una ruta con carpetas ni `..`. */
const NOMBRE_DE_MODULO = /^[\w-]+\.ts$/;

function decodificada(ruta: string): string | undefined {
  try {
    return decodeURIComponent(ruta);
  } catch (error) {
    // `decodeURIComponent` solo lanza `URIError`, con un `%` que no es un escape válido.
    if (error instanceof URIError) {
      return undefined;
    }
    throw error;
  }
}

/** El fichero de `carpeta` que dice `relativa`, solo si está dentro de `carpeta` y es un fichero. */
async function leerDentroDe(carpeta: string, relativa: string): Promise<Buffer | undefined> {
  const ruta = path.join(carpeta, relativa);
  const desdeLaCarpeta = path.relative(carpeta, ruta);
  if (desdeLaCarpeta === '' || desdeLaCarpeta.startsWith('..') || path.isAbsolute(desdeLaCarpeta)) {
    return undefined;
  }
  try {
    if (!(await stat(ruta)).isFile()) {
      return undefined;
    }
    return await readFile(ruta);
  } catch (error) {
    // Un fichero que no existe, o una carpeta con ese nombre, es un 404 y no un fallo.
    if (error instanceof Error && 'code' in error && (error.code === 'ENOENT' || error.code === 'ENOTDIR')) {
      return undefined;
    }
    throw error;
  }
}

async function moduloDelCliente(carpeta: string, nombre: string): Promise<Estatico | undefined> {
  if (!NOMBRE_DE_MODULO.test(nombre)) {
    return undefined;
  }
  const fuente = await leerDentroDe(carpeta, nombre);
  if (fuente === undefined) {
    return undefined;
  }
  // El navegador no entiende TypeScript, y `erasableSyntaxOnly` garantiza que los tipos se pueden quitar sin
  // más. Los `import './x.ts'` valen tal cual.
  return { tipo: TIPO_DEL_CLIENTE, cuerpo: stripTypeScriptTypes(fuente.toString('utf8')) };
}

/**
 * Lo que hay en `ruta` (el `pathname` de la petición, sin decodificar), o `undefined` si no hay nada que
 * servir: no existe, sale de la carpeta o tiene una extensión que no se sirve.
 */
export async function buscarEstatico(carpetas: CarpetasEstaticas, ruta: string): Promise<Estatico | undefined> {
  const decodificadaLaRuta = decodificada(ruta);
  if (decodificadaLaRuta === undefined || decodificadaLaRuta.includes('\0')) {
    return undefined;
  }
  if (decodificadaLaRuta.startsWith(PREFIJO_DEL_CLIENTE)) {
    return moduloDelCliente(carpetas.cliente, decodificadaLaRuta.slice(PREFIJO_DEL_CLIENTE.length));
  }
  const tipo = TIPOS_POR_EXTENSION.get(path.extname(decodificadaLaRuta).toLowerCase());
  if (tipo === undefined) {
    return undefined;
  }
  const cuerpo = await leerDentroDe(carpetas.publica, `.${decodificadaLaRuta}`);
  return cuerpo === undefined ? undefined : { tipo, cuerpo };
}
