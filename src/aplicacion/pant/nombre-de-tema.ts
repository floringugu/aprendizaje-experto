import { esTemaBase } from '../../dominio/pant/temas-de-fabrica.ts';
import { rechazarPorCausa, type Resultado } from '../comun/resultado.ts';
import type { TemasGuardados } from './temas-guardados.ts';

// El nombre de un tema personal (PANT-5.8, PANT-5.9, PANT-8.4, PANT-8.9) y el nombre con el que se descarga su fichero (PANT-7.1).

/** El nombre del fichero cuando el del tema no deja ni una letra o un número con los que escribirlo. */
const NOMBRE_DE_FICHERO_POR_DEFECTO = 'tema';

/**
 * Por qué no vale `nombre` (ya sin espacios al principio ni al final) para un tema personal, o `undefined` si vale: está vacío
 * (`sin_nombre`) o ya lo tiene un tema de fábrica o personal (`nombre_repetido`). `reemplaza` es el tema que se edita o se
 * renombra: su propio nombre sí vale. Se distinguen las mayúsculas: «bosque» y «Bosque» son dos temas.
 */
export function rechazoDeNombre(
  temas: TemasGuardados,
  nombre: string,
  reemplaza: string | undefined,
): Resultado<never> | undefined {
  if (nombre === '') {
    return rechazarPorCausa('sin_nombre', 'El tema necesita un nombre.');
  }
  const repetido =
    esTemaBase(nombre) ||
    temas.personales.some((personal) => personal.nombre === nombre && personal.nombre !== reemplaza);
  return repetido ? rechazarPorCausa('nombre_repetido', `Ya hay un tema llamado «${nombre}».`) : undefined;
}

/**
 * El nombre con el que el navegador descarga el fichero de un tema: solo letras sin tilde, números, `_` y `-`, y termina en
 * `.json`. Lo demás (barras, puntos, espacios, emojis…) se cambia por `_`, para que el nombre del tema, que escribe la persona o
 * viene de un fichero, no pueda salir de la carpeta de descargas ni confundir al navegador.
 */
export function nombreDeFicheroSeguro(nombre: string): string {
  const seguro = nombre
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^A-Za-z0-9_-]+/gu, '_')
    .replace(/^_+|_+$/gu, '');
  return `${seguro === '' ? NOMBRE_DE_FICHERO_POR_DEFECTO : seguro}.json`;
}
