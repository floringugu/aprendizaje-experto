import type { Ficheros } from '../comun/puertos.ts';
import { esTemaBase } from '../../dominio/pant/temas-de-fabrica.ts';
import { leerBorrador } from './borrador-de-tema.ts';
import { escribirPreferencias, leerObjetoDePreferencias } from './preferencias.ts';
import { esObjeto } from './es-objeto.ts';
import type { BorradorDeTema } from './temas.ts';

// Lo que `preferencias.json` guarda de los temas (PANT-4 a PANT-8), junto a `tema` y `vibracion` (PANT-3): `temaElegido` y
// `temasPersonales`. Un solo fichero para las preferencias, así que quien escribe uno de los dos grupos no borra el otro.

/** Un tema personal guardado: su nombre y lo que decidió la persona; los colores se calculan al verlo (PANT-5). */
export interface TemaPersonalGuardado {
  readonly nombre: string;
  readonly borrador: BorradorDeTema;
}

/** Los temas guardados: el nombre del elegido y los personales en el orden en que se guardaron. */
export interface TemasGuardados {
  readonly elegido: string;
  readonly personales: readonly TemaPersonalGuardado[];
}

/** Lo que valen los temas sin fichero, o sin los campos de los temas: Base elegido y ningún tema personal (PANT-4.2). */
export const TEMAS_POR_DEFECTO: TemasGuardados = { elegido: 'Base', personales: [] };

/**
 * Los temas de `preferencias.json`, leído en cada llamada. Un fichero que no es JSON, o un campo que falta o no es válido, vale lo
 * de `TEMAS_POR_DEFECTO`; un tema personal mal formado se ignora sin tirar los demás. Si el elegido no es ni uno de los cuatro de
 * fábrica ni uno de los personales que quedan, vale Base.
 */
export function leerTemasGuardados(ficheros: Ficheros): TemasGuardados {
  const guardadas = leerObjetoDePreferencias(ficheros);
  if (guardadas === undefined) {
    return TEMAS_POR_DEFECTO;
  }
  const personales = personalesDe(guardadas['temasPersonales']);
  const elegido = guardadas['temaElegido'];
  const existe =
    typeof elegido === 'string' && (esTemaBase(elegido) || personales.some(({ nombre }) => nombre === elegido));
  return { elegido: existe ? elegido : TEMAS_POR_DEFECTO.elegido, personales };
}

/** El tema personal que lleva `guardado`, o nada si no tiene nombre en texto o su borrador no es válido. */
function personalDe(guardado: unknown): readonly TemaPersonalGuardado[] {
  if (!esObjeto(guardado) || typeof guardado['nombre'] !== 'string') {
    return [];
  }
  const borrador = leerBorrador(guardado['borrador']);
  return borrador.ok ? [{ nombre: guardado['nombre'], borrador: borrador.valor }] : [];
}

/**
 * Los temas personales de la lista guardada, en su orden. Se ignoran los mal formados y los que repiten un nombre de fábrica o el de
 * uno anterior: el selector no puede tener dos temas con el mismo nombre, y el fichero se puede haber editado a mano.
 */
function personalesDe(guardados: unknown): readonly TemaPersonalGuardado[] {
  const leidos = Array.isArray(guardados) ? (guardados as readonly unknown[]).flatMap(personalDe) : [];
  return leidos.filter(
    ({ nombre }, posicion) => !esTemaBase(nombre) && leidos.findIndex((otro) => otro.nombre === nombre) === posicion,
  );
}

/**
 * Escribe `temaElegido` y `temasPersonales` en `preferencias.json` sin tocar ninguna otra clave del objeto (`tema`, `vibracion`…).
 * Si el fichero no existe o no es un objeto JSON, lo crea solo con estas dos claves.
 */
export function guardarTemasGuardados(ficheros: Ficheros, temas: TemasGuardados): void {
  escribirPreferencias(ficheros, { temaElegido: temas.elegido, temasPersonales: temas.personales });
}
