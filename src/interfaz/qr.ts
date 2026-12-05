import { encode } from 'uqr';

// El QR del emparejamiento (PANT-1.1): `uqr` da la matriz de módulos y aquí se dibuja como SVG.

/** Módulos en blanco alrededor del código, que los lectores necesitan para encontrarlo. */
const ZONA_SILENCIOSA = Number('4');

/** La matriz del QR de `texto`, con su zona silenciosa: `true` es un módulo oscuro. */
export function matrizDelQr(texto: string): readonly (readonly boolean[])[] {
  return encode(texto, { ecc: 'M', border: ZONA_SILENCIOSA }).data;
}

/** El QR de `texto` como `<svg>`: fondo blanco y un solo trazo negro, un cuadrado por módulo oscuro. */
export function qrEnSvg(texto: string, descripcion: string): string {
  const matriz = matrizDelQr(texto);
  const lado = matriz.length;
  const trazo = matriz
    .flatMap((fila, y) => fila.flatMap((oscuro, x) => (oscuro ? [`M${String(x)} ${String(y)}h1v1h-1z`] : [])))
    .join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${String(lado)} ${String(lado)}" role="img" ` +
    `aria-label="${descripcion}" shape-rendering="crispEdges">` +
    `<rect width="${String(lado)}" height="${String(lado)}" fill="#fff"/><path fill="#000" d="${trazo}"/></svg>`
  );
}
