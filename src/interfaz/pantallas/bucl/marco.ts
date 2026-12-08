import type { ClavePaso } from '../../../dominio/bucl/pasos.ts';
import { numeroDePaso } from '../../../aplicacion/pant/pantalla-bucle.ts';
import { escapar } from '../../render/documento.ts';

// El marco común de las fichas del bucle semanal (BUCL, ticket `bucl-pantallas`, «## Diseño»): la cabecera con la «×», el
// progreso de cinco segmentos, el aviso, la ficha y el pie con «Anterior» y «Siguiente». Cada ficha
// (`src/interfaz/pantallas/bucl/<paso>.ts`) solo pone su `<article>`; `bucl-bucle.ts` elige la ficha y la mete aquí.
// Maqueta aprobada: `docs/areas/BUCL/maquetas/Main.dc.html`. Todo texto del contenido va escapado con `escapar`
// (`src/interfaz/render/documento.ts`). Sin estilos en línea ni `<style>`: la CSP es `default-src 'self'`.

/** El nombre de cada paso, el que sale en su etiqueta y en la lista de la entrada. */
export const NOMBRE_DEL_PASO: Readonly<Record<ClavePaso, string>> = {
  resultados: 'Resultados',
  calibracion: 'Calibración',
  ajuste_ayuda: 'Ajuste de la ayuda',
  repasos: 'Repasos',
  revision_plan: 'Tu plan',
};

const FLECHA = '<svg class="desplegable__flecha" aria-hidden="true" viewBox="0 0 16 16"><path d="M3 6l5 5 5-5"/></svg>';

const ICONO_DE_LA_EQUIS =
  '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

/** «Paso 1 de 5 · Resultados»: el número (`numeroDePaso` de `src/aplicacion/pant/pantalla-bucle.ts`), el total y el nombre. */
export function etiquetaDelPaso(pasos: readonly ClavePaso[], paso: ClavePaso): string {
  return `Paso ${String(numeroDePaso(pasos, paso))} de ${String(pasos.length)} · ${NOMBRE_DEL_PASO[paso]}`;
}

/** El nombre con que se enseña un objetivo (`ModeloDeBucle.nombres`, PANT-14.1); sin nombre, el id tal cual. Sin escapar. */
export function nombreDelObjetivo(nombres: Readonly<Record<string, string>>, objetivo: string): string {
  return nombres[objetivo] ?? objetivo;
}

/**
 * Un desplegable como el de `verEnTuDocumento` de `src/interfaz/render/fichas.ts` (que no se cambia):
 * `<details class="desplegable"[ open]>` con `<summary class="desplegable__titulo">` que lleva el
 * `<svg class="desplegable__flecha" aria-hidden="true" viewBox="0 0 16 16"><path d="M3 6l5 5 5-5"/></svg>` y el `titulo`
 * escapado, y después `html` tal cual (quien llama lo escapa). `abierto` pone el atributo `open`.
 */
export function desplegable(titulo: string, html: string, abierto: boolean): string {
  const abierta = abierto ? ' open' : '';
  return `<details class="desplegable"${abierta}><summary class="desplegable__titulo">${FLECHA}${escapar(titulo)}</summary>${html}</details>`;
}

/** Lo que cambia de una ficha a otra en el marco. */
export interface OpcionesDelMarco {
  readonly dominio: string;
  /** Cuántos pasos hay (5). */
  readonly total: number;
  /** El paso que se ve, de 1 a `total`; 0 en la entrada. Los segmentos llenos son los `numero` primeros. */
  readonly numero: number;
  /** El texto de `<p role="status" class="bucle__aviso">`, escapado; sin él, no sale. */
  readonly aviso?: string;
  /** La ficha, ya armada (`<article class="ficha">…`). */
  readonly ficha: string;
  /** El pie, ya armado (`pieDeLosPasos` o el de la entrada y el de «Revisión hecha»). */
  readonly pie: string;
}

const CABECERA =
  '<div class="cabecera"><button type="button" class="boton boton--secundario boton--icono" aria-label="Dejar la revisión" ' +
  `command="show-modal" commandfor="salir-del-bucle">${ICONO_DE_LA_EQUIS}</button>` +
  '<h1 class="titulo-barra">Revisión semanal</h1></div>';

// La hoja que pregunta antes de salir; va fuera del `<main>` porque un `<dialog>` modal se pinta encima de todo.
const HOJA_DE_SALIDA =
  '<dialog class="hoja" id="salir-del-bucle" closedby="any" aria-labelledby="titulo-salir-del-bucle">' +
  '<div class="hoja__asa" aria-hidden="true"></div>' +
  '<h2 id="titulo-salir-del-bucle">¿Dejar la revisión para luego?</h2>' +
  '<p>La próxima vez sigues en el paso en que lo dejaste.</p>' +
  '<button type="button" class="boton boton--secundario" command="close" commandfor="salir-del-bucle">Seguir con la revisión</button>' +
  '<a class="boton" href="/">Salir</a></dialog>';

/** Un segmento por paso; los `lleno` primeros, con la marca de «hecho». */
function progreso(total: number, lleno: number): string {
  const segmentos = Array.from({ length: total }, (_, posicion) => {
    const marca = posicion < lleno ? ' fichas__segmento--lleno' : '';
    return `<li class="fichas__segmento${marca}"></li>`;
  });
  return `<ol class="fichas__progreso" aria-hidden="true">${segmentos.join('')}</ol>`;
}

