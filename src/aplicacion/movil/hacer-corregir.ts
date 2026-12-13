import type { ContextoDelServicio, Desenlace } from './hacedores.ts';
import type { PeticionDeLaNube } from './rutas.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/**
 * Corrige una pregunta abierta con la IA del PC (MOVI-3, RECU-7). Lee `campos.dominio`, `campos.item` y `campos.respuesta`; el ítem es
 * un `ItemAbierto` del aprobado (`leerAprobado`). Corrige con `corregirPregunta(leerIaDeExamenes(), abiertaACorregir(item, respuesta), cifras)`
 * y las cifras de `cifrasDeLaCorreccion`, que se leen en cada petición.
 *
 * - `hecha` con un `ResultadoDeCorregirEnLaNube`: la `CorreccionDeAbierta` de RECU (`correccionDeLaAbierta`), no el intento.
 * - `error` con `motivo` `ia_no_pudo` y el texto de RECU-7.8 («La IA no ha podido corregir el ítem X.») si no hay IA configurada o
 *   no se leyó ninguna pasada.
 * - `error` con el rechazo de `leerAprobado` si el aprobado no se puede leer, y `pieza_no_encontrada` si el ítem no existe o no es
 *   una pregunta abierta.
 */
export function hacerCorregir(contexto: ContextoDelServicio, peticion: PeticionDeLaNube): Promise<Desenlace> {
  return sinImplementar(contexto, peticion);
}
