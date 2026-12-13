import type { ContextoDelServicio } from './hacedores.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/**
 * Publica en la nube el contenido aprobado de cada dominio del PC (`contenido/<dominio>.json`, nunca el borrador) en
 * `rutaDelMaterial(UID_DEL_DUENO, dominio)` como un `MaterialPublicado`, solo si su `huellaDelMaterial` no es la que ya está
 * publicada: un dominio que no cambió no se escribe (MOVI-5.10). Los dominios salen de `leerDominios` y el contenido, de
 * `leerAprobado`; un dominio sin fichero aprobado, o cuyo aprobado no se puede leer, no se publica. Se llama al arrancar y cada vez que
 * el PC cambia el aprobado, desde la web del PC o desde el móvil.
 */
export async function publicarElMaterial(contexto: Pick<ContextoDelServicio, 'dependencias' | 'nube'>): Promise<void> {
  return sinImplementar(contexto);
}
