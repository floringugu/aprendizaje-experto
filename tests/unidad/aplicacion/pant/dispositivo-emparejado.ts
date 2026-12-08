import type { Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import { crearCasosDeEmparejamiento } from '../../../../src/aplicacion/pant/casos-de-emparejamiento.ts';

/** Empareja un dispositivo en el entorno, con la clave del QR, y devuelve su identificador. */
export function emparejarUnDispositivo(entorno: Entorno): string {
  const casos = crearCasosDeEmparejamiento(entorno);
  const clave = casos.abrirEmparejamiento().texto.split('clave=')[1] ?? '';
  const emparejado = casos.emparejar({ clave });
  return emparejado.ok ? emparejado.valor.dispositivo : '';
}
