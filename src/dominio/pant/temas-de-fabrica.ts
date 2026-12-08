import type {
  BorradorDeTema,
  ColoresDeRango,
  ColoresDelTema,
  ModoDeColor,
  NombreDeBloque,
  NombreDeColor,
  NombreDeColorDeRango,
  NombreDeTemaBase,
} from './tipos-de-tema.ts';

// Los cuatro temas de fábrica tal como los fija el sistema de diseño: las variables de `src/interfaz/publico/estilo/tokens.css`, que
// es lo que reproduce este fichero como datos. Un test unitario comprueba que los dos coinciden. Un tema personal parte de uno de ellos.
// Los colores de los rangos y las fases (PANT-13) son aparte y los mismos en los cuatro: `COLORES_DE_RANGO`, de `rangos.css`.

export const TEMAS_BASE: readonly NombreDeTemaBase[] = ['Base', 'Mar', 'Arcilla', 'Prado'];
export const BLOQUES: readonly NombreDeBloque[] = ['melocoton', 'menta', 'cielo', 'limon'];
export const MODOS: readonly ModoDeColor[] = ['claro', 'oscuro'];

/** La tinta de los rangos y las fases: la misma en claro y en oscuro (`--rango-tinta`), oscura sobre colores claros. */
const TINTA_DE_RANGO = { claro: '#1c1a17', oscuro: '#1c1a17' };

/**
 * Los colores de los rangos y las fases (PANT-13), los de `componentes/rangos.css`. Significan lo mismo en todos los temas, así
 * que se definen una sola vez, sin tema; solo cambian de claro a oscuro. Cada uno lleva encima la misma tinta.
 */
export const COLORES_DE_RANGO: ColoresDeRango = {
  'rango-bronce': { claro: '#d0704a', oscuro: '#cc6a44' },
  'rango-bronce-tinta': TINTA_DE_RANGO,
  'rango-plata': { claro: '#e2e9f1', oscuro: '#d6dfea' },
  'rango-plata-tinta': TINTA_DE_RANGO,
  'rango-oro': { claro: '#f3cf4d', oscuro: '#eec43a' },
  'rango-oro-tinta': TINTA_DE_RANGO,
  'rango-diamante': { claro: '#52c4e4', oscuro: '#4dbbe0' },
  'rango-diamante-tinta': TINTA_DE_RANGO,
  'sin-rango': { claro: '#a8a49b', oscuro: '#8c8982' },
  'sin-rango-tinta': TINTA_DE_RANGO,
  'fase-novato': { claro: '#d8ee9c', oscuro: '#cfe68d' },
  'fase-novato-tinta': TINTA_DE_RANGO,
  'fase-intermedio': { claro: '#8cc6f4', oscuro: '#80baee' },
  'fase-intermedio-tinta': TINTA_DE_RANGO,
  'fase-avanzado': { claro: '#f2a27c', oscuro: '#ee9670' },
  'fase-avanzado-tinta': TINTA_DE_RANGO,
  'fase-experto': { claro: '#e8767c', oscuro: '#e0707a' },
  'fase-experto-tinta': TINTA_DE_RANGO,
};

/** Los nombres de esos 18 colores, en el orden de `rangos.css`: cada color y su tinta. */
export const NOMBRES_DE_COLOR_DE_RANGO = Object.keys(COLORES_DE_RANGO) as readonly NombreDeColorDeRango[];

