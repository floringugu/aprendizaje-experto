import { esAbierto, type ItemValidado } from '../comun/contenido.ts';
import type { CambioEnLaNube } from './nube.ts';
import type { ContextoDelServicio } from './hacedores.ts';
import { leerDominios } from '../mate/indice-de-dominios.ts';
import { leerAprobado, rutaDelAprobado } from '../mate/mesa-guardada.ts';
import { huellaDelMaterial, rutaDelMaterial, UID_DEL_DUENO } from './rutas.ts';
import type { MaterialPublicado } from './rutas.ts';

/**
 * Publica en la nube el contenido aprobado de cada dominio del PC (`contenido/<dominio>.json`, nunca el borrador) en
 * `rutaDelMaterial(UID_DEL_DUENO, dominio)` como un `MaterialPublicado`, solo si su `huellaDelMaterial` no es la que ya está
 * publicada: un dominio que no cambió no se escribe (MOVI-5.10). Los dominios salen de `leerDominios` y el contenido, de
 * `leerAprobado`; un dominio sin fichero aprobado, o cuyo aprobado no se puede leer, no se publica. Se llama al arrancar y cada vez que
 * el PC cambia el aprobado, desde la web del PC o desde el móvil.
 */
export async function publicarElMaterial(contexto: Pick<ContextoDelServicio, 'dependencias' | 'nube'>): Promise<void> {
  const { dependencias, nube } = contexto;
  const dominios = leerDominios(dependencias.ficheros);
  const candidatos = await Promise.all(
    dominios.map(async (dominio): Promise<CambioEnLaNube | undefined> => {
      const material = materialAprobado(contexto, dominio);
      if (material === undefined) {
        return undefined;
      }
      const ruta = rutaDelMaterial(UID_DEL_DUENO, dominio);
      const publicado = await nube.leer(ruta);
      return publicado?.campos['huella'] === material.huella ? undefined : { ruta, campos: { ...material } };
    }),
  );
  // Un solo lote con todos los dominios que cambiaron: o se publican todos o ninguno, y sin cambios no se escribe nada.
  const cambios = candidatos.filter((cambio): cambio is CambioEnLaNube => cambio !== undefined);
  if (cambios.length > 0) {
    await nube.escribir(cambios);
  }
}

/**
 * El ítem tal como se publica: una pregunta abierta va con su rúbrica y su respuesta de referencia, que la app enseña tras corregir, y
 * sin los ejemplos por nivel, que son de la IA. Un ítem cerrado va igual.
 */
function sinLosEjemplos(item: ItemValidado): object {
  if (!esAbierto(item)) {
    return item;
  }
  const { rubrica, referencia } = item.respuesta;
  return { ...item, respuesta: { rubrica, referencia } };
}

/**
 * Lo que se publica de un dominio, o `undefined` si no se publica. `leerAprobado` da un contenido vacío si no hay fichero, y un
 * dominio sin aprobar no tiene que aparecer en el móvil, así que primero se mira si el fichero existe.
 */
function materialAprobado(
  contexto: Pick<ContextoDelServicio, 'dependencias'>,
  dominio: string,
): MaterialPublicado | undefined {
  const { ficheros } = contexto.dependencias;
  if (ficheros.leer(rutaDelAprobado(dominio)) === undefined) {
    return undefined;
  }
  const aprobado = leerAprobado(ficheros, dominio);
  if (!aprobado.ok) {
    return undefined;
  }
  // Se publica la copia que sale del JSON, que ya no tiene `undefined` (Firestore no los admite), y se huella esa misma copia.
  // `MaterialPublicado.contenido` es un `ContenidoDominio` sin preguntas abiertas, y el aprobado puede llevarlas: de ahí el `as` (D-MOVI-32).
  const contenido = JSON.parse(
    JSON.stringify({ ...aprobado.valor, items: aprobado.valor.items.map(sinLosEjemplos) }),
  ) as MaterialPublicado['contenido'];
  return { huella: huellaDelMaterial(contenido), contenido };
}
