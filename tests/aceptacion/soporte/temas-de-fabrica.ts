import { readFileSync } from 'node:fs';
import path from 'node:path';
import type {
  BorradorDeTema,
  ColoresDelTema,
  ModoDeColor,
  NombreDeBloque,
  NombreDeColor,
  NombreDeTemaBase,
} from '../../../src/aplicacion/pant/temas.ts';

// Los cuatro temas de fábrica tal como los fija el sistema de diseño: las variables de `docs/areas/PANT/maquetas/tokens.css`,
// que es lo que `src/interfaz/` ha de reproducir. Es la referencia con la que los escenarios comparan los colores que da la
// aplicación, sin leer nada de `src/`.

export const TEMAS_BASE: readonly NombreDeTemaBase[] = ['Base', 'Mar', 'Arcilla', 'Prado'];
export const BLOQUES: readonly NombreDeBloque[] = ['melocoton', 'menta', 'cielo', 'limon'];

/** Todas las variables de color de un tema (sin los guiones de `--nombre`). */
export const NOMBRES_DE_COLOR: readonly NombreDeColor[] = [
  'papel',
  'superficie',
  'tinta',
  'tinta-suave',
  'linea',
  'linea-suave',
  ...BLOQUES.map((bloque) => `bloque-${bloque}` as const),
  'elegida',
  'elegida-tinta',
  'boton',
  'boton-texto',
  'boton-pulsado',
  'pestana-activa',
  'pestana-activa-tinta',
  'pista',
  'pista-borde',
  'acierto',
  'acierto-tinta',
  'fallo',
  'fallo-tinta',
  'error',
  'foco',
];

export const MODOS: readonly ModoDeColor[] = ['claro', 'oscuro'];

const TOKENS = readFileSync(path.join(process.cwd(), 'docs', 'areas', 'PANT', 'maquetas', 'tokens.css'), 'utf8');

/** El cuerpo de las variables de un tema: Base es el de `:root` y los demás se eligen con `data-paleta`. */
function cuerpoDelTema(nombre: NombreDeTemaBase): string {
  const selector = nombre === 'Base' ? ':root' : `:root[data-paleta='${nombre.toLowerCase()}']`;
  const desde = TOKENS.indexOf(`${selector} {`);
  if (desde < 0) {
    throw new Error(`tokens.css no tiene el tema ${nombre}`);
  }
  return TOKENS.slice(desde, TOKENS.indexOf('\n  }', desde));
}

const COLORES_DE_FABRICA = new Map<NombreDeTemaBase, ColoresDelTema>();

/** Los colores del tema de fábrica, cada uno en claro y en oscuro. */
export function coloresDeFabrica(nombre: NombreDeTemaBase): ColoresDelTema {
  const guardados = COLORES_DE_FABRICA.get(nombre);
  if (guardados !== undefined) {
    return guardados;
  }
  const cuerpo = cuerpoDelTema(nombre);
  const colores = Object.fromEntries(
    NOMBRES_DE_COLOR.map((color) => {
      const declarado = new RegExp(`--${color}: light-dark\\((#[\\da-f]{6}), (#[\\da-f]{6})\\);`, 'u').exec(cuerpo);
      if (declarado === null) {
        throw new Error(`El tema ${nombre} de tokens.css no declara --${color}`);
      }
      return [color, { claro: declarado[1] ?? '', oscuro: declarado[2] ?? '' }];
    }),
  ) as ColoresDelTema;
  COLORES_DE_FABRICA.set(nombre, colores);
  return colores;
}

/** Lo que decide la persona en un tema de fábrica: el papel, el botón principal y los cuatro bloques, en claro. */
export function borradorDeFabrica(base: NombreDeTemaBase): BorradorDeTema {
  const colores = coloresDeFabrica(base);
  return {
    base,
    fondo: colores.papel.claro,
    acento: colores.boton.claro,
    bloques: Object.fromEntries(BLOQUES.map((bloque) => [bloque, colores[`bloque-${bloque}`].claro])) as Record<
      NombreDeBloque,
      string
    >,
  };
}

/** Si el texto es el nombre de un tema de fábrica, ya con su tipo. */
export function esTemaBase(nombre: string): nombre is NombreDeTemaBase {
  return TEMAS_BASE.some((base) => base === nombre);
}

/** El nombre de un tema de fábrica tal como lo escribe el feature; si no existe, falla el paso. */
export function aTemaBase(nombre: string): NombreDeTemaBase {
  if (!esTemaBase(nombre)) {
    throw new Error(`«${nombre}» no es un tema de fábrica`);
  }
  return nombre;
}
