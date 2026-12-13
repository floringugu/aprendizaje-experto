// Los colores de los cuatro temas base, cada uno en claro y en oscuro, sacados de `src/dominio/pant/temas-de-fabrica.ts`
// (`coloresDeFabrica`), que un test vigila contra `tokens.css`: una sola copia de los colores (decisión 2 de
// `docs/tickets/movil-base.md`). Solo cambia el nombre de cada color, de `tinta-suave` a `tintaSuave`.
import { TEMAS_BASE, coloresDeFabrica } from '../../../src/dominio/pant/temas-de-fabrica.ts';
import type { ColoresDelTema, ModoDeColor, NombreDeTemaBase } from '../../../src/dominio/pant/tipos-de-tema.ts';

type EnCamello<S extends string> = S extends `${infer A}-${infer B}` ? `${A}${Capitalize<EnCamello<B>>}` : S;

export type NombreDeColor = EnCamello<keyof ColoresDelTema>;
export type Colores = Readonly<Record<NombreDeColor, string>>;

export type NombreDePaleta = Lowercase<NombreDeTemaBase>;
const aNombreDePaleta = (tema: NombreDeTemaBase): NombreDePaleta => tema.toLowerCase() as NombreDePaleta;
export const NOMBRES_DE_PALETA = TEMAS_BASE.map(aNombreDePaleta);
export type { ModoDeColor };

const enCamello = (nombre: string): string => nombre.replace(/-(\w)/gu, (_, letra: string) => letra.toUpperCase());

function coloresEn(tema: NombreDeTemaBase, modo: ModoDeColor): Colores {
  const colores = Object.entries(coloresDeFabrica(tema)).map(([nombre, modos]) => [enCamello(nombre), modos[modo]]);
  return Object.fromEntries(colores) as Colores;
}

export const PALETAS = Object.fromEntries(
  TEMAS_BASE.map((tema) => [
    aNombreDePaleta(tema),
    { claro: coloresEn(tema, 'claro'), oscuro: coloresEn(tema, 'oscuro') },
  ]),
) as Readonly<Record<NombreDePaleta, Readonly<Record<ModoDeColor, Colores>>>>;
