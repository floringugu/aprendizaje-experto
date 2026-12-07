// El rango de cada objetivo hoy frente al que tenía el día del bucle anterior, para el paso 1 (BUCL-4). No guarda
// nada: los dos rangos salen de lo registrado, con `rangoDelObjetivo` de MAST (el mismo cálculo, con un tope de
// fecha), y el texto de cada cambio, de `cambioDeRango`.

import { cambioDeRango } from '../../dominio/bucl/cambio-de-rango.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { rangoDelObjetivo } from '../mast/rangos.ts';

/**
 * Lo que dice el paso 1 de cada objetivo del contenido cuyo rango cambió entre `entonces` y ahora, por id de
 * objetivo (BUCL-4.1 a 4.6). Un objetivo sin cambio no sale. El rango de entonces es `rangoDelObjetivo(entorno,
 * situacion, { objetivo: id, hasta: entonces })` y el de ahora, `rangoDelObjetivo(entorno, situacion, { objetivo: id })`; el texto, `cambioDeRango`
 * con el id del objetivo. Lee, no escribe. Los objetivos van en el orden del contenido.
 */
export function cambiosDeRango(
  entorno: Entorno,
  situacion: Situacion,
  entonces: Date,
): Readonly<Record<string, string>> {
  const cambios: Record<string, string> = {};
  for (const { id } of situacion.contenido.objetivos) {
    // Los dos rangos salen del mismo cálculo de MAST; solo cambia el tope de fecha del de entonces (@BUCL-4.3).
    const antes = rangoDelObjetivo(entorno, situacion, { objetivo: id, hasta: entonces });
    const ahora = rangoDelObjetivo(entorno, situacion, { objetivo: id });
    const texto = cambioDeRango(id, antes, ahora);
    if (texto !== undefined) {
      cambios[id] = texto;
    }
  }
  return cambios;
}
