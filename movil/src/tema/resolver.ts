// Qué paleta y qué modo se ven, sin nada de React Native: se prueba con vitest en Node.
import { PALETAS, type Colores, type ModoDeColor, type NombreDePaleta } from './paletas.ts';

export type PreferenciaDeModo = 'automatico' | ModoDeColor;

/** El modo que se ve: el fijado por la persona o, en automático, el del sistema (claro si el sistema no lo dice). */
export function resolverModo(preferencia: PreferenciaDeModo, sistema: ModoDeColor | null | undefined): ModoDeColor {
  if (preferencia !== 'automatico') return preferencia;
  return sistema === 'oscuro' ? 'oscuro' : 'claro';
}

export interface Tema {
  readonly paleta: NombreDePaleta;
  readonly modo: ModoDeColor;
  readonly colores: Colores;
}

/** El tema de una paleta y un modo ya elegidos. */
export function crearTema(paleta: NombreDePaleta, modo: ModoDeColor): Tema {
  return { paleta, modo, colores: PALETAS[paleta][modo] };
}
