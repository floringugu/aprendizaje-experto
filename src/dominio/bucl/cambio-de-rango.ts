// Lo que dice el paso 1 del bucle de un objetivo cuyo rango ha cambiado desde el bucle anterior (BUCL-4). Función
// pura: no sabe de estado, de fechas ni de configuración; quien llama le da el rango de entonces y el de ahora.
// Es el único sitio donde están la cadena de cada cambio y la regla de cuándo es «sube», «baja» o «vuelve».

import type { RangoCalculado } from '../mast/rangos.ts';

/**
 * El cambio de rango de `objetivo` (el texto con que se le nombra: hoy su id) de `antes` a `ahora`, o `undefined`
 * si no hay ninguno. Los puestos, de menor a mayor, son: sin rango, Bronce I, Bronce II, Bronce III, Plata, Oro y
 * Diamante; el texto de un puesto es su rango y, solo en Bronce, su nivel («Bronce II», «Plata»).
 * - Mismo puesto, o `ahora` sin rango: `undefined` (BUCL-4.2; un objetivo no pierde su rango sin más).
 * - `antes` sin rango y `ahora` con él: «<objetivo> empieza en <puesto>» (BUCL-4.4).
 * - `ahora` más alto que `antes`, también dentro de Bronce: «<objetivo> sube a <puesto>».
 * - `ahora` más bajo y ambos en Bronce: «<objetivo> baja a <puesto>» («O1 baja a Bronce II»).
 * - `ahora` más bajo y `antes` ya dominado (Plata o más) y `ahora` en Bronce: «<objetivo> vuelve a <puesto>»
 *   («O1 vuelve a Bronce III»). Una bajada entre Plata, Oro y Diamante no puede ocurrir con el criterio de MAST,
 *   pero si ocurriera, «baja a».
 */
export function cambioDeRango(objetivo: string, antes: RangoCalculado, ahora: RangoCalculado): string | undefined {
  const puestoAntes = posicionDe(antes);
  const puestoAhora = posicionDe(ahora);
  // @BUCL-4.2 Mismo puesto, o ahora sin rango (la posición 0): no hay cambio que decir.
  if (puestoAhora === puestoAntes || puestoAhora === 0) {
    return undefined;
  }
  const texto = `${objetivo} ${verboDelCambio(puestoAntes, puestoAhora, ahora)} ${textoDelPuesto(ahora)}`;
  return texto;
}

/**
 * Los puestos de menor a mayor. La posición en la lista es la escala numérica con que se comparan; la posición 0
 * es «sin rango» y su texto nunca se dice.
 */
const PUESTOS = ['sin rango', 'Bronce I', 'Bronce II', 'Bronce III', 'Plata', 'Oro', 'Diamante'];

/** La posición de un rango en `PUESTOS`. Bronce sin nivel cuenta como Bronce I, su nivel más bajo. */
function posicionDe(rango: RangoCalculado): number {
  if (rango.rango === undefined) {
    return 0;
  }
  return PUESTOS.indexOf(textoDelPuesto(rango));
}

/** El texto del puesto de un rango con rango: «Bronce II», «Plata»... Bronce sin nivel es «Bronce I». */
function textoDelPuesto(rango: RangoCalculado): string {
  if (rango.rango === 'Bronce') {
    return `Bronce ${rango.nivel ?? 'I'}`;
  }
  return rango.rango ?? PUESTOS[0] ?? '';
}

/**
 * La palabra que une el objetivo con el puesto nuevo. Solo se llama con cambio y con `ahora` con rango.
 * - @BUCL-4.4 Venía sin rango: «empieza en».
 * - @BUCL-4.1 Sube: «sube a»; baja: «baja a», salvo que el objetivo estuviera dominado (Plata o más) y caiga a
 *   Bronce, que «vuelve a».
 */
function verboDelCambio(puestoAntes: number, puestoAhora: number, ahora: RangoCalculado): string {
  if (puestoAntes === 0) {
    return 'empieza en';
  }
  if (puestoAhora > puestoAntes) {
    return 'sube a';
  }
  const estabaDominado = puestoAntes >= PUESTOS.indexOf('Plata');
  return estabaDominado && ahora.rango === 'Bronce' ? 'vuelve a' : 'baja a';
}
