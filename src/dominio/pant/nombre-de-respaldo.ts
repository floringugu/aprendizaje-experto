// El nombre de respaldo de un objetivo (PANT-14.3): mientras un objetivo no tiene nombre ni
// propuesta, las pantallas lo nombran por su instrucción recortada, con el icono «tema-general». La regla vive aquí, en un
// solo sitio, para que `pant-rangos` (Progreso) y `mate-iconos-datos` (el nombre con que se enseña un objetivo) no la repitan.

/** El carácter que cierra un nombre recortado; cuenta como uno más. */
export const PUNTOS_SUSPENSIVOS = '…';

/**
 * El nombre de respaldo de un objetivo: su `instruccion` en una sola línea y de `limite` caracteres como mucho.
 *
 * - Los saltos de línea y los espacios seguidos pasan a un solo espacio, y se quitan los de los extremos.
 * - Si el resultado tiene `limite` caracteres o menos, se devuelve entero (PANT-14.3).
 * - Si no, se corta antes de la primera palabra que no cabe y se le añade «…», que cuenta como un carácter: el
 *   resultado, con «…», no pasa de `limite`. Entre la última palabra y «…» no queda ningún espacio.
 * - Si ni la primera palabra cabe con «…», se corta dentro de ella: sus primeros `limite - 1` caracteres y «…».
 * - Un carácter es un punto de código de Unicode, no una unidad UTF-16: un emoji o una letra fuera del plano básico cuenta
 *   como uno y no se parte por la mitad.
 * - Una instrucción vacía o de solo espacios da el texto vacío.
 *
 * El `limite` llega de quien llama (`config/parametros/longitud_maxima_nombre_objetivo.json`): esta función no lee
 * configuración. Lanza `RangeError` si no es un entero de 1 o más, porque entonces no hay recorte posible.
 */
export function nombreDeRespaldo(instruccion: string, limite: number): string {
  if (!Number.isInteger(limite) || limite < 1) {
    throw new RangeError(`El límite debe ser un entero de 1 o más, y llegó ${String(limite)}`);
  }
  // Array.from separa por puntos de código: un emoji ocupa una posición y no se parte por la mitad.
  const caracteres = Array.from(unaSolaLinea(instruccion));
  if (caracteres.length <= limite) {
    return caracteres.join('');
  }
  return recortar(caracteres, limite);
}

/** Pasa a un solo espacio cualquier racha de espacios, tabuladores y saltos de línea, y quita las de los extremos. */
function unaSolaLinea(texto: string): string {
  return texto.trim().replace(/\s+/g, ' ');
}

/** Recorta unos caracteres que no caben entero: hasta la última palabra completa, o dentro de la primera, y «…». */
function recortar(caracteres: readonly string[], limite: number): string {
  // «…» ocupa un carácter, así que de la instrucción solo caben `limite - 1`.
  const presupuesto = limite - 1;
  const cabe = caracteres.slice(0, presupuesto);
  // Si justo después de lo que cabe hay un espacio, la última palabra de `cabe` está completa.
  const terminaEnPalabraCompleta = caracteres[presupuesto] === ' ';
  const ultimoEspacio = cabe.lastIndexOf(' ');
  // Sin ningún espacio en lo que cabe, la primera palabra no cabe entera: se corta dentro de ella.
  const hastaDonde = terminaEnPalabraCompleta || ultimoEspacio === -1 ? presupuesto : ultimoEspacio;
  return cabe.slice(0, hastaDonde).join('') + PUNTOS_SUSPENSIVOS;
}
