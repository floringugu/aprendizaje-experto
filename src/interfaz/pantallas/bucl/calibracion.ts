import type { Calibracion, Silueta, Tarjeta } from '../../../aplicacion/bucl/bucle.ts';
import type { ModeloDeBucle } from '../../../aplicacion/pant/pantalla-bucle.ts';
import { escapar } from '../../render/documento.ts';
import { etiquetaDelPaso, nombreDelObjetivo } from './marco.ts';

// El paso 2 del bucle semanal, «Calibración» (CALI-4 a CALI-6): enseña lo que dé `ejecutarBucle`, con o sin siluetas o
// tarjetas (`docs/tickets/bucl-pantallas.md`, «## Diseño» y la duda de abrir tarjetas). Maqueta:
// `docs/areas/BUCL/maquetas/Main.dc.html`, líneas 96-150.

// El signo menos tipográfico (U+2212), no el guion: así se lee como un número negativo y no como una raya.
const SIGNO_MENOS = '−';

const MARCA_DE_TARJETA: Readonly<Record<Tarjeta['estado'], string>> = {
  sigue_en_pie: '<span class="marca marca--hecho">Sigue en pie</span>',
  fallada_en_la_prueba: '<span class="marca marca--aviso">Fallada en la prueba</span>',
};

const LEYENDA_DE_SILUETAS =
  '<ul class="silueta__leyenda">' +
  '<li><span class="silueta__muestra silueta__muestra--contorno" aria-hidden="true"></span>confianza</li>' +
  '<li><span class="silueta__muestra silueta__muestra--relleno" aria-hidden="true"></span>acierto sin ayuda</li>' +
  '</ul>';

/** La diferencia con signo: «+8», «−3» (con el menos U+2212) o «0». */
function diferenciaConSigno(diferencia: number): string {
  if (diferencia > 0) {
    return `+${String(diferencia)}`;
  }
  return diferencia < 0 ? `${SIGNO_MENOS}${String(Math.abs(diferencia))}` : '0';
}

/** Una cifra: el valor grande y su nombre debajo. */
function cifra(valor: string, nombre: string): string {
  return `<div class="cifra"><span class="cifra__valor">${valor}</span><span class="cifra__nombre">${nombre}</span></div>`;
}

/** Las tres cifras, solo si están las tres (confianza media, acierto y diferencia); si falta una, nada. */
function cifrasDeLaSemana(calibracion: Calibracion): string {
  const { confianzaMedia, acierto, diferencia } = calibracion;
  if (confianzaMedia === undefined || acierto === undefined || diferencia === undefined) {
    return '';
  }
  return (
    '<div class="cifras">' +
    cifra(`${String(confianzaMedia)} %`, 'confianza media') +
    cifra(`${String(acierto)} %`, 'acierto') +
    cifra(diferenciaConSigno(diferencia), 'puntos de diferencia') +
    '</div>'
  );
}

/** Una tarjeta: el objetivo, el ítem y si sigue en pie. Sin enlace: no se abren (duda del ticket). */
function itemDeTarjeta(tarjeta: Tarjeta, nombres: ModeloDeBucle['nombres']): string {
  return `<li>${escapar(nombreDelObjetivo(nombres, tarjeta.objetivo))}: ${escapar(tarjeta.item)} ${MARCA_DE_TARJETA[tarjeta.estado]}</li>`;
}

/** El recuento (si lo hay) y la lista de tarjetas. */
function tarjetasDeLaPrueba(calibracion: Calibracion, nombres: ModeloDeBucle['nombres']): string {
  const recuento = calibracion.recuento === undefined ? '' : `<p>${escapar(calibracion.recuento)}</p>`;
  return `${recuento}<ul class="lista">${calibracion.tarjetas.map((tarjeta) => itemDeTarjeta(tarjeta, nombres)).join('')}</ul>`;
}

/** El dibujo de una silueta: el relleno (acierto) dentro del contorno (confianza), a escala 0-100, y su frase. */
function dibujoDeSilueta(dibujo: NonNullable<Silueta['dibujo']>): string {
  const frase = escapar(dibujo.frase);
  return (
    `<svg class="silueta__dibujo" viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label="${frase}">` +
    `<rect class="silueta__relleno" x="0" y="1" width="${String(dibujo.relleno)}" height="8"/>` +
    `<rect class="silueta__contorno" x="0" y="0" width="${String(dibujo.contorno)}" height="10"/></svg>` +
    `<p class="silueta__frase">${frase}</p><span class="silueta__frecuencia">${escapar(dibujo.frecuencia)}</span>`
  );
}

