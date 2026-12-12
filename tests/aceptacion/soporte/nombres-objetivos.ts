import assert from 'node:assert/strict';
import type { ObjetivoContenido } from '../../../src/aplicacion/comun/contenido.ts';
import { presente } from './comprobar.ts';
import type { Mundo } from './mundo.ts';
import type { ObjetivoConNombre } from './nombres-iconos.ts';

// Lo que comparten los escenarios que nombran un objetivo (PANT-11 y PANT-14, BUCL-4, CALI-6.4, 8.3 y 11.10): dejar el nombre y el
// icono en el contenido aprobado de prueba, que es donde los lee la aplicación (MATE-10), y quitarlos.

/** El objetivo del contenido aprobado de prueba (en memoria, no el de disco), con lo que MATE-10 le añade. */
export function objetivoDelContenidoDePrueba(actual: Mundo, id: string): ObjetivoConNombre {
  return presente(
    actual.contenido().objetivos.find((objetivo) => objetivo.id === id),
    `el objetivo ${id} en contenido/${actual.dominio}.json`,
  );
}

/** Deja `cambios` en el objetivo aprobado y apunta qué id lleva cada nombre. */
function cambiarAprobado(actual: Mundo, id: string, cambios: { nombre?: string; icono?: string }): void {
  objetivoDelContenidoDePrueba(actual, id); // falla si el objetivo no existe
  const cambiosAlObjetivo: Partial<ObjetivoConNombre> = cambios;
  actual.contenido().cambiarObjetivo(id, cambiosAlObjetivo);
  if (cambios.nombre !== undefined) {
    actual.nombresEIconos.idsPorNombre.set(cambios.nombre, id);
  }
}

/** Cada objetivo de `ids` se llama como su nombre y lleva su icono, en el mismo orden (los «Dado» de BUCL, CALI y PANT). */
export function nombrarObjetivos(
  actual: Mundo,
  peticion: { ids: readonly string[]; nombres: readonly string[]; iconos: readonly string[] },
): void {
  const { ids, nombres, iconos } = peticion;
  assert.equal(nombres.length, ids.length, 'El escenario da más ids que nombres, o al revés');
  assert.equal(iconos.length, ids.length, 'El escenario da más ids que iconos, o al revés');
  ids.forEach((id, posicion) => {
    cambiarAprobado(actual, id, {
      nombre: presente(nombres[posicion], `el nombre de ${id}`),
      icono: presente(iconos[posicion], `el icono de ${id}`),
    });
  });
}

/** El objetivo se llama como dice el nombre; su icono, si lo tenía, no cambia (CALI-6.4, 8.3 y 11.10). */
export function nombrarObjetivo(actual: Mundo, peticion: { id: string; nombre: string }): void {
  cambiarAprobado(actual, peticion.id, { nombre: peticion.nombre });
}

/** El objetivo no tiene ni nombre ni icono en el contenido aprobado (PANT-14.2 y 14.3). */
export function quitarNombreEIcono(actual: Mundo, id: string): void {
  const sin = Object.fromEntries(
    Object.entries(objetivoDelContenidoDePrueba(actual, id)).filter(
      ([clave]) => clave !== 'nombre' && clave !== 'icono',
    ),
  ) as ObjetivoContenido;
  const contenido = actual.contenido();
  contenido.objetivos = contenido.objetivos.map((objetivo) => (objetivo.id === id ? sin : objetivo));
}
