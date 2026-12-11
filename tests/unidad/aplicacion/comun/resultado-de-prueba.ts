// Ayudas para los tests de los casos de uso: sacar el valor de un `Resultado` aceptado o el rechazo de uno rechazado,
// y fallar con un mensaje claro si no es lo esperado. No es un fichero de tests: vitest solo recoge los *.test.ts.
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';

/** El valor del resultado, o un error claro si se rechazó. */
export function aceptado<T>(resultado: Resultado<T>): T {
  if (resultado.ok) {
    return resultado.valor;
  }
  throw new Error(`Se esperaba un resultado aceptado y se rechazó: ${resultado.motivo}`);
}

/** El rechazo, o un error claro si se aceptó. */
export function rechazado<T>(resultado: Resultado<T>): Extract<Resultado<T>, { ok: false }> {
  if (resultado.ok) {
    throw new Error('Se esperaba un rechazo y se aceptó el resultado');
  }
  return resultado;
}
