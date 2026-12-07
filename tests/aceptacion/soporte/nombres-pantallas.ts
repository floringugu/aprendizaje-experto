import assert from 'node:assert/strict';
import type { Mundo } from './mundo.ts';
import { filaConNombreDe } from './rangos-pant.ts';

// Lo que comparten los pasos de PANT-14: lo que dice cada pantalla de un objetivo. Cada lector da el texto y el icono que la
// pantalla enseña de él, o `undefined` si el caso de uso no los lleva; así el paso falla por la comprobación y no por un
// campo que falte. Los campos son provisionales, como los de `soporte/rangos-pant.ts`.

/** Lo que enseña una pantalla de un objetivo: su texto y, donde lleva iconos, el icono de su tema. */
export interface LoQueDice {
  readonly texto: string | undefined;
  readonly icono?: string | undefined;
}

/** Los lectores de las pantallas que se abren con «la persona abre la pantalla «Progreso»…» (PANT-14.2 y 14.3). */
const LECTORES_DE_PROGRESO: Readonly<Record<string, (actual: Mundo, objetivo: string) => LoQueDice>> = {
  'la fila de': (actual, objetivo) => {
    const fila = filaConNombreDe(actual, objetivo);
    return { texto: fila.nombre, icono: fila.icono };
  },
  'la parada y la fila de': (actual, objetivo) => {
    const fila = filaConNombreDe(actual, objetivo);
    return { texto: fila.nombre, icono: fila.icono };
  },
};

/** Lo que dice la parte de «Progreso» que nombra `dónde` («la fila de», «la parada y la fila de») del objetivo. */
export function loQueDiceProgreso(actual: Mundo, peticion: { donde: string; objetivo: string }): LoQueDice {
  const lector = LECTORES_DE_PROGRESO[peticion.donde];
  assert.ok(lector !== undefined, `ninguna parte de «Progreso» llamada «${peticion.donde}»`);
  return lector(actual, peticion.objetivo);
}

/** Comprueba lo que dijo la pantalla y lo apunta, para el «no dice» que viene después. */
export function comprobarLoQueDice(actual: Mundo, visto: LoQueDice, esperado: { texto: string; icono?: string }): void {
  actual.nombresEIconos.dicho = visto.texto;
  assert.equal(visto.texto, esperado.texto);
  if (esperado.icono !== undefined) {
    assert.equal(visto.icono, esperado.icono, `El icono de «${esperado.texto}»`);
  }
}
