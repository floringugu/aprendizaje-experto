import type { Ficheros } from '../comun/puertos.ts';
import type { Resultado } from '../comun/resultado.ts';
import { codificarJson, leerJson } from '../mate/mesa-guardada.ts';
import { esObjeto } from './es-objeto.ts';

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
 * El objeto de `preferencias.json`, con sus campos sin comprobar, o `undefined` si no hay fichero, no es JSON o no es un objeto.
 * Lo leen las preferencias (PANT-3) y los temas (PANT-4 a PANT-8), que comparten el fichero.
 */
export function leerObjetoDePreferencias(ficheros: Ficheros): Readonly<Record<string, unknown>> | undefined {
  const bytes = ficheros.leer(RUTA_DE_PREFERENCIAS);
  if (bytes === undefined) {
    return undefined;
  }
  let json: unknown;
  try {
    json = leerJson(bytes);
  } catch (error) {
    // `JSON.parse` solo lanza `SyntaxError` con un texto que no es JSON; cualquier otro error no es de esto.
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
    return undefined;
  }
  return esObjeto(json) ? json : undefined;
}

/**
 * Escribe `cambios` en `preferencias.json` sobre lo que ya hay: las claves que no están en `cambios` se conservan, también las
 * que no conoce quien escribe (las preferencias no borran los temas, ni los temas las preferencias).
 */
export function escribirPreferencias(ficheros: Ficheros, cambios: Readonly<Record<string, unknown>>): void {
  ficheros.escribir(RUTA_DE_PREFERENCIAS, codificarJson({ ...leerObjetoDePreferencias(ficheros), ...cambios }));
}

/**
 * Las preferencias de `preferencias.json`, leído en cada llamada: cada campo que falta o no es válido vale
 * el de `PREFERENCIAS_POR_DEFECTO`, y un fichero que no es JSON o no es un objeto vale todo por defecto.
 * Las comparten `consultarPreferencias` y `abrirPantalla` (la pantalla de Ajustes).
 */
export function leerPreferencias(ficheros: Ficheros): Preferencias {
  const guardadas = leerObjetoDePreferencias(ficheros);
  if (guardadas === undefined) {
    return PREFERENCIAS_POR_DEFECTO;
  }
  return {
    tema: esTema(guardadas['tema']) ? guardadas['tema'] : PREFERENCIAS_POR_DEFECTO.tema,
    vibracion:
      typeof guardadas['vibracion'] === 'boolean' ? guardadas['vibracion'] : PREFERENCIAS_POR_DEFECTO.vibracion,
  };
}

/** Donde se guardan las preferencias, relativo a la carpeta de datos. */
const RUTA_DE_PREFERENCIAS = 'preferencias.json';

const TEMAS: readonly unknown[] = ['automatico', 'claro', 'oscuro'];

/** Si `valor` es uno de los tres temas: en runtime puede llegar cualquier cosa, el tipo no lo garantiza. */
export function esTema(valor: unknown): valor is Tema {
  return TEMAS.includes(valor);
}
