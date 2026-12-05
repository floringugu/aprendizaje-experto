import type { ReadableStreamReadResult } from 'node:stream/web';
import type { PaginaDescargada, Web } from '../../aplicacion/comun/puertos.ts';
import {
  BYTES_MAXIMOS_DESCARGA_WEB,
  MS_PLAZO_DESCARGA_WEB,
  REDIRECCIONES_MAXIMAS_WEB,
} from '../../dominio/comun/unidades.ts';

// La web con `fetch` de Node (PANT, «Adaptadores»).

export interface OpcionesWeb {
  /** Plazo de toda la descarga, redirecciones incluidas. Por defecto, 30 000 ms. */
  readonly plazoMs?: number;
  /** Tamaño máximo del cuerpo, en bytes. Por defecto, 50 MiB. */
  readonly maximoBytes?: number;
  /** Redirecciones que se siguen. Por defecto, 5. */
  readonly maximoRedirecciones?: number;
}

/** Los estados HTTP que mandan a otra URL con `Location`, como texto: ESLint no admite números sueltos. */
const ESTADOS_DE_REDIRECCION: ReadonlySet<string> = new Set(['301', '302', '303', '307', '308']);

const ESQUEMAS_PERMITIDOS: ReadonlySet<string> = new Set(['http:', 'https:']);

interface Limites {
  readonly maximoBytes: number;
  readonly maximoRedirecciones: number;
  readonly senal: AbortSignal;
}

/**
 * `descargar(url)` da la página, o `undefined` si no se puede descargar (la regla del puerto): nunca rechaza.
 * Reglas:
 * 1. **Esquema.** Solo `http:` y `https:`, en la URL y en cada redirección (`file:`, `data:`, `ftp:`… dan
 *    `undefined`, y una URL que no se puede leer también).
 * 2. **Redirecciones.** Las sigue a mano (`redirect: 'manual'`, estados 301, 302, 303, 307 y 308 con
 *    `Location`, relativa a la URL actual) hasta `maximoRedirecciones`; una más da `undefined`.
 * 3. **Estado.** Solo una respuesta 2xx; las demás dan `undefined`.
 * 4. **Tamaño.** Si `Content-Length` pasa de `maximoBytes`, o el cuerpo lo pasa al leerlo (se lee a trozos y se
 *    cancela), da `undefined`.
 * 5. **Plazo.** Un solo `AbortSignal.timeout(plazoMs)` para todo; si vence, `undefined`.
 * `tipoContenido` es la cabecera `Content-Type` tal cual, o la cadena vacía si falta.
 */
export function crearWebConFetch(opciones: OpcionesWeb = {}): Web {
  const plazoMs = opciones.plazoMs ?? MS_PLAZO_DESCARGA_WEB;
  const maximoBytes = opciones.maximoBytes ?? BYTES_MAXIMOS_DESCARGA_WEB;
  const maximoRedirecciones = opciones.maximoRedirecciones ?? REDIRECCIONES_MAXIMAS_WEB;
  return {
    async descargar(url) {
      try {
        // Una sola señal para toda la descarga: el plazo cuenta desde aquí, redirecciones y cuerpo incluidos.
        return await descargarSeguiendoRedirecciones(url, {
          maximoBytes,
          maximoRedirecciones,
          senal: AbortSignal.timeout(plazoMs),
        });
      } catch {
        // El puerto promete no rechazar: una URL ilegible, la red caída o el plazo vencido son «no se pudo».
        return undefined;
      }
    },
  };
}

/** Reglas 1 a 3: pide la URL y, mientras la respuesta sea una redirección permitida, la sigue a mano. */
async function descargarSeguiendoRedirecciones(url: string, limites: Limites): Promise<PaginaDescargada | undefined> {
  let actual = new URL(url);
  let redirecciones = 0;
  for (;;) {
    if (!ESQUEMAS_PERMITIDOS.has(actual.protocol)) return undefined;
    const respuesta = await fetch(actual, { redirect: 'manual', signal: limites.senal });
    if (!ESTADOS_DE_REDIRECCION.has(String(respuesta.status))) {
      if (!respuesta.ok) {
        await descartar(respuesta);
        return undefined;
      }
      return await leerPagina(respuesta, limites);
    }
    const destino = respuesta.headers.get('location');
    if (destino === null || redirecciones >= limites.maximoRedirecciones) {
      await descartar(respuesta);
      return undefined;
    }
    redirecciones += 1;
    // La `Location` puede ser relativa: se resuelve contra la URL que acaba de contestar.
    actual = new URL(destino, actual);
    await respuesta.body?.cancel();
  }
}

/** Cierra la respuesta sin leerla, para no dejar la conexión abierta. */
async function descartar(respuesta: Response): Promise<void> {
  await respuesta.body?.cancel();
}

/** Regla 4: lee el cuerpo a trozos y se detiene en cuanto pasa del máximo, sin esperar a tenerlo entero. */
async function leerPagina(respuesta: Response, limites: Limites): Promise<PaginaDescargada | undefined> {
  const declarado = respuesta.headers.get('content-length');
  if (declarado !== null && Number(declarado) > limites.maximoBytes) {
    await descartar(respuesta);
    return undefined;
  }
  const bytes = await leerCuerpo(respuesta, limites.maximoBytes);
  if (bytes === undefined) return undefined;
  return { tipoContenido: respuesta.headers.get('content-type') ?? '', bytes };
}

/** El cuerpo entero, o `undefined` (y la lectura cancelada) si pasa de `maximoBytes`. Un cuerpo vacío da 0 bytes. */
async function leerCuerpo(respuesta: Response, maximoBytes: number): Promise<Uint8Array | undefined> {
  if (respuesta.body === null) return new Uint8Array(0);
  const lector = respuesta.body.getReader();
  const trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const lectura: ReadableStreamReadResult<Uint8Array> = await lector.read();
    if (lectura.done) break;
    const { value } = lectura;
    total += value.length;
    if (total > maximoBytes) {
      await lector.cancel();
      return undefined;
    }
    trozos.push(value);
  }
  return unir(trozos, total);
}

/** Junta los trozos en un solo `Uint8Array` de `total` bytes. */
function unir(trozos: readonly Uint8Array[], total: number): Uint8Array {
  const unido = new Uint8Array(total);
  let desplazamiento = 0;
  for (const trozo of trozos) {
    unido.set(trozo, desplazamiento);
    desplazamiento += trozo.length;
  }
  return unido;
}
