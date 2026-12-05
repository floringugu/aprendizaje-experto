import { FALLOS_SEGUIDOS_QUE_PARAN_EL_SONDEO } from './constantes.ts';

// El sondeo de los avisos que cambian solos, sin DOM (decisión 6 de `pant-pantallas-material`; «Material y lo que
// tarda en el PC» de `docs/areas/PANT.md`). El elemento que cambia lleva `id` y `data-sondear`: mientras lo lleve,
// `principal.ts` vuelve a pedir la misma página, busca en ella el elemento con ese `id` y lo sustituye. Esta lógica
// decide qué pasa con cada respuesta; el DOM (`fetch`, `DOMParser`, sustituir el elemento) es de `principal.ts`.

/** Lo que dio una petición del sondeo. */
export type RespuestaDelSondeo =
  /** La página trae el elemento, con `data-sondear` o sin él, y su HTML es distinto del que hay. */
  | { readonly tipo: 'cambia'; readonly llevaMarca: boolean }
  /** La página trae el elemento y su HTML es el mismo: no hay nada que sustituir (no se pierde lo que se escribe en él). */
  | { readonly tipo: 'igual'; readonly llevaMarca: boolean }
  /** La página responde, pero ya no trae el elemento (la persona ya no está en esa pantalla, o el aviso desapareció). */
  | { readonly tipo: 'sin_elemento' }
  /** `fetch` rechazó o la respuesta no fue `ok`. */
  | { readonly tipo: 'fallo' };

/** Qué hacer tras una petición: si se sigue sondeando, si se sustituye el elemento y cuántos fallos seguidos lleva. */
export interface PasoDelSondeo {
  readonly seguir: boolean;
  readonly sustituir: boolean;
  readonly fallosSeguidos: number;
}

/**
 * Decide tras una respuesta, con los `fallosSeguidos` que llevaba antes:
 * - `cambia`: sustituye y sigue solo si el elemento nuevo lleva la marca; los fallos vuelven a 0;
 * - `igual`: no sustituye; sigue solo si lleva la marca; los fallos vuelven a 0;
 * - `sin_elemento`: no sustituye y se para (nada que actualizar);
 * - `fallo`: suma uno a los fallos y sigue, salvo que lleguen a `FALLOS_SEGUIDOS_QUE_PARAN_EL_SONDEO`: entonces se
 *   para. Un fallo nunca sustituye.
 */
export function pasoDelSondeo(respuesta: RespuestaDelSondeo, fallosSeguidos: number): PasoDelSondeo {
  switch (respuesta.tipo) {
    case 'cambia':
      return { seguir: respuesta.llevaMarca, sustituir: true, fallosSeguidos: 0 };
    case 'igual':
      return { seguir: respuesta.llevaMarca, sustituir: false, fallosSeguidos: 0 };
    case 'sin_elemento':
      // Nada que actualizar: no se cuenta como fallo, pero tampoco hay motivo para seguir preguntando.
      return { seguir: false, sustituir: false, fallosSeguidos: 0 };
    case 'fallo': {
      // El fallo número `FALLOS_SEGUIDOS_QUE_PARAN_EL_SONDEO` ya es el que para: se compara con `<`, no con `<=`.
      const fallos = fallosSeguidos + 1;
      return { seguir: fallos < FALLOS_SEGUIDOS_QUE_PARAN_EL_SONDEO, sustituir: false, fallosSeguidos: fallos };
    }
  }
}
