import type { ModeloDeBucle, ResultadoDeObjetivo } from '../../../aplicacion/pant/pantalla-bucle.ts';
import { escapar } from '../../render/documento.ts';
import { claseDeColor, paradaDeObjetivo } from '../../render/parada-de-objetivo.ts';
import { desplegable, etiquetaDelPaso, nombreDelObjetivo } from './marco.ts';

// El paso 1 del bucle semanal, «Resultados» (BUCL-1; `docs/tickets/bucl-pantallas.md`, «## Diseño» y la duda del recuento).
// Maqueta: `docs/areas/BUCL/maquetas/Main.dc.html`, líneas 70-95.

const QUE_CUENTA_AQUI =
  '<p>Solo los problemas que respondiste sin ayuda esta semana. No cuentan las prepreguntas ni el primer intento de un tema nuevo.</p>';

/** Un objetivo: su parada, su nombre, su porcentaje y la barra, y debajo el cambio de rango si lo hay (el `aria-label` hace legible la barra sin verla). */
function resultadoDelObjetivo(resultado: ResultadoDeObjetivo, nombres: ModeloDeBucle['nombres']): string {
  const { parada } = resultado;
  const nombre = escapar(parada?.nombre ?? nombreDelObjetivo(nombres, resultado.objetivo));
  const porcentaje = String(resultado.porcentaje);
  // La barra va dentro de `.bucle__resultado` para que tenga alto; el cambio de rango, fuera de él pero dentro de la fila.
  return (
    '<div class="bucle__fila"><div class="bucle__resultado">' +
    (parada === undefined ? '' : paradaDeObjetivo(parada)) +
    `<span class="bucle__objetivo"><span class="objetivo__nombre">${nombre}</span></span>` +
    `<span class="bucle__valor">${porcentaje} %</span>` +
    `<progress class="bucle__barra" max="100" value="${porcentaje}" aria-label="${nombre}: ${porcentaje} %"></progress></div>` +
    `${cambioDeRango(resultado)}</div>`
  );
}

/** El cambio de rango de un objetivo, con un punto del color de su parada (sin parada o sin color, el punto va sin clase de color). */
function cambioDeRango(resultado: ResultadoDeObjetivo): string {
  if (resultado.cambioDeRango === undefined) {
    return '';
  }
  const color = resultado.parada === undefined ? '' : claseDeColor(resultado.parada.color);
  const clase = color === '' ? 'punto' : `punto ${color}`;
  return `<p class="bucle__cambio"><span class="${clase}" aria-hidden="true"></span>${escapar(resultado.cambioDeRango)}</p>`;
}

/**
 * La ficha, `<article class="ficha">` con:
 * - `<p class="etiqueta texto-suave">` con `etiquetaDelPaso(modelo.pasos, 'resultados')` (`marco.ts`);
 * - `<h2 class="ficha__texto">Acierto sin ayuda en las pruebas de esta semana</h2>`;
 * - por cada `modelo.resultados`, como en `docs/areas/PANT/maquetas/bucle-paso-1.html` (PANT-11, PANT-14): `<div
 *   class="bucle__fila"><div class="bucle__resultado">` con, por este orden, `paradaDeObjetivo(parada)`
 *   (`../../render/parada-de-objetivo.ts`; solo si hay `parada`), `<span class="bucle__objetivo"><span
 *   class="objetivo__nombre"><nombre></span></span>` (el `nombre` de la parada o, sin ella, el de `modelo.nombres` y, sin él, el id del objetivo), `<span
 *   class="bucle__valor">N %</span>` y `<progress class="bucle__barra" max="100" value="N" aria-label="<nombre>: N %"></progress>`
 *   (la barra va DENTRO de `bucle__resultado`, para que tenga alto), y, fuera de él pero dentro de la fila, si hay
 *   `cambioDeRango`: `<p class="bucle__cambio"><span class="punto <claseDeColor(parada.color)>" aria-hidden="true"></span>
 *   <cambioDeRango></p>` (sin la clase de color si no hay parada). Todo texto escapado; sin recuento «18 de 20» (duda pendiente
 *   del ticket);
 * - sin ningún resultado, `<p>Esta semana no hay problemas respondidos sin ayuda.</p>` en lugar de la lista;
 * - el desplegable «Qué cuenta aquí» (`desplegable` de `marco.ts`, cerrado) con el texto de la maqueta: «Solo los problemas
 *   que respondiste sin ayuda esta semana. No cuentan las prepreguntas ni el primer intento de un tema nuevo.».
 */
export function cuerpoDeResultados(modelo: ModeloDeBucle): string {
  const lista =
    modelo.resultados.length === 0
      ? '<p>Esta semana no hay problemas respondidos sin ayuda.</p>'
      : modelo.resultados.map((resultado) => resultadoDelObjetivo(resultado, modelo.nombres)).join('');
  return (
    `<article class="ficha"><p class="etiqueta texto-suave">${etiquetaDelPaso(modelo.pasos, 'resultados')}</p>` +
    '<h2 class="ficha__texto">Acierto sin ayuda en las pruebas de esta semana</h2>' +
    `${lista}${desplegable('Qué cuenta aquí', QUE_CUENTA_AQUI, false)}</article>`
  );
}
