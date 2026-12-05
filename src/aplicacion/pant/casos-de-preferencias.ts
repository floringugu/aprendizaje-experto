import type { Entorno } from '../comun/estado.ts';
import { aceptar, rechazarElCampo, type Resultado } from '../comun/resultado.ts';
import { codificarJson } from '../mate/mesa-guardada.ts';
import {
  type CasosDePreferencias,
  esTema,
  leerPreferencias,
  type Preferencias,
  RUTA_DE_PREFERENCIAS,
} from './preferencias.ts';

/**
 * El primer campo de `cambios` con un valor no válido, ya rechazado, o `undefined` si todos valen. En
 * runtime llega lo que mande el cliente, aunque el tipo diga otra cosa; un campo ausente no es un cambio.
 */
function primerCambioNoValido(cambios: Partial<Preferencias>): Resultado<never> | undefined {
  if (cambios.tema !== undefined && !esTema(cambios.tema)) {
    return rechazarElCampo('tema', 'El tema tiene que ser automático, claro u oscuro.');
  }
  if (cambios.vibracion !== undefined && typeof cambios.vibracion !== 'boolean') {
    return rechazarElCampo('vibracion', 'La vibración tiene que ser activada o desactivada.');
  }
  return undefined;
}

/** Los casos de las preferencias de la persona (PANT-3). */
export const crearCasosDePreferencias: (entorno: Entorno) => CasosDePreferencias = (entorno) => {
  const { ficheros } = entorno.dependencias;

  return {
    consultarPreferencias: () => leerPreferencias(ficheros),
    cambiarPreferencias: (cambios) => {
      const rechazo = primerCambioNoValido(cambios);
      if (rechazo !== undefined) {
        return rechazo;
      }
      const actuales = leerPreferencias(ficheros);
      const resultantes: Preferencias = {
        tema: cambios.tema ?? actuales.tema,
        vibracion: cambios.vibracion ?? actuales.vibracion,
      };
      ficheros.escribir(RUTA_DE_PREFERENCIAS, codificarJson(resultantes));
      return aceptar(resultantes);
    },
  };
};
