import type { Resultado } from '../../../aplicacion/comun/resultado.ts';
import type { MaterialAnadido } from '../../../aplicacion/mate/material.ts';
import type { ResultadoDeAnadir } from './vista.ts';

const MOTIVO_TIPO_DE_FICHERO = 'Solo se admiten PDF, PPTX y DOCX.';

/**
 * Lo añadido en cada dominio desde la última vez que se abrió su página, como mucho un resultado por origen (el último de
 * cada uno): un rechazo de la URL sigue ahí si luego se sube un fichero. Leerlo lo gasta (`gastarLosAnadidos`).
 */
const ultimosAnadidos = new Map<string, readonly ResultadoDeAnadir[]>();

/** Apunta `anadido` como el último de su origen y deja el del otro origen como estaba. */
export function apuntarLoAnadido(dominio: string, anadido: ResultadoDeAnadir): void {
  const delOtroOrigen = (ultimosAnadidos.get(dominio) ?? []).filter(({ origen }) => origen !== anadido.origen);
  ultimosAnadidos.set(dominio, [...delOtroOrigen, anadido]);
}

/** Lo apuntado del dominio, y lo borra: un rechazo se enseña una vez y no reaparece al recargar. */
export function gastarLosAnadidos(dominio: string): readonly ResultadoDeAnadir[] {
  const anadidos = ultimosAnadidos.get(dominio) ?? [];
  ultimosAnadidos.delete(dominio);
  return anadidos;
}

/**
 * El resultado de la aplicación como lo pinta la página. `nombre` es el del fichero o la URL: con la URL, un rechazo
 * la conserva para devolverla al campo.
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
  return { origen, ok: false, motivo, ...(origen === 'url' ? { url: nombre } : {}) };
}

/**
 * El fragmento al que redirige añadir material: el aviso del éxito o el error del campo, que llevan `tabindex="-1"` para
 * que el navegador les dé el foco y la página no cargue arriba con el resultado bajo el pliegue.
 */
export function fragmentoDe(anadido: ResultadoDeAnadir): string {
  if (anadido.ok) {
    return '#anadido';
  }
  return anadido.origen === 'fichero' ? '#error-fichero' : '#error-direccion';
}
