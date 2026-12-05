import type { Ficheros } from '../comun/puertos.ts';
import type { Resultado } from '../comun/resultado.ts';
import { leerJson } from '../mate/mesa-guardada.ts';

// Las preferencias de la persona (PANT-3), en `preferencias.json`. No se llaman «ajustes»: ese nombre ya es
// de MATE-8.5 (`consultarAjustes`, la sesión de Claude Code).

export type Tema = 'automatico' | 'claro' | 'oscuro';

export interface Preferencias {
  readonly tema: Tema;
  readonly vibracion: boolean;
}

export interface CasosDePreferencias {
  /**
   * Las preferencias guardadas. Sin fichero valen `automatico` y vibración encendida (PANT-3.1); un valor
   * no válido en el fichero se ignora y vale el de ese campo por defecto.
   */
  consultarPreferencias(): Preferencias;
  /** Cambia los campos que se pasan, los guarda y devuelve las preferencias resultantes (PANT-3.2). */
  cambiarPreferencias(cambios: Partial<Preferencias>): Resultado<Preferencias>;
}

/** Lo que valen las preferencias sin fichero, o los campos del fichero que no valen (PANT-3.1). */
const PREFERENCIAS_POR_DEFECTO: Preferencias = { tema: 'automatico', vibracion: true };

/**
 * Las preferencias de `preferencias.json`, leído en cada llamada: cada campo que falta o no es válido vale
 * el de `PREFERENCIAS_POR_DEFECTO`, y un fichero que no es JSON o no es un objeto vale todo por defecto.
 * Las comparten `consultarPreferencias` y `abrirPantalla` (la pantalla de Ajustes).
 */
export function leerPreferencias(ficheros: Ficheros): Preferencias {
  const bytes = ficheros.leer(RUTA_DE_PREFERENCIAS);
  if (bytes === undefined) {
    return PREFERENCIAS_POR_DEFECTO;
  }
  let json: unknown;
  try {
    json = leerJson(bytes);
  } catch (error) {
    // `JSON.parse` solo lanza `SyntaxError` con un texto que no es JSON; cualquier otro error no es de esto.
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
    return PREFERENCIAS_POR_DEFECTO;
  }
  if (typeof json !== 'object' || json === null) {
    return PREFERENCIAS_POR_DEFECTO;
  }
  const guardadas = json as Record<string, unknown>;
  return {
    tema: esTema(guardadas['tema']) ? guardadas['tema'] : PREFERENCIAS_POR_DEFECTO.tema,
    vibracion:
      typeof guardadas['vibracion'] === 'boolean' ? guardadas['vibracion'] : PREFERENCIAS_POR_DEFECTO.vibracion,
  };
}

/** Donde se guardan las preferencias, relativo a la carpeta de datos. */
export const RUTA_DE_PREFERENCIAS = 'preferencias.json';

const TEMAS: readonly unknown[] = ['automatico', 'claro', 'oscuro'];

/** Si `valor` es uno de los tres temas: en runtime puede llegar cualquier cosa, el tipo no lo garantiza. */
export function esTema(valor: unknown): valor is Tema {
  return TEMAS.includes(valor);
}
