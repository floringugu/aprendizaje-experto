// Lo que llevan los modelos de pantalla de más desde que cada uno trae el tema elegido (PANT-4.1): el tema de fábrica Base y el
// selector de una instalación nueva. No es un fichero de tests: vitest solo recoge los *.test.ts.
import { coloresDeFabrica, TEMAS_BASE } from '../../../../src/dominio/pant/temas-de-fabrica.ts';
import type { SelectorDeTema, TemaVisible } from '../../../../src/aplicacion/pant/temas.ts';

/** El tema que se ve en una instalación nueva: Base. */
export const TEMA_BASE: TemaVisible = {
  nombre: 'Base',
  base: 'Base',
  personal: false,
  colores: coloresDeFabrica('Base'),
};

/** El selector de una instalación nueva: los cuatro temas de fábrica, con Base elegido y ninguno que se pueda tocar. */
export const SELECTOR_NUEVO: SelectorDeTema = {
  opciones: TEMAS_BASE.map((nombre) => ({
    nombre,
    base: nombre,
    personal: false,
    colores: coloresDeFabrica(nombre),
    puedeBorrarse: false,
    puedeRenombrarse: false,
  })),
  elegido: 'Base',
};
