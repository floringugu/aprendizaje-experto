// Cómo se alternan los ejemplos resueltos y los problemas en la sesión de un objetivo con ayuda (AYUD-1).

/** Una pieza de la sesión alternada, en el orden en que se presenta. */
export type PiezaAlternada<Ejemplo, Item> =
  { readonly tipo: 'ejemplo'; readonly ejemplo: Ejemplo } | { readonly tipo: 'item'; readonly item: Item };

/**
 * Los ítems en su orden, con un ejemplo resuelto delante de cada problema (AYUD-1.1): nunca dos ejemplos
 * seguidos, y un problema siempre va precedido de un ejemplo. Los ejemplos se reparten por turnos, en su
 * orden, y vuelven a empezar si hay más problemas que ejemplos, así que un objetivo con un solo ejemplo
 * lo repite delante de cada problema. Lo que no es problema (`esProblema` falso, un hecho) va donde está,
 * sin ejemplo: el ejemplo enseña a resolver un problema. Sin ejemplos, devuelve los ítems tal cual (AYUD-1.3).
 * No cambia ninguna de las dos listas.
 */
export function alternarEjemplosYProblemas<Ejemplo, Item>(
  ejemplos: readonly Ejemplo[],
  items: readonly Item[],
  esProblema: (item: Item) => boolean,
): readonly PiezaAlternada<Ejemplo, Item>[] {
  const piezas: PiezaAlternada<Ejemplo, Item>[] = [];
  // Cuántos ejemplos se han puesto: solo avanza al poner uno, así que un hecho no gasta turno.
  let puestos = 0;
  for (const item of items) {
    // Sin ejemplos, `puestos % 0` es NaN y `ejemplos[NaN]` es undefined: no se pone ninguno (AYUD-1.3).
    const ejemplo = esProblema(item) ? ejemplos[puestos % ejemplos.length] : undefined;
    if (ejemplo !== undefined) {
      piezas.push({ tipo: 'ejemplo', ejemplo });
      puestos += 1;
    }
    piezas.push({ tipo: 'item', item });
  }
  return piezas;
}
