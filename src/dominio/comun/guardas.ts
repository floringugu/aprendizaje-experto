// Las guardas de tipo que comparten quienes leen un JSON que llega de fuera (la IA, un fichero): `unknown` entra, y
// si la guarda dice `true`, TypeScript ya sabe qué hay dentro.

/**
 * Si `valor` es un objeto JSON con sus campos sin comprobar: ni `null` ni una lista, que en JavaScript también son
 * `object` pero donde va un objeto no valen.
 */
export const esRegistro = (valor: unknown): valor is Readonly<Record<string, unknown>> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

/** Si `valor` es una lista (de lo que sea). */
export const esLista = (valor: unknown): valor is readonly unknown[] => Array.isArray(valor);

/** Si `valor` es un número entero de 0 en adelante. `Number.isInteger` ya descarta lo que no es un número (`'1'`, `NaN`, `Infinity`). */
export const esEnteroNoNegativo = (valor: unknown): valor is number => Number.isInteger(valor) && Number(valor) >= 0;
