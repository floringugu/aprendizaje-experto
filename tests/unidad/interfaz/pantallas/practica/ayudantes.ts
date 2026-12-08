import { expect } from 'vitest';
import type { Fuente } from '../../../../../src/aplicacion/comun/contenido.ts';
import type { InstruccionPresentada } from '../../../../../src/aplicacion/comun/sesiones.ts';

// Lo que comparten los tests de las pantallas que enseñan una instrucción (ficha por frase y autoexplicación).

export const FUENTE: Fuente = {
  documento: 'Apuntes',
  lugar: 'página 12',
  fragmento: 'La fuerza es masa por aceleración.',
};
export const HOSTIL = `<b a="1" c='2'>&`;
export const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';
/** El id hostil de un objetivo: distinto de su nombre, para ver que cada uno va a su sitio. */
export const OBJETIVO_HOSTIL = `${HOSTIL}ID`;
export const OBJETIVO_HOSTIL_ESCAPADO = `${HOSTIL_ESCAPADO}ID`;

export function instruccion(extra: Partial<InstruccionPresentada> = {}): InstruccionPresentada {
  return {
    objetivo: 'obj-fuerza',
    nombre: 'La fuerza',
    icono: 'i1',
    texto: 'Primera idea. Segunda idea. Tercera idea.',
    descripcionDelDiagrama: 'Diagrama de la instrucción de La fuerza',
    ...extra,
  };
}

export function cuenta(html: string, trozo: string): number {
  return html.split(trozo).length - 1;
}

/** Una instrucción con el objetivo, el nombre, el texto, la descripción del diagrama y la fuente hostiles. */
export function instruccionHostil(): InstruccionPresentada {
  return instruccion({
    objetivo: OBJETIVO_HOSTIL,
    nombre: HOSTIL,
    texto: HOSTIL,
    descripcionDelDiagrama: `Diagrama de la instrucción de ${HOSTIL}`,
    diagrama: '<svg></svg>',
    fuente: { documento: HOSTIL, lugar: HOSTIL, fragmento: HOSTIL },
  });
}

/** Lo que cualquier pantalla de instrucción escapa de una instrucción hostil. */
export function esperaLoHostilEscapado(html: string): void {
  expect(html).toContain(`<h2 class="enunciado">${HOSTIL_ESCAPADO}</h2>`);
  expect(html).toContain(`<p class="ficha__texto">${HOSTIL_ESCAPADO}</p>`);
  expect(html).toContain(`alt="Diagrama de la instrucción de ${HOSTIL_ESCAPADO}"`);
  expect(html).toContain(`<p>«${HOSTIL_ESCAPADO}»</p>`);
  // El id del objetivo no se enseña: solo va en el campo oculto `objetivo` (PANT-14.1).
  expect(cuenta(html, OBJETIVO_HOSTIL_ESCAPADO)).toBe(1);
  expect(html).not.toContain('<b a=');
}
