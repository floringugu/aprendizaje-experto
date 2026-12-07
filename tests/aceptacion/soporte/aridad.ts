// Cucumber compara los parámetros de la frase de un paso con `función.length`, que un resto de parámetros deja en 0, y la
// regla `max-params` del lint no deja declarar más de tres. Se declara el resto y se le da la aridad de la frase.
export function conAridad<Argumentos extends unknown[], Resultado>(
  parametros: number,
  paso: (...argumentos: Argumentos) => Resultado,
): (...argumentos: Argumentos) => Resultado {
  return Object.defineProperty((...argumentos: Argumentos) => paso(...argumentos), 'length', { value: parametros });
}