const DE_FABRICA: Readonly<Record<NombreDeTemaBase, ColoresDelTema>> = {
  Base: {
    papel: { claro: '#f6f1e7', oscuro: '#171512' },
    superficie: { claro: '#fffdf8', oscuro: '#23201b' },
    tinta: { claro: '#1c1a17', oscuro: '#f3eee4' },
    'tinta-suave': { claro: '#5a5348', oscuro: '#bdb5a6' },
    linea: { claro: '#1c1a17', oscuro: '#847c6e' },
    'linea-suave': { claro: '#d8cfbe', oscuro: '#3a362f' },
    'bloque-melocoton': { claro: '#ffd8c2', oscuro: '#4a2c1f' },
    'bloque-menta': { claro: '#cdebd8', oscuro: '#1d3a2a' },
    'bloque-cielo': { claro: '#cfe3f6', oscuro: '#1c2f45' },
    'bloque-limon': { claro: '#f6e8a8', oscuro: '#3b3416' },
    elegida: { claro: '#cfe3f6', oscuro: '#1d3350' },
    'elegida-tinta': { claro: '#1c1a17', oscuro: '#f3eee4' },
    boton: { claro: '#1c1a17', oscuro: '#f3eee4' },
    'boton-texto': { claro: '#fffdf8', oscuro: '#171512' },
    'boton-pulsado': { claro: '#1c1a17', oscuro: '#f3eee4' },
    'pestana-activa': { claro: '#f6e8a8', oscuro: '#3b3416' },
    'pestana-activa-tinta': { claro: '#1c1a17', oscuro: '#f3eee4' },
    pista: { claro: '#fffdf8', oscuro: '#23201b' },
    'pista-borde': { claro: '#1c1a17', oscuro: '#847c6e' },
    acierto: { claro: '#9ff5b7', oscuro: '#296d40' },
    'acierto-tinta': { claro: '#0c2416', oscuro: '#e6faec' },
    fallo: { claro: '#ee9781', oscuro: '#611f0e' },
    'fallo-tinta': { claro: '#2e0c04', oscuro: '#ffeae3' },
    error: { claro: '#a1260e', oscuro: '#ffa38c' },
    foco: { claro: '#014ec4', oscuro: '#96befe' },
  },
  Mar: {
    papel: { claro: '#d0f1f5', oscuro: '#0a2933' },
    superficie: { claro: '#e6fbfc', oscuro: '#153944' },
    tinta: { claro: '#022330', oscuro: '#e9f7f7' },
    'tinta-suave': { claro: '#2f596a', oscuro: '#b3d3d7' },
    linea: { claro: '#025066', oscuro: '#76b3be' },
    'linea-suave': { claro: '#b1d5dc', oscuro: '#325660' },
    'bloque-melocoton': { claro: '#fec8b3', oscuro: '#6a3829' },
    'bloque-menta': { claro: '#a2ebd3', oscuro: '#195344' },
    'bloque-cielo': { claro: '#aeddfc', oscuro: '#244b6b' },
    'bloque-limon': { claro: '#f7e890', oscuro: '#564d20' },
    elegida: { claro: '#89beeb', oscuro: '#2b568b' },
    'elegida-tinta': { claro: '#022330', oscuro: '#e9f7f7' },
    boton: { claro: '#04596b', oscuro: '#5edada' },
    'boton-texto': { claro: '#f3fcfd', oscuro: '#011922' },
    'boton-pulsado': { claro: '#034251', oscuro: '#3abdbf' },
    'pestana-activa': { claro: '#8ae2e7', oscuro: '#02646d' },
    'pestana-activa-tinta': { claro: '#022e3a', oscuro: '#dcf9f8' },
    pista: { claro: '#b4eaee', oscuro: '#124e57' },
    'pista-borde': { claro: '#04596b', oscuro: '#5edada' },
    acierto: { claro: '#a6f8b7', oscuro: '#2c6d3e' },
    'acierto-tinta': { claro: '#0d2814', oscuro: '#ecf9ee' },
    fallo: { claro: '#f6a97a', oscuro: '#582401' },
    'fallo-tinta': { claro: '#42170a', oscuro: '#fef2ee' },
    error: { claro: '#a82418', oscuro: '#fea28b' },
    foco: { claro: '#145ec1', oscuro: '#80c5ff' },
  },
  Arcilla: {
    papel: { claro: '#fae4cc', oscuro: '#342017' },
    superficie: { claro: '#fff4e6', oscuro: '#452e23' },
    tinta: { claro: '#321b13', oscuro: '#faf2e9' },
    'tinta-suave': { claro: '#6d4c3f', oscuro: '#ddc8b5' },
    linea: { claro: '#683e2f', oscuro: '#c69e84' },
    'linea-suave': { claro: '#e2c9b4', oscuro: '#62493d' },
    'bloque-melocoton': { claro: '#ffc1a5', oscuro: '#6e3a26' },
    'bloque-menta': { claro: '#c1e3ba', oscuro: '#365030' },
    'bloque-cielo': { claro: '#c3dae6', oscuro: '#354b58' },
    'bloque-limon': { claro: '#fad77e', oscuro: '#614c1d' },
    elegida: { claro: '#cf8b74', oscuro: '#c79170' },
    'elegida-tinta': { claro: '#321b13', oscuro: '#281109' },
    boton: { claro: '#a73b15', oscuro: '#f4a16d' },
    'boton-texto': { claro: '#fef9f3', oscuro: '#281109' },
    'boton-pulsado': { claro: '#87270a', oscuro: '#de844f' },
    'pestana-activa': { claro: '#febd97', oscuro: '#8c431f' },
    'pestana-activa-tinta': { claro: '#5e1d06', oscuro: '#ffefde' },
    pista: { claro: '#f9d2b4', oscuro: '#603a29' },
    'pista-borde': { claro: '#a73b15', oscuro: '#f4a16d' },
    acierto: { claro: '#b3f6ab', oscuro: '#396839' },
    'acierto-tinta': { claro: '#132810', oscuro: '#edf9ed' },
    fallo: { claro: '#f4b175', oscuro: '#5d3502' },
    'fallo-tinta': { claro: '#421519', oscuro: '#fff2f1' },
    error: { claro: '#a51e24', oscuro: '#ffa697' },
    foco: { claro: '#015ba6', oscuro: '#78c7fd' },
  },
  Prado: {
    papel: { claro: '#ebf1cf', oscuro: '#162b1b' },
    superficie: { claro: '#f8f9e2', oscuro: '#233b28' },
    tinta: { claro: '#0e2513', oscuro: '#f3f5e6' },
    'tinta-suave': { claro: '#3c5b42', oscuro: '#c5d2b2' },
    linea: { claro: '#295233', oscuro: '#91b389' },
    'linea-suave': { claro: '#c9d7b4', oscuro: '#3e5743' },
    'bloque-melocoton': { claro: '#fec6a8', oscuro: '#673b26' },
    'bloque-menta': { claro: '#b0ebca', oscuro: '#28523c' },
    'bloque-cielo': { claro: '#bfe0e4', oscuro: '#2d4e54' },
    'bloque-limon': { claro: '#f6e87c', oscuro: '#58511a' },
    elegida: { claro: '#f2dc4e', oscuro: '#cdbd3a' },
    'elegida-tinta': { claro: '#0e2513', oscuro: '#0e2513' },
    boton: { claro: '#0d6332', oscuro: '#b9eb72' },
    'boton-texto': { claro: '#fafbf0', oscuro: '#09200f' },
    'boton-pulsado': { claro: '#034a23', oscuro: '#a2d060' },
    'pestana-activa': { claro: '#efe26b', oscuro: '#46712b' },
    'pestana-activa-tinta': { claro: '#112e13', oscuro: '#ebf7da' },
    pista: { claro: '#dbe9b5', oscuro: '#304e31' },
    'pista-borde': { claro: '#0d6332', oscuro: '#b9eb72' },
    acierto: { claro: '#b2f5b5', oscuro: '#346c42' },
    'acierto-tinta': { claro: '#102812', oscuro: '#ecf9ee' },
    fallo: { claro: '#faad7d', oscuro: '#592300' },
    'fallo-tinta': { claro: '#42170a', oscuro: '#fef2ee' },
    error: { claro: '#a9231e', oscuro: '#fea28f' },
    foco: { claro: '#145ec1', oscuro: '#80c5ff' },
  },
};

/** Todas las variables de color de un tema (sin los guiones de `--nombre`), en el orden de `tokens.css`. */
export const NOMBRES_DE_COLOR = Object.keys(DE_FABRICA.Base) as readonly NombreDeColor[];

/** Los colores del tema de fábrica, cada uno en claro y en oscuro. */
export function coloresDeFabrica(nombre: NombreDeTemaBase): ColoresDelTema {
  return DE_FABRICA[nombre];
}

/** Lo que decide la persona en un tema de fábrica: el papel, el botón principal y los cuatro bloques, en claro. */
export function borradorDeFabrica(base: NombreDeTemaBase): BorradorDeTema {
  const colores = coloresDeFabrica(base);
  return {
    base,
    fondo: colores.papel.claro,
    acento: colores.boton.claro,
    bloques: {
      melocoton: colores['bloque-melocoton'].claro,
      menta: colores['bloque-menta'].claro,
      cielo: colores['bloque-cielo'].claro,
      limon: colores['bloque-limon'].claro,
    },
  };
}

/** Si el texto es el nombre de un tema de fábrica, ya con su tipo. */
export function esTemaBase(nombre: string): nombre is NombreDeTemaBase {
  return TEMAS_BASE.some((base) => base === nombre);
}
