/** Todas las claves de un valor anidado, a cualquier profundidad (para buscar nombres prohibidos en un modelo). */
export function claves(valor: unknown): string[] {
  if (typeof valor !== 'object' || valor === null) {
    return [];
  }
  return Object.entries(valor).flatMap(([clave, dentro]) => [clave, ...claves(dentro)]);
}
