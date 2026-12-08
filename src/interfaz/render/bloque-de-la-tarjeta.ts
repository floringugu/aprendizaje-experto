import { escapar } from './documento.ts';

// El cuerpo de la tarjeta de los rangos (PANT-12): el texto de `tarjetaDeRangos` con la lista de los rangos y la de las fases, cada
// uno en su color. Lo comparten Hoy (la primera vez, como bloque) y la hoja de «Progreso» (el «?»). Maqueta:
// `docs/areas/PANT/maquetas/tarjeta-rangos.html` y `hoy-primera-vez.html`.

// Cada elemento de las listas: su nombre y la clase CSS de su color (`rangos.css`).
type Elemento = readonly [nombre: string, clase: string];

const RANGOS: readonly Elemento[] = [
  ['Bronce', 'rango--bronce'],
  ['Plata', 'rango--plata'],
  ['Oro', 'rango--oro'],
  ['Diamante', 'rango--diamante'],
];

const FASES: readonly Elemento[] = [
  ['Novato', 'fase--novato'],
  ['Intermedio', 'fase--intermedio'],
  ['Avanzado', 'fase--avanzado'],
  ['Experto', 'fase--experto'],
];

function listaDeLaTarjeta(etiqueta: string, elementos: readonly Elemento[]): string {
  const filas = elementos.map(([nombre, clase]) => `<li><span class="rango ${clase}">${nombre}</span></li>`);
  return `<ul class="tarjeta__lista" aria-label="${etiqueta}">${filas.join('')}</ul>`;
}

/**
 * `<p>` con `texto` escapado (`escapar`, de `documento.ts`) y dos listas, en este orden:
 * `<ul class="tarjeta__lista" aria-label="Los rangos">` con `<li><span class="rango rango--bronce">Bronce</span></li>` para Bronce,
 * Plata, Oro y Diamante (`rango--plata`, `rango--oro`, `rango--diamante`); y `<ul class="tarjeta__lista" aria-label="Las fases">`
 * con `<li><span class="rango fase--novato">Novato</span></li>` para Novato, Intermedio, Avanzado y Experto (`fase--intermedio`,
 * `fase--avanzado`, `fase--experto`).
 */
export function cuerpoDeLaTarjeta(texto: string): string {
  return `<p>${escapar(texto)}</p>${listaDeLaTarjeta('Los rangos', RANGOS)}${listaDeLaTarjeta('Las fases', FASES)}`;
}

/**
 * El bloque de Hoy con la tarjeta: `<section class="bloque bloque--cielo" aria-labelledby="titulo-rangos">` con
 * `<h2 id="titulo-rangos">Los rangos</h2>` y `cuerpoDeLaTarjeta(texto)`. Sin botón: no hay nada que aceptar (PANT-12.2). Un solo
 * bloque por página.
 */
export function bloqueDeLaTarjeta(texto: string): string {
  return (
    '<section class="bloque bloque--cielo" aria-labelledby="titulo-rangos">' +
    `<h2 id="titulo-rangos">Los rangos</h2>${cuerpoDeLaTarjeta(texto)}</section>`
  );
}

/**
 * La hoja de la tarjeta, fuera del `<main>`, que abre el «?» de «Progreso» con `command="show-modal" commandfor="hoja-rangos"`:
 * `<dialog class="hoja" id="hoja-rangos" closedby="any" aria-labelledby="titulo-hoja-rangos">` con `<div class="hoja__asa"
 * aria-hidden="true"></div>`, `<h2 id="titulo-hoja-rangos">Los rangos</h2>`, `cuerpoDeLaTarjeta(texto)` y
 * `<button class="boton boton--ancho" type="button" command="close" commandfor="hoja-rangos">Cerrar</button>`.
 */
export function hojaDeLaTarjeta(texto: string): string {
  return (
    '<dialog class="hoja" id="hoja-rangos" closedby="any" aria-labelledby="titulo-hoja-rangos">' +
    '<div class="hoja__asa" aria-hidden="true"></div>' +
    `<h2 id="titulo-hoja-rangos">Los rangos</h2>${cuerpoDeLaTarjeta(texto)}` +
    '<button class="boton boton--ancho" type="button" command="close" commandfor="hoja-rangos">Cerrar</button></dialog>'
  );
}
