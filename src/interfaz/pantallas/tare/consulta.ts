// Lo que comparten las pantallas de las tareas de práctica y la corrección del examen al leer la consulta y al escribir sus rutas
// (ticket `tare-practica-pantallas`).

const PRIMER_CRITERIO = 1;
/** Un entero con signo opcional: `Number('')` da 0 y `Number('1.5')` no es entero, así que se mira el texto antes. */
const ENTERO = /^-?\d+$/u;

/** El entero del parámetro `criterio` de la consulta; sin él o con algo que no es un entero, 1 (la vista lo acota al rango). */
export function criterioDeLaConsulta(parametros: URLSearchParams): number {
  const texto = parametros.get('criterio');
  return texto !== null && ENTERO.test(texto) ? Number(texto) : PRIMER_CRITERIO;
}

/** Los parámetros `dominio` y `tarea` de la consulta o del formulario, o `undefined` si falta alguno. */
export function dominioYTarea(
  parametros: URLSearchParams,
): { readonly dominio: string; readonly tarea: string } | undefined {
  const dominio = parametros.get('dominio');
  const tarea = parametros.get('tarea');
  return dominio === null || tarea === null ? undefined : { dominio, tarea };
}

/** `<ruta>?dominio=<d>&tarea=<id>` más `&<clave>=<valor>` por cada extra, con `encodeURIComponent` en los valores; sin escapar para HTML. */
export function rutaDeLaTarea(
  ruta: string,
  { dominio, tarea }: { readonly dominio: string; readonly tarea: string },
  extra: Readonly<Record<string, string>> = {},
): string {
  const base = `${ruta}?dominio=${encodeURIComponent(dominio)}&tarea=${encodeURIComponent(tarea)}`;
  const claves = Object.entries(extra).map(([clave, valor]) => `&${clave}=${encodeURIComponent(valor)}`);
  return base + claves.join('');
}
