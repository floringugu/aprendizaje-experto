import { aceptar, type Resultado } from '../comun/resultado.ts';
import { leerMesa } from '../mate/mesa-guardada.ts';
import type { ContextoDelServicio } from './hacedores.ts';
import type { EstadoDeLaRevisionEnLaNube, FichaDelBorrador } from './resultados.ts';

/**
 * El estado de la revisión del borrador de `dominio`, que vuelve a la app con redactar y con cada decisión de revisar (MOVI-9, MOVI-10):
 * la revisión de MATE sin filtro (`abrirRevision`, con las marcas y los avisos de reservados otra vez calculados), una ficha por cada ítem
 * pendiente del borrador, con su enunciado y su feedback, y `ofreceDeshacer`, que decide quien llama: el hueco de deshacer vive en
 * `contexto.revision` y no se puede leer desde fuera. Si la revisión o la mesa no se pueden leer, devuelve ese rechazo de MATE tal cual.
 */
export function estadoDeLaRevision(
  contexto: ContextoDelServicio,
  dominio: string,
  ofreceDeshacer: boolean,
): Resultado<EstadoDeLaRevisionEnLaNube> {
  const revision = contexto.revision.abrirRevision({ dominio });
  if (!revision.ok) {
    return revision;
  }
  // `abrirRevision` ya leyó la mesa y la dio por buena, así que esta segunda lectura solo falla si alguien toca los ficheros entre las dos.
  const lectura = leerMesa(contexto.dependencias.ficheros, dominio);
  if (!lectura.ok) {
    return lectura;
  }
  // Todo ítem del borrador está pendiente: aprobar o descartar lo saca de él. Solo se copian los tres campos que enseña la pantalla.
  const fichas: readonly FichaDelBorrador[] = lectura.valor.mesa.borrador.items.map(({ id, enunciado, feedback }) => ({
    id,
    enunciado,
    feedback,
  }));
  return aceptar({ revision: revision.valor, fichas, ofreceDeshacer });
}
