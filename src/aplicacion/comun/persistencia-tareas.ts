import type { TareasDelDominio } from '../tare/estado-tareas.ts';
import { ausente, falla } from './persistencia-lectura.ts';
import type { Registro } from './persistencia-lectura.ts';

// Las tareas practicadas en `progreso.json` (TARE-1): la propiedad `tareas` de cada dominio,
//
//   "tareas"?: [ "<id de tarea>", … ]      en el orden en que se practicaron
//
// Es opcional: quien nunca ha pedido una tarea no la tiene, y un fichero anterior carga sin ninguna practicada.

/**
 * Recarga las tareas practicadas del dominio con `restaurar`. Sin `tareas`, ninguna. Lanza `FormatoRoto` (con `falla`, que
 * nombra el lugar) si `tareas` no es una lista de textos. Un id que ya no es de ninguna tarea del contenido se conserva.
 */
export function cargarTareas(tareas: TareasDelDominio, dominio: Registro, prefijo: string): void {
  tareas.restaurar(ausente(dominio, 'tareas') ? [] : listaDeTextos(dominio, 'tareas', prefijo));
}

/** Una lista de textos; cualquier otra cosa, o un elemento que no sea texto, es un fichero roto. */
function listaDeTextos(dominio: Registro, propiedad: string, prefijo: string): string[] {
  const lista: unknown = dominio[propiedad];
  if (!Array.isArray(lista)) {
    return falla(prefijo, propiedad);
  }
  const elementos: readonly unknown[] = lista;
  return elementos.map((elemento, posicion) =>
    typeof elemento === 'string' ? elemento : falla(prefijo, `${propiedad}[${String(posicion)}]`),
  );
}

/** Las tareas practicadas como van en el fichero. Sin ninguna no se escribe `tareas`: el fichero es el de antes de TARE-1. */
export function tareasAJson(tareas: TareasDelDominio): { readonly tareas?: unknown } {
  return tareas.practicadas.size === 0 ? {} : { tareas: [...tareas.practicadas] };
}
