import type { Entorno } from '../comun/estado.ts';
import { parametroListaNumerica } from '../comun/parametros.ts';
import type { Ficheros } from '../comun/puertos.ts';
import { escribirPreferencias, leerObjetoDePreferencias } from './preferencias.ts';

// La tarjeta que explica los rangos (PANT-12): se enseña la primera vez, justo detrás del aviso de títulos, y siempre con el «?» de
// «Progreso». Sigue a `aviso.ts`: se da por vista al enseñarse y se guarda en `preferencias.json`.

/**
 * El texto de la tarjeta (PANT-12.5), con las semanas de retención que dice la configuración: Oro, «en la prueba de N semana(s)» con
 * la menor, y Diamante con la mayor (`1 semana`, `4 semanas`: singular solo con 1). El texto, palabra por palabra, es el de
 * `textoDeLaTarjeta` de `tests/aceptacion/soporte/rangos-pant.ts`. Nunca nombra una aplicación, una marca ni un producto.
 */
export function textoDeLaTarjeta(semanasDeRetencion: readonly number[]): string {
  // La menor y la mayor de la lista, no la primera y la última: la configuración puede venir sin ordenar.
  const primera = Math.min(...semanasDeRetencion);
  const ultima = Math.max(...semanasDeRetencion);
  return (
    'Cada objetivo tiene un rango que dice cómo lo dominas hoy. Bronce: lo estás practicando, con tres niveles según tu ' +
    `acierto. Plata: lo dominas. Oro: lo sigues dominando en la prueba de ${semanas(primera)}. Diamante: lo sigues ` +
    `dominando en la prueba de ${semanas(ultima)}. Si dejas de dominarlo, vuelve a Bronce. Cada dominio tiene su fase: ` +
    'Novato, Intermedio, Avanzado y Experto. Los rangos son solo tuyos: no se comparan con nadie.'
  );
}

/** «1 semana», «4 semanas»: singular solo con 1. */
function semanas(cantidad: number): string {
  return `${String(cantidad)} semana${cantidad === 1 ? '' : 's'}`;
}

/**
 * El texto de la tarjeta con la configuración de ahora (`retencion_diferida_semanas`, con `parametroListaNumerica`), sin tocar
 * nada. Es lo que enseña el «?» de «Progreso», la haya visto ya la persona o no (PANT-12.6).
 */
export function tarjetaDeRangos(entorno: Entorno): string {
  return textoDeLaTarjeta(parametroListaNumerica(entorno.dependencias.leerParametros(), 'retencion_diferida_semanas'));
}

/**
 * La tarjeta que toca enseñar ahora en Hoy: `tarjetaDeRangos` la primera vez, y `undefined` después (PANT-12.1 a PANT-12.4). Se da por
 * vista al devolverla: guarda `tarjetaVista: true` en `preferencias.json` con `escribirPreferencias`, que conserva el resto de
 * claves (`avisoVisto`, `tema`…), así que el reinicio del servidor no la vuelve a enseñar. Solo `true` cuenta como vista, como en
 * `tomarElAviso`.
 */
export function tomarLaTarjeta(entorno: Entorno, ficheros: Ficheros): string | undefined {
  // Solo `true` cuenta como vista, como en `tomarElAviso`: un fichero corrupto o un valor de otro tipo la vuelve a enseñar.
  if (leerObjetoDePreferencias(ficheros)?.['tarjetaVista'] === true) {
    return undefined;
  }
  // Se calcula antes de escribir: si la configuración falla, la tarjeta no se da por vista sin haberse enseñado.
  const tarjeta = tarjetaDeRangos(entorno);
  escribirPreferencias(ficheros, { tarjetaVista: true });
  return tarjeta;
}
