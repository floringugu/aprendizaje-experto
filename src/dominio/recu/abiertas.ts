import type { AbiertaCorregida } from '../tare/correccion-abierta.ts';

// Las reglas de una pregunta abierta de la práctica (RECU-7) que no dependen de la IA: cuándo una respuesta está
// en blanco y qué deja en el intento cada resultado. La mediana por criterio y la nota dudosa son de
// `dominio/tare/correccion-abierta.ts`, compartidas con el examen final.

/**
 * Si la respuesta a una pregunta abierta está en blanco: vacía o solo con espacios, tabuladores o saltos de línea.
 * Una respuesta en blanco se rechaza sin llamar a la IA (@RECU-7.2).
 */
export function estaEnBlanco(respuesta: string): boolean {
  // `trim` quita espacios, tabuladores y saltos de línea de los dos extremos: si no queda nada, no había texto.
  return respuesta.trim() === '';
}

/**
 * Lo que una pregunta abierta corregida deja en el intento: `true` si es acertada, `false` si es fallada, y
 * `undefined` si la nota es dudosa, que no deja intento ni fila en respuestas.csv (@RECU-7.5 a @RECU-7.7).
 */
export function aciertoDeLaAbierta(resultado: AbiertaCorregida['resultado']): boolean | undefined {
  // La nota dudosa no es ni acierto ni fallo: `undefined` avisa a quien llama de que no hay intento que anotar.
  if (resultado === 'dudosa') {
    return undefined;
  }
  return resultado === 'acertada';
}
