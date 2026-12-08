import { iconoDeObjetivo } from '../iconos/icono.ts';
import { escapar } from './documento.ts';

/**
 * El título de una pantalla que habla de un objetivo (PANT-14.1): su icono pequeño y su nombre, nunca su id. Es
 * `<div class="objetivo objetivo--titulo">` con el `<svg>` de `iconoDeObjetivo(icono)` y un
 * `<h2 class="enunciado">` con el nombre escapado. Las pantallas de la práctica lo ponen debajo de su etiqueta.
 */
export function tituloDelObjetivo(nombre: string, icono: string): string {
  return `<div class="objetivo objetivo--titulo">${iconoDeObjetivo(icono)}<h2 class="enunciado">${escapar(nombre)}</h2></div>`;
}
