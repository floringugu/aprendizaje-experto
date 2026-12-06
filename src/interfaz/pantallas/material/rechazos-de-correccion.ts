import type { ValoresDelFormulario } from './formulario-de-correccion.ts';
import type { RechazoDeLaCorreccion } from './vista-corregir.ts';

// Lo que Corregir recuerda de una corrección rechazada hasta que la persona vuelve a ver el formulario (patrón de
// `anadidos.ts`): lo que escribió y por qué se rechazó.

/** Una corrección rechazada: lo que escribió la persona y el rechazo. */
export interface CorreccionRechazada {
  readonly valores: ValoresDelFormulario;
  readonly rechazo: RechazoDeLaCorreccion;
}

/** La última corrección rechazada de cada pieza, por dominio y pieza. */
const rechazadas = new Map<string, CorreccionRechazada>();

/** Una clave por pieza: el id de dos dominios distintos no se mezcla. */
const claveDe = (dominio: string, pieza: string): string => JSON.stringify([dominio, pieza]);

/** Apunta `correccion` como la rechazada de la pieza, en lugar de la anterior. */
export function apuntarRechazo(dominio: string, pieza: string, correccion: CorreccionRechazada): void {
  rechazadas.set(claveDe(dominio, pieza), correccion);
}

/** La corrección rechazada de la pieza, y la borra: el rechazo se enseña una vez y no reaparece al recargar. */
export function gastarElRechazo(dominio: string, pieza: string): CorreccionRechazada | undefined {
  const clave = claveDe(dominio, pieza);
  const correccion = rechazadas.get(clave);
  rechazadas.delete(clave);
  return correccion;
}
