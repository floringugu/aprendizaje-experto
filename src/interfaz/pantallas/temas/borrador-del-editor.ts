import type { BorradorDeTema, CampoEditable, ModoDeColor, NombreDeBloque } from '../../../aplicacion/pant/temas.ts';
import { CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA } from '../../cliente/editor-de-tema.ts';

// El editor no tiene estado en el servidor: el borrador viaja en la URL de un `GET` (`/temas/editar?fondo=#…`) y en el cuerpo
// de un `POST`, con estos campos. Un campo que falta o no es un color `#rrggbb` se queda como el de la partida.

/** Los campos del formulario del editor, además de los colores (`fondo`, `acento`, `bloque-melocoton`…). */
export const CAMPO_DE_LA_BASE = 'base';
export const CAMPO_DEL_NOMBRE = 'nombre';
/** El nombre del tema guardado que se edita; sin él, el editor es de un tema nuevo. */
export const CAMPO_DEL_REEMPLAZO = 'reemplaza';

/** Los seis campos de color, en el orden en que el editor los pinta y los manda: el fondo, el acento y los cuatro bloques. */
export const CAMPOS_DE_COLOR: readonly CampoEditable[] = [
  'fondo',
  'acento',
  'bloque-melocoton',
  'bloque-menta',
  'bloque-cielo',
  'bloque-limon',
];

/** De qué bloque del borrador es cada campo `bloque-…`: un `Record` para que el compilador avise si hay un bloque nuevo. */
const BLOQUE_DEL_CAMPO: Readonly<Record<`bloque-${NombreDeBloque}`, NombreDeBloque>> = {
  'bloque-melocoton': 'melocoton',
  'bloque-menta': 'menta',
  'bloque-cielo': 'cielo',
  'bloque-limon': 'limon',
};

/** Un color `#rrggbb` (tres pares de dígitos hexadecimales, en mayúsculas o en minúsculas). */
const COLOR_HEXADECIMAL = /^#[0-9a-f]{6}$/iu;

/** El color que tiene el borrador en ese campo. */
export function colorDelCampo(borrador: BorradorDeTema, campo: CampoEditable): string {
  if (campo === 'fondo') {
    return borrador.fondo;
  }
  if (campo === 'acento') {
    return borrador.acento;
  }
  return borrador.bloques[BLOQUE_DEL_CAMPO[campo]];
}

/** El mismo borrador con otro color en ese campo; los demás campos y la base no cambian. */
export function conElColor(borrador: BorradorDeTema, campo: CampoEditable, color: string): BorradorDeTema {
  if (campo === 'fondo') {
    return { ...borrador, fondo: color };
  }
  if (campo === 'acento') {
    return { ...borrador, acento: color };
  }
  return { ...borrador, bloques: { ...borrador.bloques, [BLOQUE_DEL_CAMPO[campo]]: color } };
}

/**
 * El borrador que dicen los parámetros sobre la `partida`: cada campo de color (`fondo`, `acento`, `bloque-melocoton`,
 * `bloque-menta`, `bloque-cielo`, `bloque-limon`) que traiga un `#rrggbb` (tres dígitos hexadecimales por canal, sin importar
 * mayúsculas) lo cambia, y los demás se quedan como estaban. `base` es el de la partida: no se lee de los parámetros.
 */
export function borradorDeLosParametros(parametros: URLSearchParams, partida: BorradorDeTema): BorradorDeTema {
  return CAMPOS_DE_COLOR.reduce((borrador, campo) => {
    const color = parametros.get(campo);
    // En minúsculas: es como la aplicación admite y guarda los colores, y `#A1B2C3` y `#a1b2c3` son el mismo.
    return color !== null && COLOR_HEXADECIMAL.test(color)
      ? conElColor(borrador, campo, color.toLowerCase())
      : borrador;
  }, partida);
}

/**
 * Los parámetros que describen el editor: la `base` del borrador, `nombre` (si no está vacío), `reemplaza` (si lo hay) y los
 * seis colores del borrador, en ese orden. Con ellos se pide la vista previa y la revisión (`/temas/vista-previa.css?…`,
 * `/temas/editar?…`) y se vuelve al editor tras rechazar un guardado. No llevan el modo de la vista previa (`conElModo`) y el
 * editor empieza en claro.
 */
export function parametrosDelEditor(
  borrador: BorradorDeTema,
  nombre: string,
  reemplaza: string | undefined,
): URLSearchParams {
  const parametros = new URLSearchParams({ [CAMPO_DE_LA_BASE]: borrador.base });
  if (nombre !== '') {
    parametros.append(CAMPO_DEL_NOMBRE, nombre);
  }
  if (reemplaza !== undefined) {
    parametros.append(CAMPO_DEL_REEMPLAZO, reemplaza);
  }
  for (const campo of CAMPOS_DE_COLOR) {
    parametros.append(campo, colorDelCampo(borrador, campo));
  }
  return parametros;
}

/**
 * Los mismos parámetros con `modo-de-la-vista-previa` al final, para que recargar el editor sin JavaScript (o volver a él tras
 * un rechazo) no lo devuelva a claro. No cambia los que recibe.
 */
export function conElModo(parametros: URLSearchParams, modo: ModoDeColor): URLSearchParams {
  const conModo = new URLSearchParams(parametros);
  conModo.set(CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA, modo);
  return conModo;
}

/**
 * El modo de la vista previa que dicen los parámetros (`modo-de-la-vista-previa`): `oscuro` solo si vale exactamente
 * `oscuro`; ausente, vacío o con cualquier otro valor, `claro`. Sin JavaScript el modo viaja en el formulario y en las URL
 * del editor, y esta lectura lo recupera al recargar.
 */
export function modoDeLosParametros(parametros: URLSearchParams): ModoDeColor {
  return parametros.get(CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA) === 'oscuro' ? 'oscuro' : 'claro';
}
