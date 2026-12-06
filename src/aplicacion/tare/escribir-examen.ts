import type { Entorno } from '../comun/estado.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import type { ResultadoDeEmpezar } from './examen-final.ts';

// Empezar el «Examen final»: la IA reconoce los exámenes del material, escribe el examen con ellos de modelo (o
// con los que busque en internet, si no hay ninguno), y la aplicación lo comprueba antes de presentarlo (TARE-2.3
// a TARE-2.9, TARE-3.3). Las preguntas no pasan por el borrador ni por la revisión del material (TARE-2.6).

/**
 * En este orden:
 * 1. Rechaza, como `enDominio`, un dominio que no existe; entrega el examen en curso si se acabó su tiempo
 *    (`entregarSiSeAcabo`).
 * 2. Rechaza si no `todosDominados` (el examen aparece al dominarlos) o si hay un examen en curso.
 * 3. Rechaza con `causa` `sin_ia` si `leerIaDeExamenes` falta o da `undefined`.
 * 4. Lee los documentos del material (`documentosDelMaterial` y `lecturaDelDocumento`; los que no se pueden leer se
 *    saltan) y, si hay alguno, pide a la IA que reconozca cuáles son exámenes (`reconocerExamenes`).
 * 5. Pide el examen (`escribirExamen`) con los objetivos (id e instrucción) en el orden del contenido, los
 *    modelos reconocidos y la lectura de cada uno (`documentosDeLosModelos`), `puedeBuscarEnInternet` solo si no hay ninguno, y como `enunciadosVistos` los de los ítems
 *    del contenido y luego los de las preguntas de los exámenes entregados.
 * 6. Si la IA da `null` (no encontró modelos en internet): no presentado, con la falta `sin_modelos` y la oferta
 *    `subir_examen_al_material` (TARE-2.5).
 * 7. Lo comprueba con `comprobarExamen` (los mismos enunciados, separados en los del contenido y los de los
 *    exámenes). Con faltas: no presentado, con ellas y la oferta `pedirlo_otra_vez` (TARE-2.7, TARE-3.3).
 * 8. Si no, empieza el examen con la hora del reloj y lo presenta (`presentar`).
 * Si la IA rechaza su promesa, la promesa de este caso se rechaza con el mismo error, sin cambiar nada: la pantalla
 * dice el motivo, como en la redacción del material.
 */
export function empezarExamenFinal(
  entorno: Entorno,
  peticion: PeticionDominio,
): Promise<Resultado<ResultadoDeEmpezar>> {
  throw new Error('sin cuerpo');
}
