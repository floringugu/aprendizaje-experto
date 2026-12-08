import { ICONO_DE_RESPALDO } from '../../../../src/dominio/mate/nombre-e-icono.ts';
import type { CatalogoDeIconos } from '../../../../src/dominio/mate/nombre-e-icono.ts';

/** Los ids de un ámbito de los tests: `<prefijo>1`, `<prefijo>2`… hasta `cuantos`. */
export function iconosDe(prefijo: string, cuantos: number): { id: string; tema: string }[] {
  return Array.from({ length: cuantos }, (_, i) => ({
    id: `${prefijo}${String(i + 1)}`,
    tema: `tema ${prefijo}${String(i + 1)}`,
  }));
}

/**
 * El catálogo de los tests del nombre y el icono: tres ámbitos de 6 iconos y el de respaldo. Tiene 19 iconos, más que
 * los 11 sugeridos y que los 12 del catálogo real, para que ni completar ni recortar acaben justo en el borde.
 */
export const CATALOGO_DE_PRUEBA: CatalogoDeIconos = [
  { ambito: 'Álgebra', iconos: iconosDe('a', 6) },
  { ambito: 'Geometría', iconos: iconosDe('g', 6) },
  { ambito: 'Datos', iconos: iconosDe('d', 6) },
  { ambito: 'Tema general', iconos: [{ id: ICONO_DE_RESPALDO, tema: 'general' }] },
];
