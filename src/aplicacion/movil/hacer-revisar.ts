import type { ContextoDelServicio, Desenlace } from './hacedores.ts';
import type { PeticionDeLaNube } from './rutas.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/**
 * Aplica en el PC una decisión de revisión que tomó la persona en el móvil (MOVI-10); no pasa por la IA. Lee `campos.dominio`,
 * `campos.decision` (`aprobar`, `descartar`, `corregir` o `deshacer`), `campos.item` (la pieza) y, si corrige, `campos.corregida`.
 *
 * Aplica la decisión una sola vez aunque el servicio se apague entre aplicarla y dejar su resultado (MOVI-10.13): antes de aplicar mira si el
 * PC ya guardó el desenlace de esta petición en `movil/revisiones/<id>.json` (`ficheros`) y, si está, lo devuelve sin aplicar nada; si no,
 * aplica con `contexto.revision` (`aprobarPieza`, `descartarPieza`, `corregirPieza` o `deshacer`) y guarda el desenlace en ese fichero
 * antes de devolverlo, para que el servicio lo escriba en la nube.
 *
 * - `hecha` con un `ResultadoDeRevisarEnLaNube`: la decisión, la pieza y el estado de la revisión del dominio otra vez calculado
 *   (`abrirRevision` sin filtro). `ofreceDeshacer` es verdadero tras aprobar, descartar o corregir, y falso tras deshacer.
 * - `error` con el rechazo de MATE tal cual (`desenlaceDeUnRechazo`: `pieza_no_encontrada`, `objetivo_pendiente`, `nada_que_deshacer`, el
 *   `campo` de una corrección sin el formato del contenido). Una decisión que no es una de las cuatro, o sin pieza, da `error` con `motivo` `decision`.
 * - Si el aprobado cambió, llama a `contexto.publicarElMaterial()` antes de devolver (MOVI-5.10).
 */
export function hacerRevisar(contexto: ContextoDelServicio, peticion: PeticionDeLaNube): Promise<Desenlace> {
  return sinImplementar(contexto, peticion);
}
