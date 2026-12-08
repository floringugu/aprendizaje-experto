// Quitar una propiedad de un objeto sin dejarla a `undefined`: el JSON que se guarda no debe llevar la clave.

/** Una copia del origen sin esa propiedad (no con ella a `undefined`): el JSON que se guarda no la lleva. */
export function sinPropiedad<Origen extends object, Clave extends keyof Origen>(
  origen: Origen,
  clave: Clave,
): Omit<Origen, Clave> {
  return Object.fromEntries(Object.entries(origen).filter(([nombre]) => nombre !== clave)) as Omit<Origen, Clave>;
}
