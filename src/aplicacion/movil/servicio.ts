import type { Dependencias } from '../comun/dependencias.ts';
import type { Nube } from './nube.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/**
 * El servicio del PC (MOVI-2): abre él la conexión con la nube con `firebase-admin`, sin escuchar en ningún puerto, y
 * hace cada petición con la IA del PC y los casos de MATE. Publica en la nube el material aprobado al arrancar y cuando cambia.
 */
export interface ServicioDelPc {
  /**
   * Publica el material (`publicarElMaterial`), hace las peticiones que esperaban y oye la cola (`Nube.oir`). Las peticiones las
   * ordena él con `compararPeticiones`: `Nube.listar` y `Nube.oir` no prometen ningún orden. El primer aviso de la cola rehace
   * también las `en_curso`, las que dejó a medias un servicio que se apagó (MOVI-2.5); los siguientes, solo las `pendiente`.
   */
  arrancar(): Promise<void>;
  /** Deja de oír la cola y los trozos: lo que llegue después espera en la cola. */
  apagar(): Promise<void>;
  /** Espera a que no quede ninguna petición en curso ni por hacer de las que ya oyó. */
  esperarAReposo(): Promise<void>;
  /** Lo que el PC cambia por su cuenta (aprobar en la web del PC) lo publica en la nube si el servicio está en marcha. */
  alCambiarElMaterial(): Promise<void>;
}

/**
 * El servicio sobre las mismas dependencias que el PC (`ficheros`, `leerIa`, `leerIaDeExamenes`…) y la nube del servicio, que
 * recibe por argumento: `Dependencias` no lleva nube, solo `DependenciasDelMovil`.
 *
 * **La cola, en serie.** Cada aviso de la nube se encadena a una sola cadena de trabajo, así que el servicio hace una petición cada
 * vez y `esperarAReposo` espera a esa cadena. En cada pase ordena las peticiones con `compararPeticiones` y, por cada una `pendiente`
 * (o `en_curso`, en el primer pase):
 * 1. Si su tipo no es corregir, redactar ni revisar: la reclama y escribe `error` con `motivo` `tipo_desconocido` y un `texto`, sin
 *    llamar a ningún hacedor ni a la IA (MOVI-2.6).
 * 2. Si es de redactar y no está lista (`estaListaParaRedactar`), la deja sin reclamar y vigila sus trozos con `Nube.oir` hasta que lo esté.
 * 3. La reclama con `Nube.reclamar(ruta, {de: pendiente, a: en_curso})`; si da `false`, otro la reclamó y la salta. Una `en_curso` del
 *    primer pase ya está reclamada.
 * 4. Llama a su hacedor (`hacerCorregir`, `hacerRedactar` o `hacerRevisar`) y escribe en un lote su documento con el `estado` y el
 *    `resultado` del desenlace. Una excepción del hacedor deja la petición en `error` con `motivo` `ia_no_pudo`, no tumba el servicio.
 * Una petición `hecha` o con `error` no se toca nunca.
 *
 * El contexto de los hacedores lleva una sola `crearRevisionDelMaterial`, que guarda en memoria el hueco de deshacer.
 */
export function crearServicioDelPc(dependencias: Dependencias, nube: Nube): ServicioDelPc {
  return sinImplementar(dependencias, nube);
}
