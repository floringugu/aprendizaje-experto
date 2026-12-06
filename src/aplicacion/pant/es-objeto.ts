/**
 * Si `valor` es un objeto con sus campos sin comprobar: ni `null` ni una lista, que en JavaScript también son `object`. Lo que llega
 * de un fichero o de una petición puede ser cualquier cosa, y el tipo no lo garantiza.
 */
export function esObjeto(valor: unknown): valor is Readonly<Record<string, unknown>> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}
