// El orden en que se practican las tareas (TARE-1.1, TARE-1.4): el del contenido, que el autor escribe de menos a
// más difícil. Sin estado: quien llama le da el orden y lo practicado.

/**
 * El primer id de `ids` (las tareas aprobadas, en el orden del contenido) que no está en `practicadas`; `undefined` si
 * todas lo están o `ids` está vacío. Un id de `practicadas` que no está en `ids` (una tarea que salió del contenido) no
 * cuenta ni estorba.
 */
export function siguienteTareaPorPracticar(
  ids: readonly string[],
  practicadas: ReadonlySet<string>,
): string | undefined {
  return ids.find((id) => !practicadas.has(id));
}
