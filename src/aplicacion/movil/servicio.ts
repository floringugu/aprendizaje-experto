import type { Dependencias } from '../comun/dependencias.ts';
import type { Nube } from './nube.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

/**
 * El servicio del PC (MOVI-2): abre él la conexión con la nube con `firebase-admin`, sin escuchar en ningún puerto, y
 * hace cada petición con la IA del PC y los casos de MATE. Publica en la nube el material aprobado al arrancar y cuando cambia.
 */
export interface ServicioDelPc {
  /**
   * Publica el material, hace las peticiones que esperaban y oye la cola. Las peticiones las ordena él por `creada`, de la más
   * antigua a la más nueva: `Nube.listar` y `Nube.oir` no prometen ningún orden.
   */
  arrancar(): Promise<void>;
  /** Deja de oír: lo que llegue después espera en la cola. */
  apagar(): Promise<void>;
  /** Espera a que no quede ninguna petición en curso. */
  esperarAReposo(): Promise<void>;
  /** Lo que el PC cambia por su cuenta (aprobar en la web del PC) lo publica en la nube si el servicio está en marcha. */
  alCambiarElMaterial(): Promise<void>;
}

/**
 * El servicio sobre las mismas dependencias que el PC (`ficheros`, `leerIa`, `leerIaDeExamenes`…) y la nube del servicio, que
 * recibe por argumento: `Dependencias` no lleva nube, solo `DependenciasDelMovil`.
 */
export function crearServicioDelPc(dependencias: Dependencias, nube: Nube): ServicioDelPc {
  return sinImplementar(dependencias, nube);
}
