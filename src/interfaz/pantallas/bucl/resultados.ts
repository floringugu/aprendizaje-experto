import type { ModeloDeBucle, ResultadoDeObjetivo } from '../../../aplicacion/pant/pantalla-bucle.ts';
import { escapar } from '../../render/documento.ts';
import { desplegable, etiquetaDelPaso } from './marco.ts';

// El paso 1 del bucle semanal, «Resultados» (BUCL-1; `docs/tickets/bucl-pantallas.md`, «## Diseño» y la duda del recuento).
// Maqueta: `docs/areas/BUCL/maquetas/Main.dc.html`, líneas 70-95.

const QUE_CUENTA_AQUI =
  '<p>Solo los problemas que respondiste sin ayuda esta semana. No cuentan las prepreguntas ni el primer intento de un tema nuevo.</p>';

/** Un objetivo: su nombre y su porcentaje, y debajo la barra (el `aria-label` la hace legible sin verla). */
function resultadoDelObjetivo(resultado: ResultadoDeObjetivo): string {
  const objetivo = escapar(resultado.objetivo);
  const valor = `${String(resultado.porcentaje)} %`;
  return (
    `<div class="bucle__resultado"><span class="bucle__objetivo">${objetivo}</span><span class="bucle__valor">${valor}</span></div>` +
    `<progress class="bucle__barra" max="100" value="${String(resultado.porcentaje)}" aria-label="${objetivo}: ${valor}"></progress>`
  );
}

/**
 * La ficha, `<article class="ficha">` con:
 * - `<p class="etiqueta texto-suave">` con `etiquetaDelPaso(modelo.pasos, 'resultados')` (`marco.ts`);
 * - `<h2 class="ficha__texto">Acierto sin ayuda en las pruebas de esta semana</h2>`;
 * - por cada `modelo.resultados`: `<div class="bucle__resultado">` con `<span class="bucle__objetivo">` (objetivo) y
 *   `<span class="bucle__valor">N %</span>`, y `<progress class="bucle__barra" max="100" value="N" aria-label="<objetivo>: N %">`;
 *   sin recuento «18 de 20» (duda pendiente del ticket);
 * - sin ningún resultado, `<p>Esta semana no hay problemas respondidos sin ayuda.</p>` en lugar de la lista;
 * - el desplegable «Qué cuenta aquí» (`desplegable` de `marco.ts`, cerrado) con el texto de la maqueta: «Solo los problemas
 *   que respondiste sin ayuda esta semana. No cuentan las prepreguntas ni el primer intento de un tema nuevo.».
 */
export function cuerpoDeResultados(modelo: ModeloDeBucle): string {
  const lista =
    modelo.resultados.length === 0
      ? '<p>Esta semana no hay problemas respondidos sin ayuda.</p>'
      : modelo.resultados.map(resultadoDelObjetivo).join('');
  return (
    `<article class="ficha"><p class="etiqueta texto-suave">${etiquetaDelPaso(modelo.pasos, 'resultados')}</p>` +
    '<h2 class="ficha__texto">Acierto sin ayuda en las pruebas de esta semana</h2>' +
    `${lista}${desplegable('Qué cuenta aquí', QUE_CUENTA_AQUI, false)}</article>`
  );
}
