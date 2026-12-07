import type { TemaVisible } from '../../aplicacion/pant/temas.ts';

// El tema elegido en la página (PANT-4): un tema de fábrica sale del CSS común, con `<html data-paleta>`; uno personal, de una
// hoja aparte, `/tema.css`, que `documento` enlaza detrás de `<ruta con versión>/estilo/estilo.css`. Esa hoja NO lleva
// versión (`/tema.css` a secas, con `no-store`): sus colores son un dato del usuario. La CSP (`default-src 'self'`) no
// deja ni `style=""` ni `<style>`, y por eso los colores de un tema personal viajan en una hoja.

/** La ruta de la hoja con los colores del tema personal elegido; la sirve Ajustes como recurso. */
export const RUTA_DE_LA_HOJA_DEL_TEMA = '/tema.css';

/**
 * El valor de `<html data-paleta>` del tema: el de su tema base en minúsculas (`mar`, `arcilla`, `prado`), también en un tema
 * personal, que de ahí toma lo que no calcula (`--velo`). Base es el CSS de `:root`, sin atributo: `undefined`.
 */
export function paletaDelTema(tema: TemaVisible): string | undefined {
  // Base es el CSS de `:root`: sin atributo, `[data-paleta]` no lo toca.
  return tema.base === 'Base' ? undefined : tema.base.toLowerCase();
}

/** Las 25 variables de color del tema, `--papel: light-dark(#claro, #oscuro);` una tras otra: lo que comparten las dos hojas. */
function variablesDelTema(tema: TemaVisible): string {
  // `Object.entries` pierde el tipo de las claves, pero `ColoresDelTema` solo tiene `NombreDeColor`: son las 25 variables.
  return Object.entries(tema.colores)
    .map(([nombre, { claro, oscuro }]) => `--${nombre}: light-dark(${claro}, ${oscuro});`)
    .join('');
}

/**
 * La hoja de un tema personal: una sola regla `:root { --papel: light-dark(#claro, #oscuro); … }` con sus 25 colores (cada
 * `NombreDeColor` como `--<nombre>`), sin capa, así que gana a `@layer tokens` de `estilo.css`. Un tema de fábrica no necesita
 * hoja: `''`. Solo lleva colores `#rrggbb` de `ColoresDelTema`, nunca texto de la persona (el nombre del tema no va).
 */
export function hojaDelTema(tema: TemaVisible): string {
  if (!tema.personal) {
    return '';
  }
  return `:root{${variablesDelTema(tema)}}`;
}

/**
 * La hoja de la vista previa del editor: una sola regla `.vista-previa{--papel: light-dark(#claro, #oscuro);…}` con los 25 colores
 * del tema (como `hojaDelTema`, pero acotada a `.vista-previa`, así que no cambia el resto de la página) y siempre, también
 * si el tema no es personal. El modo lo fija el CSS común con `color-scheme` de `.vista-previa`.
 */
export function hojaDeLaVistaPrevia(tema: TemaVisible): string {
  return `.vista-previa{${variablesDelTema(tema)}}`;
}
