// El rango de cada objetivo hoy frente al que tenía el día del bucle anterior, para el paso 1 (BUCL-4). No guarda
// nada: los dos rangos salen de lo registrado, con `rangoDelObjetivo` de MAST (el mismo cálculo, con un tope de
// fecha), y el texto de cada cambio, de `cambioDeRango`.

import type { Entorno, Situacion } from '../comun/estado.ts';

/**
 * Lo que dice el paso 1 de cada objetivo del contenido cuyo rango cambió entre `entonces` y ahora, por id de
 * objetivo (BUCL-4.1 a 4.6). Un objetivo sin cambio no sale. El rango de entonces es `rangoDelObjetivo(entorno,
 * situacion, id, entonces)` y el de ahora, `rangoDelObjetivo(entorno, situacion, id)`; el texto, `cambioDeRango`
 * con el id del objetivo. Lee, no escribe. Los objetivos van en el orden del contenido.
 */
export function cambiosDeRango(
  entorno: Entorno,
  situacion: Situacion,
  entonces: Date,
): Readonly<Record<string, string>> {
  throw new Error(`sin implementar: ${String(entorno)} ${String(situacion)} ${entonces.toISOString()}`);
}
