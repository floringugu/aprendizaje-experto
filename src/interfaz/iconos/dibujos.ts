import { DIBUJOS_DE_CIENCIAS } from './dibujos-de-ciencias.ts';
import { DIBUJOS_DE_LETRAS } from './dibujos-de-letras.ts';

// Los dibujos de los iconos de los objetivos, de todos los ámbitos del catálogo, en el orden de
// `config/parametros/catalogo_iconos_objetivo.json`. Se parten en dos ficheros por tamaño (el límite de líneas del lint).

/** El contenido del <svg> de cada icono (solo los trazos), por id y en el orden del catálogo. */
export const DIBUJOS: ReadonlyMap<string, string> = new Map([...DIBUJOS_DE_CIENCIAS, ...DIBUJOS_DE_LETRAS]);
