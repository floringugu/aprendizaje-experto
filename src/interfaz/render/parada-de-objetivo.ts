import type { ColorDeRango, InsigniaDeRango, ObjetivoDeProgreso } from '../../aplicacion/pant/pantallas.ts';
import { escapar } from './documento.ts';
import { ICONO_GENERAL, iconoDeObjetivo } from '../iconos/icono.ts';

// La parada de un objetivo (PANT-11, PANT-14): el círculo con su icono, el color de su rango, su insignia o su candado. La usan el
// camino y la ficha del paso 1 del bucle. Maquetas: `docs/areas/PANT/maquetas/progreso.html` y `bucle-paso-1.html`.

/**
 * La clase CSS del color de un rango o de una fase, de `src/interfaz/publico/estilo/componentes/rangos.css`: `rango-bronce` da
 * `rango--bronce` (también plata, oro y diamante), `fase-novato` da `fase--novato` (también intermedio, avanzado y experto) y
 * `sin-rango`, la cadena vacía (el gris es el de la clase sin color).
 */
export function claseDeColor(color: ColorDeRango): string {
  if (color === 'sin-rango') {
    return '';
  }
  // El nombre del color lleva un guion (`rango-bronce`) y la clase CSS dos (`rango--bronce`): solo cambia el primero.
  return color.replace('-', '--');
}

// Los trazos de cada forma de la insignia, tal como en la maqueta. Van como texto: son dibujos, no valores que calcular.
const MEDALLA = '<path d="M9.5 19l-2.5 7 5-2M18.5 19l2.5 7-5-2"/><circle cx="14" cy="12" r="10"/>';
const CENTRO_DE_PLATA = '<circle cx="14" cy="12" r="5"/>';
const ESTRELLA_DE_ORO =
  '<path d="M14.0 6.3L15.6 10.3L19.9 10.6L16.6 13.3L17.6 17.5L14.0 15.2L10.4 17.5L11.4 13.3L8.1 10.6L12.4 10.3z"/>';
const GEMA = '<path d="M8 4h12l5 6-11 15L3 10z"/><path d="M3 10h22M11 4l-3 6 6 15 6-15-3-6"/>';

/** Lo que va dentro de la medalla según su rango: el nivel en Bronce, un círculo en Plata, la estrella en Oro. */
function centroDeLaMedalla(insignia: InsigniaDeRango): string {
  switch (insignia.rango) {
    case 'Bronce':
      return `<text x="14" y="15.5">${escapar(insignia.nivel ?? '')}</text>`;
    case 'Plata':
      return CENTRO_DE_PLATA;
    case 'Oro':
      return ESTRELLA_DE_ORO;
    default:
      return '';
  }
}

/**
 * La insignia de la esquina de una parada: `<span class="insignia" aria-hidden="true"><svg viewBox="0 0 28 28">…</svg></span>`.
 * `forma` `medalla`: `<path d="M9.5 19l-2.5 7 5-2M18.5 19l2.5 7-5-2"/><circle cx="14" cy="12" r="10"/>` y, según `rango`, en Bronce
 * `<text x="14" y="15.5">{nivel}</text>`, en Plata `<circle cx="14" cy="12" r="5"/>` y en Oro la estrella
 * `<path d="M14.0 6.3L15.6 10.3L19.9 10.6L16.6 13.3L17.6 17.5L14.0 15.2L10.4 17.5L11.4 13.3L8.1 10.6L12.4 10.3z"/>`; `forma` `gema`
 * (Diamante): `<path d="M8 4h12l5 6-11 15L3 10z"/><path d="M3 10h22M11 4l-3 6 6 15 6-15-3-6"/>`. El nivel va escapado.
 */
export function insigniaDeRango(insignia: InsigniaDeRango): string {
  const dibujo = insignia.forma === 'gema' ? GEMA : MEDALLA + centroDeLaMedalla(insignia);
  return `<span class="insignia" aria-hidden="true"><svg viewBox="0 0 28 28">${dibujo}</svg></span>`;
}

/** El candado de un objetivo cerrado, tal como en la maqueta: `<span class="tema__candado" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>`. */
export const CANDADO_DE_LA_PARADA =
  '<span class="tema__candado" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>';

/**
 * La parada: `<span class="tema [clase del color]">` con `iconoDeObjetivo(icono)` (`src/interfaz/iconos/icono.ts`; sin `icono`,
 * `ICONO_GENERAL`) y, detrás, el candado si `candado` o, si no, la insignia si la hay. Sin color de rango, solo `class="tema"`.
 */
export function paradaDeObjetivo(
  objetivo: Pick<ObjetivoDeProgreso, 'icono' | 'color' | 'insignia' | 'candado'>,
): string {
  const clase = claseDeColor(objetivo.color);
  const icono = iconoDeObjetivo(objetivo.icono ?? ICONO_GENERAL);
  // El candado manda sobre la insignia: un objetivo cerrado no tiene rango que enseñar.
  const adorno = objetivo.candado
    ? CANDADO_DE_LA_PARADA
    : objetivo.insignia === undefined
      ? ''
      : insigniaDeRango(objetivo.insignia);
  return `<span class="${clase === '' ? 'tema' : `tema ${clase}`}">${icono}${adorno}</span>`;
}