/**
 * El contenido del `<body>` de una ficha del bucle:
 * 1. `<main class="pantalla pantalla--sin-pestanas">`;
 * 2. la cabecera `<div class="cabecera">`, como `cabecera()` de `src/interfaz/pantallas/pant-practica.ts` pero con
 *    `<button type="button" class="boton boton--secundario boton--icono" aria-label="Dejar la revisión" command="show-modal"
 *    commandfor="salir-del-bucle">` con el icono de la equis, y `<h1 class="titulo-barra">Revisión semanal</h1>`;
 * 3. `<ol class="fichas__progreso" aria-hidden="true">` con un `<li class="fichas__segmento">` por paso, con
 *    `fichas__segmento--lleno` los `numero` primeros;
 * 4. el aviso, si lo hay: `<p role="status" class="bucle__aviso">`;
 * 5. la ficha y el pie, tal cual;
 * 6. fuera del `<main>`, la hoja de salida, como `src/interfaz/pantallas/material/hoja-de-fuente.ts`:
 *    `<dialog class="hoja" id="salir-del-bucle" closedby="any" aria-labelledby="titulo-salir-del-bucle">` con
 *    `<div class="hoja__asa" aria-hidden="true"></div>`, `<h2 id="titulo-salir-del-bucle">¿Dejar la revisión para luego?</h2>`,
 *    `<p>La próxima vez sigues en el paso en que lo dejaste.</p>`, el botón
 *    `<button type="button" class="boton boton--secundario" command="close" commandfor="salir-del-bucle">Seguir con la
 *    revisión</button>` y el enlace `<a class="boton" href="/">Salir</a>`.
 */
export function marcoDelBucle(opciones: OpcionesDelMarco): string {
  const { ficha, pie, aviso } = opciones;
  const avisoHtml = aviso === undefined ? '' : `<p role="status" class="bucle__aviso">${aviso}</p>`;
  return (
    `<main class="pantalla pantalla--sin-pestanas">${CABECERA}${progreso(opciones.total, opciones.numero)}` +
    `${avisoHtml}${ficha}${pie}</main>${HOJA_DE_SALIDA}`
  );
}

/** Lo que decide el pie de los pasos 1 a 5. */
export interface OpcionesDelPie {
  readonly dominio: string;
  readonly pasos: readonly ClavePaso[];
  /** El paso que se ve. */
  readonly vista: ClavePaso;
  /** El que guarda el servidor (`pasoActual`): `vista` nunca va después. */
  readonly guardado: ClavePaso;
}

/**
 * El pie `<div class="fichas__pie">` de un paso:
 * - «Anterior», salvo en el primer paso: `<a class="boton boton--secundario" href="/bucle?dominio=<d>&ver=<paso anterior>">Anterior</a>`
 *   (el dominio con `encodeURIComponent`, el `href` escapado con `escapar`);
 * - «Siguiente», si `vista` no es el último paso: con `vista` igual a `guardado`, `<form method="post" action="/bucle/avanzar">`
 *   con el campo oculto `dominio` y `<button type="submit" class="boton">Siguiente</button>`; con `vista` anterior a `guardado`,
 *   `<a class="boton" href="/bucle?dominio=<d>&ver=<paso siguiente>">Siguiente</a>`;
 * - en el último paso, `<button type="submit" form="terminar-bucle" class="boton">Terminar la revisión</button>`: el
 *   `form` que lo envía lo trae la ficha del plan (`plan.ts`). Sin `aria-disabled`: lo pone y lo quita el cliente
 *   (`src/interfaz/cliente/bucle.ts`) según esté lista la intención; sin JavaScript el servidor es quien la exige.
 */
export function pieDeLosPasos(opciones: OpcionesDelPie): string {
  const { dominio, pasos, vista } = opciones;
  const posicion = pasos.indexOf(vista);
  // Antes del primer paso `pasos[-1]` es `undefined`: ahí no hay «Anterior».
  const anterior = pasos[posicion - 1];
  const enlaceAnterior =
    anterior === undefined
      ? ''
      : enlaceDelPaso(dominio, anterior, { clases: 'boton boton--secundario', texto: 'Anterior' });
  return `<div class="fichas__pie">${enlaceAnterior}${botonSiguiente(opciones, pasos[posicion + 1])}</div>`;
}

/** Un enlace a `/bucle` en el paso `ver`: el dominio codificado para la URL y el `href` escapado para el HTML. */
function enlaceDelPaso(
  dominio: string,
  ver: ClavePaso,
  aspecto: { readonly clases: string; readonly texto: string },
): string {
  const direccion = `/bucle?dominio=${encodeURIComponent(dominio)}&ver=${ver}`;
  return `<a class="${aspecto.clases}" href="${escapar(direccion)}">${aspecto.texto}</a>`;
}

/**
 * Lo que hay a la derecha del pie. Sin `siguiente` (el último paso), terminar; con la vista en el paso que guarda el servidor,
 * un formulario que lo avanza; con la vista en uno anterior, un enlace al paso siguiente (avanzar ahí no cambiaría nada).
 */
function botonSiguiente(opciones: OpcionesDelPie, siguiente: ClavePaso | undefined): string {
  if (siguiente === undefined) {
    return '<button type="submit" form="terminar-bucle" class="boton">Terminar la revisión</button>';
  }
  if (opciones.vista !== opciones.guardado) {
    return enlaceDelPaso(opciones.dominio, siguiente, { clases: 'boton', texto: 'Siguiente' });
  }
  return (
    `<form method="post" action="/bucle/avanzar"><input type="hidden" name="dominio" value="${escapar(opciones.dominio)}">` +
    '<button type="submit" class="boton">Siguiente</button></form>'
  );
}
