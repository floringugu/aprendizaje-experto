import type { Fuente } from '../../aplicacion/comun/contenido.ts';
import { escapar } from './documento.ts';

// Las fichas de estudio de la Sesión de práctica (AYUD): la instrucción, una ficha por frase, y el ejemplo resuelto, un
// paso por ficha. Maqueta: `docs/areas/AYUD/maquetas/Main.dc.html`. Este módulo arma el HTML común de las dos pantallas
// (`pantallas/practica/instruccion.ts` y `ejemplo.ts`), que solo dicen qué lleva cada ficha.
//
// La página trae todas las fichas. Sin JavaScript se ven seguidas y, al final, lo que sigue (`final`). Con él,
// `cliente/fichas.ts` enseña una cada vez (decisión de «## Diseño» de `docs/tickets/ayud-pantallas.md`). Las marcas que
// usa el cliente son los atributos `data-fichas*` de abajo.

/** El recurso que da el SVG del paso en curso de la Sesión de práctica (`pantallas/pant-practica.ts`). */
export const RUTA_DEL_DIAGRAMA = '/practica/diagrama';

/**
 * La URL de la que el navegador pide el diagrama de una pieza: `RUTA_DEL_DIAGRAMA?dominio=<dominio>&pieza=<pieza>`, con
 * los dos valores codificados (`URLSearchParams`).
 */
export function origenDelDiagrama(dominio: string, pieza: 'instruccion' | 'ejemplo'): string {
  return `${RUTA_DEL_DIAGRAMA}?${new URLSearchParams({ dominio, pieza }).toString()}`;
}

/** Un diagrama de la ficha: la URL a la que el navegador pide el SVG y su descripción para el lector de pantalla. */
export interface DiagramaDeFicha {
  readonly origen: string;
  readonly descripcion: string;
}

/** Lo que lleva una ficha, sin escapar: lo escapa `fichas`. */
export interface FichaDeEstudio {
  /** La frase de la instrucción, o el paso del ejemplo. */
  readonly texto: string;
  readonly diagrama?: DiagramaDeFicha;
  /** De dónde sale la pieza; sin ella, la ficha no lleva «Ver en tu documento». */
  readonly fuente?: Fuente;
}

export interface OpcionesDeLasFichas {
  /** El nombre del conjunto, para el lector de pantalla (`aria-label`): «Instrucción», «Ejemplo resuelto». */
  readonly nombre: string;
  /** La palabra de la etiqueta de cada ficha: «Idea» (la instrucción) o «Paso» (el ejemplo). */
  readonly rotulo: 'Idea' | 'Paso';
  /** HTML que va encima de las fichas y no cambia al pasarlas (en el ejemplo, su título y su diagrama). Ya escapado. */
  readonly arriba?: string;
  /** Al menos una. */
  readonly fichas: readonly FichaDeEstudio[];
  /** HTML de lo que sigue tras la última ficha: un enlace `boton` o un formulario. Ya escapado. */
  readonly final: string;
}

/**
 * Parte un texto en frases, sin IA, con `Intl.Segmenter('es', { granularity: 'sentence' })`: cada frase recortada, sin las
 * vacías, en su orden. Un decimal («9.81», «3,5») no parte la frase. Texto vacío o solo espacios: ninguna frase.
 */
export function partirEnFrases(texto: string): readonly string[] {
  // El segmentador del navegador y de Node conoce las reglas de la lengua: no parte en «9.81» ni en «3,5».
  const segmentador = new Intl.Segmenter('es', { granularity: 'sentence' });
  return Array.from(segmentador.segment(texto), (parte) => parte.segment.trim()).filter((frase) => frase !== '');
}

/**
 * El diagrama como `<div class="diagrama"><img src="<origen>" alt="<descripcion>"></div>`, los dos escapados con
 * `escapar`. Siempre una imagen y nunca el SVG dentro de la página: lo escribe la IA, y en una imagen el navegador no
 * ejecuta nada de él (como en MATE).
 */
export function diagramaEnImagen(diagrama: DiagramaDeFicha): string {
  return `<div class="diagrama"><img src="${escapar(diagrama.origen)}" alt="${escapar(diagrama.descripcion)}"></div>`;
}

