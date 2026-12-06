import type { Ficheros } from '../comun/puertos.ts';
import { escribirPreferencias, leerObjetoDePreferencias } from './preferencias.ts';

// El aviso de que la aplicación no da títulos (PANT-9): una sola constante para la pantalla de entrada y para
// «Qué es esta aplicación» de Ajustes. El texto es el de la decisión 1 de `docs/tickets/specs-aviso-titulos.md`.

/** El aviso, palabra por palabra como lo decidió el dueño el 06-12-2026. */
export const TEXTO_DEL_AVISO =
  'Esta aplicación te ayuda a estudiar con técnicas que respalda la investigación. No da títulos ni acredita conocimientos reglados: para eso tienes que examinarte en tu universidad o ante quien corresponda.';

/** El apartado de Ajustes donde el aviso queda siempre (PANT-9.5). */
export const APARTADO_DEL_AVISO = 'Qué es esta aplicación';

/**
 * El aviso que toca enseñar ahora: `TEXTO_DEL_AVISO` la primera vez que se pide en una instalación nueva, y `undefined`
 * después (PANT-9.1, PANT-9.3, PANT-9.4). Se da por visto al devolverlo: guarda `avisoVisto: true` en `preferencias.json`
 * con `escribirPreferencias`, que conserva el resto de claves (`tema`, `vibracion`, los temas), así que el reinicio del
 * servidor no lo vuelve a enseñar. Una instalación nueva es la que no tiene `avisoVisto: true` (sin fichero, o con
 * un fichero sin esa clave o con otro valor). No lo lee `leerPreferencias`: no es una preferencia que se vea en Ajustes.
 */
export function tomarElAviso(ficheros: Ficheros): string | undefined {
  // Solo `true` cuenta como visto (PANT-9.4): un fichero corrupto o un valor de otro tipo vuelve a enseñarlo.
  if (leerObjetoDePreferencias(ficheros)?.['avisoVisto'] === true) {
    return undefined;
  }
  escribirPreferencias(ficheros, { avisoVisto: true });
  return TEXTO_DEL_AVISO;
}
