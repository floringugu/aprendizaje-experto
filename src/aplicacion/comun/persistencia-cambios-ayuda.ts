import type { PasosRetirados } from '../ayud/estado-ayuda.ts';
import { ausente, cifra, conFechaEnTexto, elementos, fecha, texto } from './persistencia-lectura.ts';
import type { Registro } from './persistencia-lectura.ts';

// Los cambios de ayuda del bucle semanal en `progreso.json` (INST, cambios_ayuda.csv): la propiedad `cambiosAyuda` de
// cada dominio, una lista de `{ fecha, objetivo, pasosRetiradosAntes, pasosRetiradosDespues, aciertoSemana }` en el
// orden en que se hicieron. Es opcional: quien nunca ha pasado por un ajuste no la tiene.

/** Recarga los cambios de ayuda del dominio con `registrarCambios`. Un fichero anterior a ellos carga sin ninguno. */
export function cargarCambiosDeAyuda(ayuda: PasosRetirados, dominio: Registro, prefijo: string): void {
  if (ausente(dominio, 'cambiosAyuda')) {
    return;
  }
  const cambios = elementos(dominio, 'cambiosAyuda', prefijo).map(({ campos, prefijo: lugar }) => ({
    fecha: fecha(campos, 'fecha', lugar),
    objetivo: texto(campos, 'objetivo', lugar),
    pasosRetiradosAntes: cifra(campos, 'pasosRetiradosAntes', lugar),
    pasosRetiradosDespues: cifra(campos, 'pasosRetiradosDespues', lugar),
    aciertoSemana: cifra(campos, 'aciertoSemana', lugar),
  }));
  // Se registran todos juntos, tras leerlos: si uno falla el formato, no queda ninguno a medias.
  ayuda.registrarCambios(cambios);
}

/**
 * Los cambios de ayuda como van en el fichero, con la fecha en texto. Sin ninguno no se escribe `cambiosAyuda`: el
 * fichero de quien nunca ha tenido un ajuste es el mismo que antes de ellos.
 */
export function cambiosDeAyudaAJson(ayuda: PasosRetirados): { readonly cambiosAyuda?: unknown } {
  return ayuda.cambiosDeAyuda.length === 0 ? {} : { cambiosAyuda: ayuda.cambiosDeAyuda.map(conFechaEnTexto) };
}
