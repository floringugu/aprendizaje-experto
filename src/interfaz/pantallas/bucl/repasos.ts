import type { ModeloDeBucle } from '../../../aplicacion/pant/pantalla-bucle.ts';
import { desplegable, etiquetaDelPaso } from './marco.ts';

// El paso 4 del bucle semanal, «Repasos» (BUCL-2.3): cuántos repasos vienen y que sus fechas se han recalculado.
// Maqueta: `docs/areas/BUCL/maquetas/Main.dc.html`, líneas 180-195.

const POR_QUE_CAMBIAN =
  '<p>Cada ítem vuelve cuando toca según cómo lo respondiste: los que costaron vuelven antes y los que salieron fáciles, más tarde.</p>';

/** «repaso» o «repasos», y «día» o «días»: el singular solo con exactamente uno. */
function nombreDeLaCifra(cantidad: number, ventanaDias: number): string {
  const repasos = cantidad === 1 ? 'repaso' : 'repasos';
  const dias = ventanaDias === 1 ? 'día' : 'días';
  return `${repasos} en los próximos ${String(ventanaDias)} ${dias}`;
}

/**
 * La ficha, `<article class="ficha">` con la etiqueta (`etiquetaDelPaso(modelo.pasos, 'repasos')`) y, por este orden:
 * 1. `<p class="cifra cifra--grande"><span class="cifra__valor"><cantidad></span><span class="cifra__nombre">repasos en los
 *    próximos N días</span></p>`, con `N` = `repasos.ventanaDias`; con cantidad 1, «repaso» (singular); con `ventanaDias` 1,
 *    «día» (singular);
 * 2. `<p>Las fechas de los repasos se han vuelto a calcular con lo que respondiste esta semana, hasta la próxima
 *    revisión.</p>`;
 * 3. el desplegable «Por qué cambian las fechas» (`desplegable` de `marco.ts`, cerrado) con el texto de la maqueta
 *    (línea 190).
 */
export function cuerpoDeRepasos(modelo: ModeloDeBucle): string {
  const { cantidad, ventanaDias } = modelo.repasos;
  return (
    `<article class="ficha"><p class="etiqueta texto-suave">${etiquetaDelPaso(modelo.pasos, 'repasos')}</p>` +
    `<p class="cifra cifra--grande"><span class="cifra__valor">${String(cantidad)}</span>` +
    `<span class="cifra__nombre">${nombreDeLaCifra(cantidad, ventanaDias)}</span></p>` +
    '<p>Las fechas de los repasos se han vuelto a calcular con lo que respondiste esta semana, hasta la próxima revisión.</p>' +
    `${desplegable('Por qué cambian las fechas', POR_QUE_CAMBIAN, false)}</article>`
  );
}
