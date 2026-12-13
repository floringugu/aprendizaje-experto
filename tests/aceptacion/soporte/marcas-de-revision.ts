import { presente } from './comprobar.ts';

/**
 * Lo que dice la pantalla de revisión → la marca que devuelve la aplicación (MATE-3, MOVI-10). Son textos y no `Marca`: así los
 * steps no dependen de que el tipo ya declare `un_solo_paso` (MATE-3.5).
 */
const MARCAS: Readonly<Record<string, string>> = {
  'No está en tu material': 'sin_fuente',
  'Cita no encontrada': 'cita_no_encontrada',
  'Un solo paso': 'un_solo_paso',
};

/** La marca de la aplicación que corresponde a lo que dice la pantalla; falla si la pantalla no tiene esa marca. */
export function aMarca(texto: string): string {
  return presente(MARCAS[texto], `la marca «${texto}»`);
}
