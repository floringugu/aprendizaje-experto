// El orden en que se practican las tareas (TARE-1.1, TARE-1.4): el del contenido, que el autor escribe de menos a
// más difícil. Sin estado: quien llama le da el orden y lo practicado.

/**
 * La primera de `tareas` (las aprobadas, en el orden del contenido) cuyo id no está en `practicadas`; `undefined` si
 * todas lo están o no hay ninguna. Un id de `practicadas` que no es de ninguna tarea (salió del contenido) no cuenta
 * ni estorba.
 */
export function siguienteTareaPorPracticar<T extends { readonly id: string }>(
  tareas: readonly T[],
  practicadas: ReadonlySet<string>,
): T | undefined {
  return tareas.find(({ id }) => !practicadas.has(id));
}
