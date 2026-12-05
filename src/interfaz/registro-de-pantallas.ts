import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { PantallaWeb } from './render/pantalla-web.ts';

// El registro de las pantallas es su carpeta (PANT, «Una pantalla por fichero»): una pantalla nueva es un
// fichero nuevo en `src/interfaz/pantallas/`, y nadie edita una lista común.

/** Una pantalla con el fichero del que salió: los errores nombran el fichero, no solo la ruta. */
interface PantallaCargada {
  readonly fichero: string;
  readonly pantalla: PantallaWeb;
}

/**
 * Si `valor` es una pantalla: un objeto con `ruta` (texto que empieza por `/`) y `pagina` (función). En runtime
 * un fichero puede exportar cualquier cosa, y el tipo no lo garantiza.
 */
function esPantallaWeb(valor: unknown): valor is PantallaWeb {
  if (typeof valor !== 'object' || valor === null) {
    return false;
  }
  const { ['ruta']: ruta, ['pagina']: pagina } = valor as Record<string, unknown>;
  return typeof ruta === 'string' && ruta.startsWith('/') && typeof pagina === 'function';
}

async function importarPantalla(carpeta: string, fichero: string): Promise<PantallaCargada> {
  // `import()` quiere una URL: una ruta de disco no vale en todos los sistemas.
  const modulo = (await import(pathToFileURL(path.join(carpeta, fichero)).href)) as Record<string, unknown>;
  const pantalla = modulo['pantalla'];
  if (!esPantallaWeb(pantalla)) {
    throw new Error(
      `${fichero} no exporta una \`pantalla\` válida: tiene que ser un objeto con \`ruta\` (que empiece por «/») y \`pagina\` (una función).`,
    );
  }
  return { fichero, pantalla };
}

/**
 * Cada ruta, la `GET` de la pantalla, la de sus recursos `GET` y las de sus acciones `POST`, la reclama un solo fichero. Una pantalla
 * puede tener una acción en su propia ruta (Ajustes: `GET /ajustes` y `POST /ajustes`): son métodos distintos
 * del mismo fichero. Lo que no vale es que dos ficheros reclamen la misma ruta, y el servidor no sabría a cuál
 * mandar la petición.
 */
function comprobarQueNadaSeRepite(cargadas: readonly PantallaCargada[]): void {
  const reclamadas = new Map<string, string>();
  for (const { fichero, pantalla } of cargadas) {
    for (const ruta of new Set([
      pantalla.ruta,
      ...Object.keys(pantalla.acciones ?? {}),
      ...Object.keys(pantalla.recursos ?? {}),
    ])) {
      const otroFichero = reclamadas.get(ruta);
      if (otroFichero !== undefined) {
        throw new Error(`La ruta ${ruta} está repetida: la reclaman ${otroFichero} y ${fichero}.`);
      }
      reclamadas.set(ruta, fichero);
    }
  }
}

/**
 * Importa cada `.ts` de `carpeta` (sin entrar en subcarpetas), en orden alfabético, y devuelve su export
 * `pantalla`. Lanza un `Error` que nombra el fichero si alguno no exporta un objeto con `ruta` (texto que
 * empieza por `/`) y `pagina` (función), y otro que nombra la ruta si dos pantallas, o una pantalla y una
 * acción, comparten ruta: el servidor no arranca con un registro roto.
 */
export async function cargarPantallas(carpeta: string): Promise<readonly PantallaWeb[]> {
  const entradas = await readdir(carpeta, { withFileTypes: true });
  // Las subcarpetas (`pantallas/practica/`) son de la pantalla que las carga, no pantallas.
  const ficheros = entradas
    .filter((entrada) => entrada.isFile() && entrada.name.endsWith('.ts'))
    .map((entrada) => entrada.name)
    .sort();
  const cargadas = await Promise.all(ficheros.map((fichero) => importarPantalla(carpeta, fichero)));
  comprobarQueNadaSeRepite(cargadas);
  return cargadas.map(({ pantalla }) => pantalla);
}
