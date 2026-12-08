import type { FichaDePieza } from '../../../../../src/aplicacion/pant/fichas-del-borrador.ts';
import type { PiezaDeRevision } from '../../../../../src/interfaz/pantallas/material/vista-revision.ts';

// Una pieza sencilla de la Revisión del material para los tests del cuerpo. No es un fichero de tests: vitest solo recoge
// los *.test.ts.

/** Una pieza sencilla: un ítem sin marcas ni fuente. */
export function itemDe(id: string): PiezaDeRevision {
  const ficha: FichaDePieza = {
    id,
    tipo: 'item',
    texto: `Enunciado de ${id}`,
    respuesta: 'a',
    feedback: 'f',
    tieneDiagrama: false,
    tieneFuente: false,
  };
  return { ficha, marcas: [], reservado: false };
}
