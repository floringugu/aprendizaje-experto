import type { AutoexplicacionesDelDominio } from '../ayud/estado-autoexplicaciones.ts';
import { ausente, conFechaEnTexto, elementos, fecha, texto } from './persistencia-lectura.ts';
import type { Registro } from './persistencia-lectura.ts';

// Las autoexplicaciones en `progreso.json` (AYUD-6.3): la propiedad `autoexplicaciones` de cada dominio, una lista de
// `{ fecha, objetivo, texto }` en el orden en que se escribieron. Es opcional: quien nunca ha escrito una no la tiene.

/**
 * Recarga las autoexplicaciones del dominio con `registrar`. Un fichero guardado antes de ellas no las tiene y carga
 * sin ninguna.
 */
export function cargarAutoexplicaciones(
  autoexplicaciones: AutoexplicacionesDelDominio,
  dominio: Registro,
  prefijo: string,
): void {
  if (ausente(dominio, 'autoexplicaciones')) {
    return;
  }
  for (const { campos, prefijo: lugar } of elementos(dominio, 'autoexplicaciones', prefijo)) {
    autoexplicaciones.registrar({
      fecha: fecha(campos, 'fecha', lugar),
      objetivo: texto(campos, 'objetivo', lugar),
      texto: texto(campos, 'texto', lugar),
    });
  }
}

/**
 * Las autoexplicaciones como van en el fichero, con la fecha en texto. Sin ninguna no se escribe `autoexplicaciones`: el
 * fichero de quien nunca ha escrito una es el mismo que antes de ellas.
 */
export function autoexplicacionesAJson(autoexplicaciones: AutoexplicacionesDelDominio): {
  readonly autoexplicaciones?: unknown;
} {
  return autoexplicaciones.todas.length === 0
    ? {}
    : { autoexplicaciones: autoexplicaciones.todas.map(conFechaEnTexto) };
}
