// Las medidas del sistema de diseño (`src/interfaz/publico/estilo/medidas.css`, docs/areas/PANT/DESIGN.md): iguales en
// los cuatro temas. Los tamaños están en puntos, que en la app son los px de la web. Solo lo que usa la app hoy: cada
// ticket de pantallas añade lo que necesite. `tests/unidad/interfaz/medidas-movil.test.ts` compara con `medidas.css` los
// radios, el borde, el alto de las pestañas y la columna, y `movil/tests/tema.test.ts`, los `clamp()`; el relleno, los
// huecos y el respiro salen de `bloque.css` y `maquetacion.css` y no los vigila ningún test.

export const RADIO_CONTROL = 14;
export const RADIO_BLOQUE = 22;
export const BORDE = 1.5;
export const ALTO_DE_PESTANAS = 64;
/** El ancho de la columna: 30 rem. En una pantalla ancha (Expo web en el PC) se ve centrada. */
export const ANCHO_DE_COLUMNA = 480;

/** El relleno de un bloque, el hueco entre sus cosas (12) y el de las cosas de una pantalla (16). */
export const RELLENO_DE_BLOQUE = 18;
export const HUECO_EN_BLOQUE = 12;
export const HUECO_ENTRE_BLOQUES = 16;
/** El respiro de arriba y de abajo de una pantalla. */
export const RESPIRO_DE_PANTALLA = 24;

/** `clamp(minimo, valor, maximo)` de CSS. */
export function acotar(minimo: number, valor: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor));
}

/** El margen lateral, `--margen`: `clamp(14px, 3vw + 8px, 20px)`. */
export function margen(ancho: number): number {
  return acotar(14, 0.03 * ancho + 8, 20);
}
