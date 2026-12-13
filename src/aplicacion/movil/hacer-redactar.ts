import type { Nube } from './nube.ts';
import type { ContextoDelServicio, Desenlace } from './hacedores.ts';
import type { PeticionDeLaNube } from './rutas.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/**
 * Si la petición de redactar ya tiene todo lo que necesita para hacerse: todos los trozos (`campos.trozos`, de `0` a `trozos - 1`) y
 * que `huellaDelPdf` de su concatenación sea `campos.huella`. Sin trozos (`campos.trozos` ausente o `0`: el PC ya tiene el
 * documento, MOVI-9.6) está lista. El servicio la espera, sin reclamarla, hasta que lo sea (MOVI-9.4); no escribe nada.
 */
export function estaListaParaRedactar(nube: Nube, peticion: PeticionDeLaNube): Promise<boolean> {
  return sinImplementar(nube, peticion);
}

/**
 * Redacta material de un PDF que subió el móvil (MOVI-9). Lee `campos.dominio`, `campos.documento`, `campos.desde` y `campos.hasta`.
 *
 * 1. Si `listarMaterial` dice que el PC ya tiene el documento, no lo añade (MOVI-9.6). Si no lo tiene y la petición no lleva trozos,
 *    `error` con `motivo` `sin_documento` (`MOTIVO_SIN_DOCUMENTO`). Si lo tiene que añadir, junta los `bytes` de los trozos en orden
 *    y llama a `anadirMaterial({dominio, nombre: documento, bytes})`.
 * 2. Un rechazo de `anadirMaterial` es un `error`: `documento_sin_texto` con `motivo` `sin_texto` (`MOTIVO_SIN_TEXTO`) y el texto de
 *    MATE-1.6; otro rechazo, `desenlaceDeUnRechazo`. El resultado de un error lleva `documentoEnElPc` (verdadero si el documento ya
 *    estaba o se añadió, aunque la IA fallara después: MOVI-9.9).
 * 3. Borra los trozos de la nube en un lote, también si algo falló.
 * 4. Redacta con `redactarBorrador({dominio, documento, desde, hasta})`: sus rechazos (MATE-2.21 por `hasta` o `desde`, la IA que no
 *    pudo, `sin_ia`) son un `error`; el de la IA, con `motivo` `ia_no_pudo`.
 * 5. `hecha` con un `ResultadoDeRedactarEnLaNube`: la revisión del borrador pendiente del dominio (`abrirRevision`, con marcas y
 *    avisos), una ficha por ítem, los objetivos con los ids de sus ítems y las páginas que citan sus piezas, cada una con
 *    `contextoDeLaCita` sobre `textosDelMaterial`, una sola vez por documento y lugar.
 */
export function hacerRedactar(contexto: ContextoDelServicio, peticion: PeticionDeLaNube): Promise<Desenlace> {
  return sinImplementar(contexto, peticion);
}
