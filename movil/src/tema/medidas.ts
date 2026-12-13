// Las medidas del sistema de diseño (`src/interfaz/publico/estilo/medidas.css`, docs/areas/PANT/DESIGN.md): iguales en
// los cuatro temas. Los tamaños de texto están en puntos, que en la app son los px de la web; los tres pasos grandes
// son fluidos: llegan a su tamaño a 412 de ancho y encogen hacia 320.

export const RADIO_CONTROL = 14;
export const RADIO_BLOQUE = 22;
export const RADIO_PASTILLA = 999;
export const BORDE = 1.5;
export const TACTIL = 44;
export const HUECO = 8;
export const ALTO_DE_PESTANAS = 64;
/** El ancho de la columna: 30 rem. En una pantalla ancha (Expo web en el PC) se ve centrada. */
export const ANCHO_DE_COLUMNA = 480;

const ANCHO_MINIMO = 320;
const ANCHO_PLENO = 412;

/** Interpola entre dos tamaños según el ancho de la pantalla, como el `clamp()` de la web. */
export function fluido(ancho: number, minimo: number, maximo: number): number {
  const avance = Math.min(1, Math.max(0, (ancho - ANCHO_MINIMO) / (ANCHO_PLENO - ANCHO_MINIMO)));
  return minimo + (maximo - minimo) * avance;
}

/** El margen lateral de la columna: de 14 a 20. */
export function margen(ancho: number): number {
  return fluido(ancho, 14, 20);
}

/** La escala tipográfica de `DESIGN.md`, «Tipografía». */
export function escalaDeTexto(ancho: number) {
  return {
    h1: fluido(ancho, 26, 32),
    enunciado: fluido(ancho, 20, 22),
    banda: fluido(ancho, 21, 24),
    h2: 20,
    h3: 17,
    boton: 17,
    opcion: 18,
    cuerpo: 16,
    pequeno: 14,
    mini: 13,
  } as const;
}
