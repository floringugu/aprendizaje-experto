import type { ClavePaso } from '../../../dominio/bucl/pasos.ts';
import { escapar } from '../../render/documento.ts';
import { NOMBRE_DEL_PASO } from './marco.ts';

// La ficha de entrada del bucle semanal (paso 0 de la maqueta): sale con `entrada=1` cuando el bucle va en el primer paso
// (`docs/tickets/bucl-pantallas.md`, «## Diseño»). Maqueta: `docs/areas/BUCL/maquetas/Main.dc.html`.

/**
 * La ficha de entrada, `<article class="ficha">` con:
 * - `<p class="etiqueta texto-suave">Antes de practicar</p>`;
 * - `<h2 class="ficha__texto">Toca la revisión de la semana</h2>`;
 * - `<p>Son cinco pasos, uno por ficha. Si sales a medias, la próxima vez sigues en el paso en que lo dejaste.</p>`;
 * - `<ol class="bucle__indice">` con un `<li>` por paso de `pasos`, en orden: `<span class="bucle__numero">` con el número y el
 *   nombre del paso (`NOMBRE_DEL_PASO` de `marco.ts`).
 */
export function cuerpoDeEntrada(pasos: readonly ClavePaso[]): string {
  const indice = pasos
    .map(
      (paso, posicion) =>
        `<li><span class="bucle__numero">${String(posicion + 1)}</span>${escapar(NOMBRE_DEL_PASO[paso])}</li>`,
    )
    .join('');
  return (
    '<article class="ficha"><p class="etiqueta texto-suave">Antes de practicar</p>' +
    '<h2 class="ficha__texto">Toca la revisión de la semana</h2>' +
    '<p>Son cinco pasos, uno por ficha. Si sales a medias, la próxima vez sigues en el paso en que lo dejaste.</p>' +
    `<ol class="bucle__indice">${indice}</ol></article>`
  );
}

/**
 * El pie de la entrada: `<div class="fichas__pie">` con el enlace
 * `<a class="boton boton--ancho" href="/bucle?dominio=<d>&ver=resultados">Empezar</a>` (dominio con `encodeURIComponent`,
 * `href` escapado con `escapar`).
 */
export function pieDeEntrada(dominio: string): string {
  const direccion = `/bucle?dominio=${encodeURIComponent(dominio)}&ver=resultados`;
  return `<div class="fichas__pie"><a class="boton boton--ancho" href="${escapar(direccion)}">Empezar</a></div>`;
}
