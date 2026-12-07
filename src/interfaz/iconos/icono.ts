import { DIBUJOS } from './dibujos.ts';

// Los iconos de los objetivos (PANT-11, PANT-12, MATE-10): el dibujo de cada id de `config/parametros/catalogo_iconos_objetivo.json`
// como un `<svg>` listo para ponerlo en el HTML de una pantalla. Los dibujos son los de la maqueta
// (`docs/areas/PANT/maquetas/catalogo-iconos.html`) y una prueba comprueba que no se separan. Son decorativos: el nombre del
// objetivo va siempre escrito al lado (`aria-hidden`).

// Los atributos que no cambian de un icono a otro: la retícula, el icono de línea (sin relleno, trazo del color del texto,
// extremos redondeados) y el tamaño de 1 em, que sigue al del texto. Van como texto para no repetir números sueltos.
const ATRIBUTOS_DE_PRESENTACION =
  'viewBox="0 0 24 24" aria-hidden="true" width="1em" height="1em" fill="none" stroke="currentColor" ' +
  'stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"';

/** El icono que se usa cuando un id no está en el catálogo, y el de un objetivo sin icono (PANT-14). */
export const ICONO_GENERAL = 'tema-general';

// Los trazos del icono general, comprobados al cargar el módulo: si faltaran del catálogo, mejor un error al arrancar que un
// `<svg>` vacío en una pantalla.
const TRAZOS_GENERALES: string =
  DIBUJOS.get(ICONO_GENERAL) ??
  ((): never => {
    throw new Error(`Falta el dibujo del icono general «${ICONO_GENERAL}» en src/interfaz/iconos/`);
  })();

/**
 * El elemento `<svg>` del icono `id`, como texto HTML: `viewBox="0 0 24 24"`, `aria-hidden="true"`, `data-icono="<id>"`
 * y los trazos del dibujo. Es de línea: sin relleno, trazo de `currentColor` redondeado y `width` y `height` de `1em`, así
 * que toma el tamaño y el color del texto donde se pone. El CSS de cada contexto manda sobre esos atributos de presentación
 * (el círculo del objetivo de 40 px, el icono de 20 px de una lista).
 *
 * Un id que no está en el catálogo da el dibujo de `ICONO_GENERAL`, con ese id en `data-icono`: una pantalla no se
 * rompe por un id viejo.
 */
export function iconoDeObjetivo(id: string): string {
  // El id que sale en `data-icono` es siempre una clave de `DIBUJOS`, nunca el argumento: por eso no hace falta escaparlo
  // (un id con comillas o `<` no llega al HTML). `Map.has` no mira el prototipo, así que `__proto__` tampoco entra.
  const elegido = DIBUJOS.has(id) ? id : ICONO_GENERAL;
  const trazos = DIBUJOS.get(elegido) ?? TRAZOS_GENERALES;
  return `<svg ${ATRIBUTOS_DE_PRESENTACION} data-icono="${elegido}">${trazos}</svg>`;
}