/** Una silueta: su título y, con dibujo, el dibujo; sin él (datos insuficientes), solo el texto. */
function siluetaDelGrupo(silueta: Silueta): string {
  const cuerpo =
    silueta.dibujo === undefined
      ? `<p class="silueta__frase">${escapar(silueta.texto)}</p>`
      : dibujoDeSilueta(silueta.dibujo);
  return `<div class="silueta"><span class="silueta__titulo">${escapar(silueta.titulo)}</span>${cuerpo}</div>`;
}

/** Lo que enseña la ficha tras las cifras: las tarjetas, si no las siluetas con su leyenda, si no el aviso. */
function pantallaDeCalibracion(calibracion: Calibracion, nombres: ModeloDeBucle['nombres']): string {
  if (calibracion.tarjetas.length > 0) {
    return tarjetasDeLaPrueba(calibracion, nombres);
  }
  if (calibracion.siluetas.length > 0) {
    return LEYENDA_DE_SILUETAS + calibracion.siluetas.map(siluetaDelGrupo).join('');
  }
  return calibracion.hayRespuestas
    ? '<p>Aún no hay datos suficientes para enseñar tu calibración.</p>'
    : '<p>Esta semana no declaraste tu confianza en ninguna respuesta, así que no hay calibración que enseñar.</p>';
}

/**
 * La ficha, `<article class="ficha">` con la etiqueta (`etiquetaDelPaso(modelo.pasos, 'calibracion')`),
 * `<h2 class="ficha__texto">Confianza y acierto de esta semana</h2>` y, por este orden:
 * 1. Si `calibracion.confianzaMedia`, `acierto` y `diferencia` están todos: `<div class="cifras">` con tres
 *    `<div class="cifra"><span class="cifra__valor">…</span><span class="cifra__nombre">…</span></div>`: «72 %» «confianza
 *    media», «64 %» «acierto», y la diferencia con signo «+8», «−3» (signo menos U+2212) o «0», «puntos de diferencia».
 * 2. Con `calibracion.tarjetas` no vacías (van antes que las siluetas): `<p>` con `calibracion.recuento` (si lo hay) y
 *    `<ul class="lista">`, un `<li>` por tarjeta con el nombre del objetivo (`modelo.nombres`; sin él, su id), el ítem y `<span class="marca marca--hecho">Sigue en
 *    pie</span>` (`sigue_en_pie`) o `<span class="marca marca--aviso">Fallada en la prueba</span>` (`fallada_en_la_prueba`).
 *    Sin enlaces: no se abren (duda del ticket).
 * 3. Si no hay tarjetas y sí `calibracion.siluetas`: la leyenda (`<ul class="silueta__leyenda">`: «confianza», con
 *    `<span class="silueta__muestra silueta__muestra--contorno" aria-hidden="true"></span>` delante, y «acierto sin ayuda»,
 *    con `silueta__muestra--relleno`) y, por silueta, `<div class="silueta">` con
 *    `<span class="silueta__titulo">` (el `titulo`) y:
 *    - con `dibujo`: `<svg class="silueta__dibujo" viewBox="0 0 100 10" preserveAspectRatio="none" role="img"
 *      aria-label="<frase>">` con `<rect class="silueta__relleno" x="0" y="1" width="<relleno>" height="8"/>` y
 *      `<rect class="silueta__contorno" x="0" y="0" width="<contorno>" height="10"/>`; después `<p class="silueta__frase">`
 *      con la `frase` y `<span class="silueta__frecuencia">` con la `frecuencia`;
 *    - sin `dibujo`: solo `<p class="silueta__frase">` con el `texto`.
 * 4. Sin tarjetas ni siluetas: con `calibracion.hayRespuestas`, `<p>Aún no hay datos suficientes para enseñar tu
 *    calibración.</p>`; sin él, `<p>Esta semana no declaraste tu confianza en ninguna respuesta, así que no hay
 *    calibración que enseñar.</p>`.
 * Todo texto escapado con `escapar`.
 */
export function cuerpoDeCalibracion(modelo: ModeloDeBucle): string {
  return (
    `<article class="ficha"><p class="etiqueta texto-suave">${etiquetaDelPaso(modelo.pasos, 'calibracion')}</p>` +
    '<h2 class="ficha__texto">Confianza y acierto de esta semana</h2>' +
    `${cifrasDeLaSemana(modelo.calibracion)}${pantallaDeCalibracion(modelo.calibracion, modelo.nombres)}</article>`
  );
}
