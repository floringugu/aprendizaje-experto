import { createHash } from 'node:crypto';
import type { Ficheros } from '../comun/puertos.ts';
import type { Resultado } from '../comun/resultado.ts';
import { leerJson } from '../mate/mesa-guardada.ts';

// Emparejar un móvil con el servidor (PANT-1). El servidor no usa HTTPS: la clave de un solo uso solo
// evita que otro dispositivo de la wifi de casa vea o cambie el progreso.

/** Lo que muestra el PC para que el móvil lo lea con la cámara. */
interface Emparejamiento {
  /** `<dirección>/entrar?clave=<clave>`, con la dirección de `Dependencias.direccion` (PANT-1.1). */
  readonly texto: string;
}

/** Un dispositivo emparejado: con su token entra sin repetir la clave (PANT-1.3). */
export interface DispositivoEmparejado {
  readonly dispositivo: string;
}

export interface CasosDeEmparejamiento {
  /**
   * Genera una clave de 128 bits y devuelve el texto del QR. Solo hay una clave viva: la nueva sustituye a la
   * anterior.
   */
  abrirEmparejamiento(): Emparejamiento;
  /**
   * Gasta la clave y devuelve el token del dispositivo, que se guarda en `dispositivos.json` (solo su hash,
   * y el emparejamiento sobrevive a un reinicio). Rechaza una clave que no es la viva o que ya se gastó
   * (PANT-1.4, PANT-1.5).
   */
  emparejar(peticion: { readonly clave: string }): Resultado<DispositivoEmparejado>;
}

/**
 * Si `dispositivo` es el token de un dispositivo emparejado (PANT-1.2): lo mira en `dispositivos.json`, que
 * guarda solo el hash SHA-256 de cada token, y lo lee en cada llamada. Sin token, o con uno que no está
 * emparejado, da `false`. Un `dispositivos.json` que no se puede leer cuenta como sin dispositivos: no
 * rompe a nadie, y emparejar de nuevo lo reescribe.
 */
export function dispositivoEmparejado(ficheros: Ficheros, dispositivo: string | undefined): boolean {
  if (dispositivo === undefined) {
    return false;
  }
  return leerHashesDeDispositivos(ficheros).includes(hashDelToken(dispositivo));
}

/** Donde se guardan los hashes de los dispositivos emparejados, relativo a la carpeta de datos. */
export const RUTA_DE_DISPOSITIVOS = 'dispositivos.json';

/** El SHA-256 en hexadecimal: lo que se guarda en lugar del token, que no se puede recuperar de él. */
export function hashDelToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Los hashes de `dispositivos.json` (`{ "version": 1, "dispositivos": [...] }`). Un fichero ausente, que no
 * es JSON o con otra forma cuenta como sin dispositivos; una entrada que no es texto se descarta.
 */
export function leerHashesDeDispositivos(ficheros: Ficheros): readonly string[] {
  const bytes = ficheros.leer(RUTA_DE_DISPOSITIVOS);
  if (bytes === undefined) {
    return [];
  }
  let json: unknown;
  try {
    json = leerJson(bytes);
  } catch (error) {
    // `JSON.parse` solo lanza `SyntaxError` con un texto que no es JSON; cualquier otro error no es de esto.
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
    return [];
  }
  return hashesDeLaForma(json);
}

function hashesDeLaForma(json: unknown): readonly string[] {
  if (typeof json !== 'object' || json === null || !('dispositivos' in json)) {
    return [];
  }
  const { dispositivos } = json;
  return Array.isArray(dispositivos) ? dispositivos.filter((hash): hash is string => typeof hash === 'string') : [];
}
