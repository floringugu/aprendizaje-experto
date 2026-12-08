import { vi } from 'vitest';
import type { Dependencias } from '../../../../src/aplicacion/comun/dependencias.ts';
import {
  pedirMasReservados,
  redactarBorrador,
  type BorradorRedactado,
} from '../../../../src/aplicacion/mate/material.ts';
import type { PeticionDeRedaccion, RedactorIa } from '../../../../src/aplicacion/comun/puertos.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import {
  conPdfEnElMaterial,
  DOCUMENTO,
  DOMINIO,
  ficherosQueApuntan,
  PARAMETROS_DE_NOMBRE,
} from './redaccion-fabricas.ts';
import { categoria, escribirMesa, item, mesaDe, objetivo, tarea } from '../comun/revision-fabricas.ts';

// El entorno de los casos `redactarBorrador` y `pedirMasReservados` (redaccion-casos*.test.ts): la IA de prueba, el material
// guardado y los casos que comparten cuerpo.

// Los casos `redactarBorrador` y `pedirMasReservados`, que comparten cuerpo: el orden de sus rechazos, lo que
// recibe la IA y lo que se escribe con lo que entrega.

export type Externos = Pick<Dependencias, 'ficheros' | 'leerIa' | 'leerParametros'>;
export type Lanzar = (
  externos: Externos,
  peticion: { dominio: string; documento: string },
) => Promise<Resultado<BorradorRedactado>>;

// El texto de la página web de los escenarios MATE-2.15 a 2.17.
/** Tras el borrador se apunta en el índice lo redactado (MATE-2.25). */
export const RUTA_DEL_INDICE = `material/${DOMINIO}/indice.json`;
/** El texto de la única página del PDF de prueba, como lo recibe la IA: con «--- Página N ---» delante. */
export const TEXTO_DEL_PDF = `--- Página 1 ---\ntexto de ${DOCUMENTO}`;
export const FRASE_DE_LA_PAGINA = 'El paso P1 va antes que el paso P2.';
export const PETICION = { dominio: DOMINIO, documento: DOCUMENTO };
// Aprobado: el objetivo O1 y su ítem I1. Pendiente: el ítem I2, también de O1.
export const MESA = mesaDe(
  { items: [item('I2')] },
  { objetivos: [objetivo('O1')], items: [item('I1')], categorias: [categoria('C1')], tareas: [tarea('T1')] },
);
// Lo que recibe la IA de ese aprobado (`aprobadoParaLaIa`), a mano: sin el ítem I1, y la categoría sin grupo.
export const APROBADO_PARA_LA_IA = {
  objetivos: [{ id: 'O1', instruccion: 'Instrucción de O1' }],
  categorias: [{ id: 'C1', descripcion: 'Descripción de C1' }],
  tareas: [{ id: 'T1', enunciado: 'Enunciado de T1' }],
};
export const CASOS: readonly { readonly nombre: string; readonly lanzar: Lanzar }[] = [
  { nombre: 'redactarBorrador', lanzar: redactarBorrador },
  {
    nombre: 'pedirMasReservados',
    lanzar: (externos, peticion) => pedirMasReservados(externos, { ...peticion, objetivo: 'O1' }),
  },
];

/** Una IA de prueba: apunta las peticiones, hace `alRedactar` (cambios mientras tarda) y entrega `entrega`. */
export function iaQueEntrega(entrega: unknown, alRedactar: () => void = () => undefined) {
  const peticiones: PeticionDeRedaccion[] = [];
  const ia: RedactorIa = {
    redactar: (peticion) => {
      // Estos casos solo redactan: una petición de nombres (sin `documento`) no es de ellos.
      if (!('documento' in peticion)) return Promise.reject(new Error('Solo se atienden peticiones de redacción'));
      peticiones.push(peticion);
      alRedactar();
      return Promise.resolve(entrega);
    },
  };
  return { ia, peticiones };
}

/** El material con `apuntes.pdf` y `MESA` guardados; `ficheros` apunta las lecturas y escrituras del caso de uso. */
export function entorno(entrega: unknown = {}, alRedactar?: (base: ReturnType<typeof ficherosEnMemoria>) => void) {
  const memoria = ficherosEnMemoria();
  escribirMesa(memoria.ficheros, MESA);
  conPdfEnElMaterial(memoria.ficheros);
  const { ia, peticiones } = iaQueEntrega(entrega, () => alRedactar?.(memoria));
  const leerIa = vi.fn((): RedactorIa | undefined => ia);
  const apuntados = ficherosQueApuntan(memoria.ficheros);
  const externos: Externos = {
    ficheros: apuntados.ficheros,
    leerIa,
    leerParametros: () => PARAMETROS_DE_NOMBRE,
  };
  // `base` guarda sin apuntar (con él se prepara el material y actúa la IA); `externos` es lo que recibe el caso.
  return { base: memoria, contenidos: memoria.contenidos, ...apuntados, peticiones, externos, leerIa };
}

export const jsonDe = (bytes: Uint8Array | undefined): unknown => JSON.parse(new TextDecoder().decode(bytes));
