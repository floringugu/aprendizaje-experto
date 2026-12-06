import type { Aplicacion } from '../../../aplicacion/comun/aplicacion.ts';

// El motivo del último guardado del editor que la aplicación rechazó, por aplicación: un `POST` solo puede redirigir, y el
// editor al que vuelve lo pinta. Débil por aplicación, como `ajustes/rechazo-del-codigo.ts`; se gasta al leerlo (el editor no se sondea).
const rechazos = new WeakMap<Aplicacion, string>();

/** Apunta el motivo (sin escapar) del rechazo de esa aplicación. */
export function apuntarElRechazoDeTemas(aplicacion: Aplicacion, motivo: string): void {
  rechazos.set(aplicacion, motivo);
}

/** El motivo apuntado de esa aplicación, o `undefined`; lo quita: se enseña una sola vez. */
export function tomarElRechazoDeTemas(aplicacion: Aplicacion): string | undefined {
  const motivo = rechazos.get(aplicacion);
  rechazos.delete(aplicacion);
  return motivo;
}
