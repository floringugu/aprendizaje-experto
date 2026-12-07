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
  throw new Error(`sin implementar: ${objetivo} ${JSON.stringify([antes, ahora])}`);
}
