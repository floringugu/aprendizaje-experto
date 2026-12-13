// La escala tipográfica de `DESIGN.md`, «Tipografía», solo con lo que usa la app hoy (la familia, Inter, está en
// `tipografia.ts`). El tamaño del título sigue el `clamp()` de `medidas.css`, y un test lo compara con él.
import { acotar } from './medidas.ts';

/** El título de la pantalla (`h1`), `--texto-h1`: `clamp(26px, 16px + 3.9vw, 32px)`. */
export function tamanoDelTitulo(ancho: number): number {
  return acotar(26, 0.039 * ancho + 16, 32);
}

/** El título: interlineado 1,15 y tracking −0,02 em (DESIGN.md, «Tipografía»). */
export const INTERLINEADO_DEL_TITULO = 1.15;
export const TRACKING_DEL_TITULO = -0.02;

/** El cuerpo: 16 con interlineado 1,5. */
export const TAMANO_DEL_CUERPO = 16;
export const INTERLINEADO_DEL_CUERPO = 1.5;
/** Pestañas y etiquetas: 14. */
export const TAMANO_PEQUENO = 14;
