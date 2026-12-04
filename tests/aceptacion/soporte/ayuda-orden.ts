import assert from 'node:assert/strict';
import type { ElementoSesion, InstruccionPresentada, Sesion } from '../../../src/aplicacion/comun/sesiones.ts';
import { mundo } from './mundo.ts';
import { itemsDe } from './sesion.ts';

// Comprobaciones sobre el orden de lo que presenta una sesión (AYUD-1, AYUD-4 a 8).

type Elemento<T extends ElementoSesion['tipo']> = Extract<ElementoSesion, { tipo: T }>;

/** El elemento de la sesión en esa posición, que tiene que ser del tipo indicado. */
export function elementoDe<T extends ElementoSesion['tipo']>(sesion: Sesion, posicion: number, tipo: T): Elemento<T> {
  const elemento = sesion.elementos[posicion];
  assert.equal(elemento?.tipo, tipo, `El elemento ${String(posicion + 1)} de la sesión no es de tipo «${tipo}»`);
  return elemento as Elemento<T>;
}

export function instruccionesDe(sesion: Sesion): readonly InstruccionPresentada[] {
  return sesion.elementos.flatMap((elemento) => (elemento.tipo === 'instruccion' ? [elemento.instruccion] : []));
}

/** La posición del primer elemento que cumple la condición, o -1. */
export function posicionDe(sesion: Sesion, condicion: (elemento: ElementoSesion) => boolean): number {
  return sesion.elementos.findIndex(condicion);
}

export function esInstruccion(elemento: ElementoSesion): boolean {
  return elemento.tipo === 'instruccion';
}

/** Un ítem de exploración (`exploracion`) o de prepregunta (`prepregunta`). */
export function esPrevio(papel: 'exploracion' | 'prepregunta'): (elemento: ElementoSesion) => boolean {
  return (elemento) => elemento.tipo === 'item' && elemento.previo === papel;
}

/** Los ids de las prepreguntas de la sesión, en el orden en que se presentan. */
export function prepreguntasDe(sesion: Sesion): readonly string[] {
  return sesion.elementos.flatMap((elemento) =>
    elemento.tipo === 'item' && elemento.previo === 'prepregunta' ? [elemento.item.id] : [],
  );
}

/** Una sesión con elementos: sin esto, un «no presenta» pasaría con una sesión vacía. */
export function sesionConElementos(sesion: Sesion | undefined): Sesion {
  assert.ok(sesion !== undefined && sesion.elementos.length > 0, 'No hay una sesión con elementos');
  return sesion;
}

/** Los elementos que son ejemplos o problemas de práctica: no los previos ni la instrucción. */
function deLaAlternancia(sesion: Sesion): readonly ElementoSesion[] {
  return sesion.elementos.filter(
    (elemento) => elemento.tipo === 'ejemplo' || (elemento.tipo === 'item' && elemento.previo === undefined),
  );
}

/** Hay ejemplos y problemas, y nunca dos ejemplos ni dos problemas seguidos (AYUD-1.1). */
export function comprobarAlternancia(sesion: Sesion): void {
  const tipos = deLaAlternancia(sesion).map((elemento) => elemento.tipo);
  assert.ok(tipos.includes('ejemplo') && tipos.includes('item'), 'La sesión no tiene ejemplos y problemas');
  tipos.forEach((tipo, posicion) => {
    assert.notEqual(tipo, tipos[posicion - 1], `Dos elementos seguidos de tipo «${tipo}»`);
  });
}

/** Los problemas de la sesión son de tipo «problema» y del objetivo indicado. */
export function comprobarSoloProblemasDe(sesion: Sesion, objetivo: string): void {
  const items = itemsDe(sesion);
  assert.ok(items.length > 0, 'La sesión no tiene ningún problema');
  items.forEach((visto) => {
    const contenido = mundo().contenido().item(visto.id);
    assert.deepEqual([contenido.tipo, contenido.objetivo], ['problema', objetivo]);
  });
}

// --- La mesa «la sesión presenta, en este orden:» (AYUD-6.7, AYUD-8.7) ----------------------------

const EXPLORACION = /^un problema de exploración de (O\d+)$/;
const PREPREGUNTAS = /^las prepreguntas (.+)$/;
const INSTRUCCION = /^la instrucción de (O\d+)$/;
const AUTOEXPLICACION = /^la petición de autoexplicación de la instrucción$/;
const EJEMPLO_ALTERNADO = /^el ejemplo resuelto ([A-Z]\d+), alternado con problemas de (O\d+)$/;

/** Comprueba una pieza a partir de `desde` y dice cuántos elementos ocupa. */
type Pieza = (sesion: Sesion, desde: number, grupos: readonly string[]) => number;

const comprobarExploracion: Pieza = (sesion, desde, [objetivo]) => {
  const item = elementoDe(sesion, desde, 'item');
  assert.equal(item.previo, 'exploracion', `El elemento ${String(desde + 1)} no es el problema de exploración`);
  assert.equal(mundo().contenido().item(item.item.id).objetivo, objetivo);
  return 1;
};

const comprobarPrepreguntas: Pieza = (sesion, desde, [lista = '']) => {
  const ids = lista.split(/, | y /);
  ids.forEach((id, orden) => {
    const item = elementoDe(sesion, desde + orden, 'item');
    assert.deepEqual([item.previo, item.item.id], ['prepregunta', id]);
  });
  return ids.length;
};

const comprobarInstruccion: Pieza = (sesion, desde, [objetivo]) => {
  assert.equal(elementoDe(sesion, desde, 'instruccion').instruccion.objetivo, objetivo);
  return 1;
};

const comprobarPeticion: Pieza = (sesion, desde) => {
  elementoDe(sesion, desde, 'autoexplicacion');
  return 1;
};

const comprobarEjemplo: Pieza = (sesion, desde, [ejemplo, objetivo = '']) => {
  const resto = { ...sesion, elementos: sesion.elementos.slice(desde) };
  assert.equal(elementoDe(resto, 0, 'ejemplo').ejemplo.id, ejemplo);
  comprobarAlternancia(resto);
  comprobarSoloProblemasDe(resto, objetivo);
  return resto.elementos.length;
};

const PIEZAS: readonly (readonly [RegExp, Pieza])[] = [
  [EXPLORACION, comprobarExploracion],
  [PREPREGUNTAS, comprobarPrepreguntas],
  [INSTRUCCION, comprobarInstruccion],
  [AUTOEXPLICACION, comprobarPeticion],
  [EJEMPLO_ALTERNADO, comprobarEjemplo],
];

/** Cuántos elementos ocupa la pieza a partir de `desde`; falla si la sesión no la presenta ahí. */
function comprobarPieza(sesion: Sesion, desde: number, pieza: string): number {
  for (const [forma, comprobar] of PIEZAS) {
    const coincide = forma.exec(pieza);
    if (coincide !== null) {
      return comprobar(sesion, desde, coincide.slice(1));
    }
  }
  throw new Error(`No sé comprobar la pieza «${pieza}»`);
}

/** La sesión presenta las piezas, una detrás de otra y sin nada más. */
export function comprobarOrden(sesion: Sesion, piezas: readonly string[]): void {
  let siguiente = 0;
  for (const pieza of piezas) {
    siguiente += comprobarPieza(sesion, siguiente, pieza);
  }
  assert.equal(siguiente, sesion.elementos.length, 'La sesión presenta más elementos que los de la mesa');
}
