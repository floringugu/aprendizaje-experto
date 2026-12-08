import { vi } from 'vitest';
import type { Dependencias } from '../../../../src/aplicacion/comun/dependencias.ts';
import type { PeticionDeNombres, RedactorIa } from '../../../../src/aplicacion/comun/puertos.ts';
import type { ObjetivoContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import type { Mesa, PropuestaDeNombreGuardada } from '../../../../src/aplicacion/mate/mesa.ts';
import { crearCasosDeNombresEIconos } from '../../../../src/aplicacion/mate/nombres-e-iconos.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, mesaDe, objetivo } from '../comun/revision-fabricas.ts';
import {
  DOMINIO,
  ficherosQueApuntan,
  PARAMETROS_DE_NOMBRE,
  RUTA_DEL_APROBADO,
  RUTA_DEL_BORRADOR,
} from './redaccion-fabricas.ts';

// Los ayudantes de los tests de `nombres-e-iconos`: la mesa, la IA falsa y los ficheros en memoria.
// una IA falsa. La lógica pura de la mesa se prueba en `propuestas-de-nombre*.test.ts`: aquí, el orden de los pasos,
// lo que se lee y se escribe, y las peticiones en curso.

export type Externos = Pick<Dependencias, 'ficheros' | 'leerIa' | 'leerParametros'>;

/** Un objetivo aprobado que ya tiene nombre e icono. */
export const nombrado = (id: string): ObjetivoContenido => ({
  ...objetivo(id),
  nombre: `Nombre de ${id}`,
  icono: 'b1',
});

export const propuesta = (id: string, resto: Partial<PropuestaDeNombreGuardada> = {}): PropuestaDeNombreGuardada => ({
  objetivo: id,
  nombre: `Propuesta de ${id}`,
  icono: 'i1',
  ...resto,
});

/** El aprobado con O1 y O2 sin nombre, y O3 con él; el borrador, vacío. */
export const MESA = mesaDe({}, { objetivos: [objetivo('O1'), objetivo('O2'), nombrado('O3')] });
export const PIDEN_O1_Y_O2 = [
  { objetivo: 'O1', instruccion: 'Instrucción de O1' },
  { objetivo: 'O2', instruccion: 'Instrucción de O2' },
];

/** Lo que dice la IA de un objetivo con un icono del catálogo de prueba. */
export const dice = (id: string, nombre = `IA ${id}`, icono = 'i1') => ({ id, nombre, icono });

/** Una IA que apunta las peticiones de nombres y contesta enseguida con `respuesta`. */
export function iaQueContesta(respuesta: unknown) {
  const peticiones: unknown[] = [];
  const ia: RedactorIa = {
    redactar: (peticion) => {
      peticiones.push(peticion);
      return Promise.resolve(respuesta);
    },
  };
  return { ia, peticiones };
}

/** Una IA que no contesta hasta que el test lo decide: `contestar` o `fallar`. */
export function iaQueEspera() {
  const peticiones: PeticionDeNombres[] = [];
  // Cada petición deja su promesa pendiente; `contestar` y `fallar` resuelven todas las que esperan.
  const esperando: { resolver: (respuesta: unknown) => void; rechazar: (error: Error) => void }[] = [];
  const ia: RedactorIa = {
    redactar: (peticion) => {
      peticiones.push(peticion as PeticionDeNombres);
      return new Promise((resolver, rechazar) => {
        esperando.push({ resolver, rechazar });
      });
    },
  };
  return {
    ia,
    peticiones,
    contestar: (respuesta: unknown) => {
      esperando.forEach(({ resolver }) => {
        resolver(respuesta);
      });
    },
    fallar: (error: Error) => {
      esperando.forEach(({ rechazar }) => {
        rechazar(error);
      });
    },
  };
}

/** Los casos con la mesa guardada, `ficheros` apuntando lecturas y escrituras y la IA dada (o ninguna). */
export function entorno(ia?: RedactorIa, mesa: Mesa = MESA) {
  const memoria = ficherosEnMemoria();
  escribirMesa(memoria.ficheros, mesa);
  const apuntados = ficherosQueApuntan(memoria.ficheros);
  const leerIa = vi.fn((): RedactorIa | undefined => ia);
  const externos: Externos = {
    ficheros: apuntados.ficheros,
    leerIa,
    leerParametros: () => PARAMETROS_DE_NOMBRE,
  };
  const casos = crearCasosDeNombresEIconos(externos);
  return { casos, base: memoria, ...apuntados, leerIa, contenidos: memoria.contenidos };
}

export const jsonDe = (bytes: Uint8Array | undefined): Record<string, unknown> =>
  JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;

/** El borrador guardado, leído de los ficheros. */
export const borradorDe = (contenidos: Map<string, Uint8Array>) => jsonDe(contenidos.get(RUTA_DEL_BORRADOR));
export const aprobadoDe = (contenidos: Map<string, Uint8Array>) => jsonDe(contenidos.get(RUTA_DEL_APROBADO));

export const PETICION = { dominio: DOMINIO };

/** Los ids de los objetivos de una petición de nombres. */
export const idsPedidos = ({ nombresDe }: PeticionDeNombres): string[] => nombresDe.map(({ objetivo: id }) => id);