/**
 * «Ver en tu documento»: `<details class="desplegable">` con un `<summary class="desplegable__titulo">` que lleva, por
 * este orden, `<svg class="desplegable__flecha" aria-hidden="true" viewBox="0 0 16 16"><path d="M3 6l5 5 5-5"/></svg>` y el
 * texto «Ver en tu documento»; y, dentro, `<blockquote class="cita">` con `<p>«<fragmento>»</p>` y
 * `<p class="texto-suave"><documento> · <lugar></p>`. Todo texto escapado con `escapar`.
 */
export function verEnTuDocumento(fuente: Fuente): string {
  const flecha =
    '<svg class="desplegable__flecha" aria-hidden="true" viewBox="0 0 16 16"><path d="M3 6l5 5 5-5"/></svg>';
  const titulo = `<summary class="desplegable__titulo">${flecha}Ver en tu documento</summary>`;
  const cita = `<blockquote class="cita"><p>«${escapar(fuente.fragmento)}»</p><p class="texto-suave">${escapar(fuente.documento)} · ${escapar(fuente.lugar)}</p></blockquote>`;
  return `<details class="desplegable">${titulo}${cita}</details>`;
}

/**
 * Las fichas, `<section class="fichas" data-fichas aria-label="<nombre>">` con, por este orden:
 * 1. `arriba`, tal cual, si lo hay;
 * 2. `<ol class="fichas__progreso" aria-hidden="true">` con un `<li class="fichas__segmento"></li>` por ficha;
 * 3. `<div class="fichas__pila" aria-live="polite">` con una `<article class="ficha" aria-label="<Rótulo> <i> de <n>">` por
 *    ficha: `<p class="etiqueta texto-suave"><Rótulo> <i> de <n></p>`, `<p class="ficha__texto"><texto></p>`, su
 *    `diagramaEnImagen` si lo lleva y su `verEnTuDocumento` si lleva fuente. Con una sola ficha la etiqueta es «Idea 1 de 1»;
 * 4. `<div class="fichas__pie">` con `<button class="boton boton--secundario" type="button" data-fichas-anterior hidden>
 *    Anterior</button>`, `<button class="boton" type="button" data-fichas-siguiente hidden>Siguiente</button>` y
 *    `<div class="fichas__final" data-fichas-final><final></div>`. Los dos botones van ocultos: solo el cliente los enseña.
 * El texto de la ficha va escapado con `escapar`; el `nombre` también.
 */
export function fichas(opciones: OpcionesDeLasFichas): string {
  const { nombre, rotulo, arriba, fichas: lista, final } = opciones;
  const progreso = `<ol class="fichas__progreso" aria-hidden="true">${lista.map(() => '<li class="fichas__segmento"></li>').join('')}</ol>`;
  const articulos = lista.map((ficha, indice) =>
    articuloDeFicha(ficha, `${rotulo} ${String(indice + 1)} de ${String(lista.length)}`),
  );
  const pila = `<div class="fichas__pila" aria-live="polite">${articulos.join('')}</div>`;
  const anterior =
    '<button class="boton boton--secundario" type="button" data-fichas-anterior hidden>Anterior</button>';
  const siguiente = '<button class="boton" type="button" data-fichas-siguiente hidden>Siguiente</button>';
  const cierre = `<div class="fichas__final" data-fichas-final>${final}</div>`;
  const pie = `<div class="fichas__pie">${anterior}${siguiente}${cierre}</div>`;
  return `<section class="fichas" data-fichas aria-label="${escapar(nombre)}">${arriba ?? ''}${progreso}${pila}${pie}</section>`;
}

/** Una ficha de la pila: su etiqueta («Idea 2 de 5»), su texto y, si los lleva, su diagrama y su fuente. */
function articuloDeFicha(ficha: FichaDeEstudio, etiqueta: string): string {
  const diagrama = ficha.diagrama === undefined ? '' : diagramaEnImagen(ficha.diagrama);
  const fuente = ficha.fuente === undefined ? '' : verEnTuDocumento(ficha.fuente);
  return `<article class="ficha" aria-label="${etiqueta}"><p class="etiqueta texto-suave">${etiqueta}</p><p class="ficha__texto">${escapar(ficha.texto)}</p>${diagrama}${fuente}</article>`;
}
