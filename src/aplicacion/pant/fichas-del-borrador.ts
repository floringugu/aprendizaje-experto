import type { ItemContenido } from '../comun/contenido.ts';
import { pendientesDelBorrador, type BorradorDominio, type Pendiente } from '../mate/mesa.ts';

// Lo que la pantalla «Revisión del material» enseña de cada pieza pendiente del borrador (ticket
// `pant-pantallas-material`). `abrirRevision` (MATE) da solo el id, el tipo y las marcas de cada pieza; el texto que se
// lee y el diagrama salen de aquí. Es lógica pura sobre el borrador: no escribe nada.

const SEPARADOR = ' / ';

/** Lo que tienen todas las fichas. */
interface FichaBase {
  readonly id: string;
  /** Si la pieza trae un `diagrama` (solo los objetivos y los ejemplos resueltos pueden). */
  readonly tieneDiagrama: boolean;
  /** Si la pieza trae `fuente`: sin ella no hay «Ver fuente». */
  readonly tieneFuente: boolean;
}

/**
 * Una pieza pendiente, tal como se lee en la revisión:
 * - `objetivo`: `texto` es su `instruccion`;
 * - `ejemplo`: sus `pasos`, en orden;
 * - `item`: `texto` es el `enunciado`, `respuesta` la correcta como texto (para opciones, la `correcta`; para texto
 *   libre, las `aceptadas` separadas por « / »; para numérica, el `valor` con sus `unidades` separadas por « / » si las
 *   hay) y `feedback`;
 * - `categoria`: `texto` es su `descripcion`;
 * - `tarea`: `texto` es el `enunciado`, y `antesDe` el id de la tarea delante de la cual va, si lo trae.
 */
export type FichaDePieza = FichaBase &
  (
    | { readonly tipo: 'objetivo'; readonly texto: string }
    | { readonly tipo: 'ejemplo'; readonly pasos: readonly string[] }
    | { readonly tipo: 'item'; readonly texto: string; readonly respuesta: string; readonly feedback: string }
    | { readonly tipo: 'categoria'; readonly texto: string }
    | { readonly tipo: 'tarea'; readonly texto: string; readonly antesDe?: string }
  );

/**
 * Una ficha por cada pieza pendiente del borrador, en el orden de `pendientesDelBorrador` (mesa.ts): los objetivos,
 * cada uno seguido de sus ejemplos; los ejemplos que van aparte; los ítems; las categorías; las tareas. Sin borrador
 * (todo vacío), una lista vacía. Los ids no se repiten, porque `leerMesa` ya lo rechaza.
 */
export function fichasDelBorrador(borrador: BorradorDominio): readonly FichaDePieza[] {
  return pendientesDelBorrador(borrador).map(fichaDe);
}

/** La ficha de una pieza pendiente: según su tipo, el texto que la pantalla enseña de ella. */
function fichaDe(pendiente: Pendiente): FichaDePieza {
  const { pieza } = pendiente;
  const base = {
    id: pieza.id,
    tieneDiagrama: diagramaDe(pendiente) !== undefined,
    tieneFuente: pieza.fuente !== undefined,
  };
  switch (pendiente.tipo) {
    case 'objetivo':
      return { ...base, tipo: 'objetivo', texto: pendiente.pieza.instruccion };
    case 'ejemplo':
      return { ...base, tipo: 'ejemplo', pasos: pendiente.pieza.pasos };
    case 'item':
      return {
        ...base,
        tipo: 'item',
        texto: pendiente.pieza.enunciado,
        respuesta: respuestaComoTexto(pendiente.pieza),
        feedback: pendiente.pieza.feedback,
      };
    case 'categoria':
      return { ...base, tipo: 'categoria', texto: pendiente.pieza.descripcion };
    case 'tarea':
      // `antes_de` solo está en las tareas del borrador; sin él, la ficha no lleva `antesDe` (ni con `undefined`).
      return pendiente.pieza.antes_de === undefined
        ? { ...base, tipo: 'tarea', texto: pendiente.pieza.enunciado }
        : { ...base, tipo: 'tarea', texto: pendiente.pieza.enunciado, antesDe: pendiente.pieza.antes_de };
  }
}

/** La respuesta correcta de un ítem como una línea de texto, sea cual sea su forma (ver `FichaDePieza`). */
function respuestaComoTexto({ respuesta }: ItemContenido): string {
  if ('correcta' in respuesta) {
    return respuesta.correcta;
  }
  if ('aceptadas' in respuesta) {
    return respuesta.aceptadas.join(SEPARADOR);
  }
  const unidades = respuesta.unidades ?? [];
  // Sin unidades (ausentes o lista vacía) la respuesta es solo el número.
  return unidades.length === 0 ? String(respuesta.valor) : `${String(respuesta.valor)} ${unidades.join(SEPARADOR)}`;
}

/** El diagrama de una pieza pendiente: solo los objetivos y los ejemplos pueden traerlo. */
function diagramaDe(pendiente: Pendiente): string | undefined {
  return pendiente.tipo === 'objetivo' || pendiente.tipo === 'ejemplo' ? pendiente.pieza.diagrama : undefined;
}

/**
 * El `diagrama` (el texto del SVG, sin tocarlo) de la pieza pendiente con ese id, o `undefined` si la pieza no existe
 * en el borrador o no lo trae. Es lo que sirve la ruta de la imagen; el saneado no es cosa suya: el navegador pinta
 * el SVG como `<img>`, donde no ejecuta nada (decisión 8).
 */
export function diagramaDeLaPieza(borrador: BorradorDominio, id: string): string | undefined {
  const encontrada = pendientesDelBorrador(borrador).find(({ pieza }) => pieza.id === id);
  return encontrada === undefined ? undefined : diagramaDe(encontrada);
}
