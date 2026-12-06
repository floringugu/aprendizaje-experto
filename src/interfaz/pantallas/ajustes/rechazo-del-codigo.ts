import type { Aplicacion } from '../../../aplicacion/comun/aplicacion.ts';

// Débil por aplicación: si la aplicación se descarta, su motivo se va con ella. Solo guarda el motivo.
const rechazos = new WeakMap<Aplicacion, string>();

/**
 * El motivo con el que la aplicación rechazó el último código, por aplicación: se apunta al rechazar y se quita al
 * enviar otro código aceptado, al iniciar o al cancelar. No se gasta al leerlo, porque el cliente vuelve a pedir la
 * página mientras sondea y el motivo desaparecería a los segundos. Solo guarda el motivo, nunca el código (MATE-8.6).
 */
export function apuntarElRechazoDelCodigo(aplicacion: Aplicacion, motivo: string): void {
  rechazos.set(aplicacion, motivo);
}

/** Quita el motivo apuntado de esa aplicación, si lo hay. */
export function quitarElRechazoDelCodigo(aplicacion: Aplicacion): void {
  rechazos.delete(aplicacion);
}

/** El motivo apuntado de esa aplicación, o `undefined`. */
export function rechazoDelCodigoDe(aplicacion: Aplicacion): string | undefined {
  return rechazos.get(aplicacion);
}
