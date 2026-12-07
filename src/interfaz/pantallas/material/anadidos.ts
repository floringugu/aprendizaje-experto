import type { Resultado } from '../../../aplicacion/comun/resultado.ts';
import type { MaterialAnadido } from '../../../aplicacion/mate/material.ts';
import type { ResultadoDeAnadir } from './vista.ts';

const MOTIVO_TIPO_DE_FICHERO = 'Solo se admiten PDF, PPTX y DOCX.';

/**
 * Lo añadido en cada dominio desde la última vez que se abrió su página: los resultados de la última subida de ficheros
 * (uno por fichero, en orden) y, como mucho, uno de la URL (el último). Cada origen se sustituye por separado: un rechazo
 * de la URL sigue ahí si luego se suben ficheros, y los ficheros siguen ahí si luego se añade una URL. Leerlo lo gasta
 * (`gastarLosAnadidos`).
 */
const ultimosAnadidos = new Map<string, readonly ResultadoDeAnadir[]>();

/**
 * Apunta `anadidos`, los de un mismo origen, en lugar de los que hubiera de ese origen y deja los del otro origen como
 * estaban. Una lista vacía no cambia nada: sin ningún resultado no se sabe qué origen sustituir.
 */
export function apuntarLoAnadido(dominio: string, anadidos: readonly ResultadoDeAnadir[]): void {
  const origenes = new Set(anadidos.map(({ origen }) => origen));
  const delOtroOrigen = (ultimosAnadidos.get(dominio) ?? []).filter(({ origen }) => !origenes.has(origen));
  ultimosAnadidos.set(dominio, [...delOtroOrigen, ...anadidos]);
}

/** Lo apuntado del dominio, y lo borra: un rechazo se enseña una vez y no reaparece al recargar. */
export function gastarLosAnadidos(dominio: string): readonly ResultadoDeAnadir[] {
  const anadidos = ultimosAnadidos.get(dominio) ?? [];
  ultimosAnadidos.delete(dominio);
  return anadidos;
}

/**
 * Lo que dirá la página de elegir dominio de una subida que no ha añadido nada. No es de un dominio (el cuerpo no se leyó
 * o el dominio no vale), así que es un solo texto para todo el módulo: el último que se apuntó.
 */
let avisoDeSubida: string | undefined;

/** Apunta el aviso de una subida que no ha añadido nada, en lugar del que hubiera. */
export function apuntarElAvisoDeSubida(texto: string): void {
  avisoDeSubida = texto;
}

/** El aviso apuntado, o `undefined` si no hay, y lo borra: se enseña una vez. */
export function gastarElAvisoDeSubida(): string | undefined {
  const texto = avisoDeSubida;
  avisoDeSubida = undefined;
  return texto;
}

/**
 * El resultado de la aplicación como lo pinta la página. `nombre` es el del fichero o la URL: con la URL, un rechazo
 * la conserva para devolverla al campo; con un fichero, el rechazo lleva su nombre para decir cuál no entró (un `nombre`
 * vacío es que no se eligió ninguno, y no se guarda).
 */
export function resultadoDeAnadir(
  origen: 'fichero' | 'url',
  nombre: string,
  resultado: Resultado<MaterialAnadido>,
): ResultadoDeAnadir {
  if (resultado.ok) {
    return { origen, ok: true, nombre, paginasSinTexto: resultado.valor.paginasSinTexto };
  }
  // El motivo de `anadirMaterial` habla de PDF, PPTX, DOCX «y URL»: en el campo del fichero sobra la URL.
  const motivo =
    origen === 'fichero' && resultado.causa === 'tipo_no_admitido' ? MOTIVO_TIPO_DE_FICHERO : resultado.motivo;
  const delNombre = origen === 'url' ? { url: nombre } : nombre === '' ? {} : { nombre };
  return { origen, ok: false, motivo, ...delNombre };
}

/** El fragmento al que redirige una subida de ficheros: el resumen, que lleva `tabindex="-1"` para recibir el foco. */
const FRAGMENTO_DE_LOS_FICHEROS = '#anadido-ficheros';

/**
 * El fragmento al que redirige añadir material, para que el navegador dé el foco al resultado y la página no cargue
 * arriba con él bajo el pliegue: con ficheros, el resumen (haya o no rechazos); con una URL, el aviso del éxito o el
 * error del campo.
 */
export function fragmentoDe(anadidos: readonly ResultadoDeAnadir[]): string {
  if (anadidos.some(({ origen }) => origen === 'fichero')) {
    return FRAGMENTO_DE_LOS_FICHEROS;
  }
  return anadidos.some(({ ok }) => !ok) ? '#error-direccion' : '#anadido';
}
