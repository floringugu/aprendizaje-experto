import { createHash } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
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

/** Lo que va delante de la huella en la ruta de un estático con versión: `/v/<huella>/estilo/estilo.css`. */
const PREFIJO_DE_LA_VERSION = '/v/';

/**
 * Cuántos caracteres hexadecimales del SHA-256 forman la huella: bastan para distinguir versiones. Va con `Number('12')`
 * porque en `src/` no hay números sueltos.
 */
const LONGITUD_DE_LA_HUELLA = Number('12');

const TIPOS_POR_EXTENSION: ReadonlyMap<string, string> = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.woff2', 'font/woff2'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  // Los iconos de la app instalable (`/app/icono-192.png`…): sin tipo, `servirEstatico` no los daría.
  ['.png', 'image/png'],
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

/**
 * Las rutas, relativas a `carpeta` y con `/` como separador, de todos sus ficheros (también los de las subcarpetas),
 * ordenadas: el orden en que el sistema de ficheros las da no puede cambiar la huella.
 */
async function ficherosDe(carpeta: string): Promise<string[]> {
  const entradas = await readdir(carpeta, { recursive: true, withFileTypes: true });
  return entradas
    .filter((entrada) => entrada.isFile())
    .map((entrada) => path.relative(carpeta, path.join(entrada.parentPath, entrada.name)).split(path.sep).join('/'))
    .sort();
}

/** Un estático ya encontrado, y si se pidió bajo la ruta de la versión vigente (`/v/<huella>/…`). */
export interface EstaticoServido extends Estatico {
  readonly versionado: boolean;
}

/**
 * La huella de la versión: 12 caracteres hexadecimales de un SHA-256 de todos los ficheros de `carpetas.publica` y
 * `carpetas.cliente`, con su ruta relativa y su contenido, recorridas las dos carpetas por completo y en orden. Cambia
 * si cambia un fichero, se añade o se quita uno, o se renombra, y no depende de las fechas. El servidor la calcula una
 * vez al arrancar, así que un `git pull` y un reinicio la cambian solos.
 */
export async function huellaDeLosEstaticos(carpetas: CarpetasEstaticas): Promise<string> {
  const resumen = createHash('sha256');
  // Cada carpeta lleva su nombre delante: el mismo fichero en `publica` y en `cliente` no da la misma huella.
  for (const [nombre, carpeta] of [
    ['publica', carpetas.publica],
    ['cliente', carpetas.cliente],
  ] as const) {
    for (const relativa of await ficherosDe(carpeta)) {
      const contenido = await readFile(path.join(carpeta, ...relativa.split('/')));
      // El contenido entra ya resumido y con separadores: así `ab` + `c` y `a` + `bc` no se confunden.
      resumen.update(`${nombre}/${relativa}\0`).update(createHash('sha256').update(contenido).digest());
    }
  }
  return resumen.digest('hex').slice(0, LONGITUD_DE_LA_HUELLA);
}

/**
 * La ruta con la que una página enlaza un estático: `/v/<huella><ruta>`. `ruta` es la de siempre, con la barra delante
 * (`/estilo/estilo.css`, `/cliente/principal.ts`, `/hoja-dialogo.css`). Es la única función que escribe esa ruta: las
 * páginas no la arman a mano. Las importaciones de dentro de los ficheros son relativas y heredan el prefijo.
 */
export function rutaDeEstatico(huella: string, ruta: string): string {
  return `${PREFIJO_DE_LA_VERSION}${huella}${ruta}`;
}

/** La ruta de siempre que hay detrás de la versión (o la ruta tal cual, sin `/v/`), y si se pidió con versión. */
interface RutaSinVersion {
  readonly resto: string;
  readonly versionado: boolean;
}

/** `undefined` si la ruta lleva `/v/` pero con otra huella que la vigente. */
function quitarLaVersion(huella: string, ruta: string): RutaSinVersion | undefined {
  if (!ruta.startsWith(PREFIJO_DE_LA_VERSION)) {
    return { resto: ruta, versionado: false };
  }
  // La huella se compara tal cual viene, sin decodificar: `/v/<huella>` seguido de `/`, o nada.
  const prefijo = `${PREFIJO_DE_LA_VERSION}${huella}`;
  const resto = ruta.slice(prefijo.length);
  // Lo que queda empieza por la barra de después de la huella: es la ruta de siempre (`/estilo/estilo.css`).
  return ruta.startsWith(prefijo) && resto.startsWith('/') ? { resto, versionado: true } : undefined;
}

/**
 * Lo que hay que contestar a un `GET` de `ruta` (el `pathname` sin decodificar), o `undefined` (404): con
 * `/v/<huella>/…` y la huella vigente, lo que `buscarEstatico` encuentra en el resto, con `versionado: true`; con
 * `/v/` y otra huella, nada; sin `/v/`, lo mismo que `buscarEstatico`, con `versionado: false` (la página del QR y las
 * pestañas abiertas antes de actualizar siguen pidiendo las rutas de siempre).
 */
export async function servirEstatico(
  carpetas: CarpetasEstaticas,
  huella: string,
  ruta: string,
): Promise<EstaticoServido | undefined> {
  const sinVersion = quitarLaVersion(huella, ruta);
  if (sinVersion === undefined) {
    return undefined;
  }
  const estatico = await buscarEstatico(carpetas, sinVersion.resto);
  return estatico === undefined ? undefined : { ...estatico, versionado: sinVersion.versionado };
}
