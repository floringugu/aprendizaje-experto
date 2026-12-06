// Los temas que usan los tests de la interfaz de los temas (PANT-4): uno de fábrica y uno personal. No es un fichero de tests:
// vitest solo recoge los *.test.ts.
import type { TemaVisible } from '../../../../src/aplicacion/pant/temas.ts';
import { calcularColores } from '../../../../src/dominio/pant/calculo-de-tema.ts';
import { borradorDeFabrica, coloresDeFabrica } from '../../../../src/dominio/pant/temas-de-fabrica.ts';
import type { NombreDeTemaBase } from '../../../../src/dominio/pant/tipos-de-tema.ts';

/** Un tema de fábrica, con sus colores de `tokens.css`. */
export function temaDeFabrica(nombre: NombreDeTemaBase): TemaVisible {
  return { nombre, base: nombre, personal: false, colores: coloresDeFabrica(nombre) };
}

/** Un tema personal que parte de `base`, con un acento propio y los colores que calcula el dominio. */
export function temaPersonal(nombre: string, base: NombreDeTemaBase): TemaVisible {
  return {
    nombre,
    base,
    personal: true,
    colores: calcularColores({ ...borradorDeFabrica(base), acento: '#1d6a4f' }),
  };
}
