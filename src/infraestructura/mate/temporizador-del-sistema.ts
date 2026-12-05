import type { Temporizador } from '../../aplicacion/comun/puertos.ts';

/**
 * El temporizador de producción, con `setTimeout`. `programar(ms, accion)` ejecuta `accion` una vez pasados `ms`
 * y devuelve la función que la cancela (llamarla dos veces, o después de que `accion` haya corrido, no hace nada).
 * El temporizador no mantiene vivo el proceso (`unref`): el servidor lo mantiene vivo el suyo.
 */
export function crearTemporizadorDelSistema(): Temporizador {
  return {
    programar(milisegundos, accion) {
      const temporizador = setTimeout(accion, milisegundos);
      temporizador.unref();
      return () => {
        clearTimeout(temporizador);
      };
    },
  };
}
