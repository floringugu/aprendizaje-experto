import type { TareaListada } from '../../../aplicacion/tare/tareas.ts';
import { escapar } from '../../render/documento.ts';
import { campoDelDominio, marcoDelExamen, rutaDelDominio } from './marco.ts';
import { rutaDeLaCorreccionDeTarea } from './tarea-correccion.ts';

// La vista de las tareas practicadas (`docs/areas/TARE/maquetas/practica/tareas-practicadas.html` y la decisión 4 de
// `tare-practica-pantallas`: una tarea practicada sin entregar se abre otra vez). La elige `tare-tareas.ts`.

const RUTA_DE_LA_TAREA = '/tarea';

/** Lo que enseña la vista. */
export interface VistaDeTareasPracticadas {
  readonly dominio: string;
  /** Todas las tareas del contenido, en su orden (`consultarTareas`). */
  readonly tareas: readonly TareaListada[];
  /** Los `id` de las tareas con una corrección que tiene algún criterio (`consultarCorreccionDeTarea`). */
  readonly corregidas: ReadonlySet<string>;
}

/** «Has practicado 3 de 5 tareas.»; con un total de 1, «de 1 tarea» en singular. */
function fraseDeLasPracticadas(practicadas: number, total: number): string {
  const tareas = total === 1 ? 'tarea' : 'tareas';
  return `Has practicado ${String(practicadas)} de ${String(total)} ${tareas}.`;
}

/** El enlace y la marca de una tarea, según esté corregida, practicada sin corregir o por practicar. */
function detalleDeLaTarea(vista: VistaDeTareasPracticadas, tarea: TareaListada): { enlace: string; marca: string } {
  if (!tarea.practicada) {
    return { enlace: '', marca: '<span class="marca">Por practicar</span>' };
  }
  if (vista.corregidas.has(tarea.tarea)) {
    const ruta = escapar(rutaDeLaCorreccionDeTarea(vista.dominio, tarea.tarea, 1));
    return {
      enlace: `<a href="${ruta}">Ver la corrección</a>`,
      marca: '<span class="marca marca--hecho">Practicada</span>',
    };
  }
  // Practicada sin corrección (no entregó, o la IA no pudo): abre la tarea otra vez para entregar.
  const ruta = escapar(`${rutaDelDominio(RUTA_DE_LA_TAREA, vista.dominio)}&tarea=${encodeURIComponent(tarea.tarea)}`);
  return {
    enlace: `<a href="${ruta}">Entregar mi trabajo</a><span class="texto-suave">Sin entregar</span>`,
    marca: '<span class="marca">Practicada</span>',
  };
}

/** El `<li>` de una tarea. */
function itemDeLaTarea(vista: VistaDeTareasPracticadas, tarea: TareaListada): string {
  const { enlace, marca } = detalleDeLaTarea(vista, tarea);
  return `<li><span class="pregunta__nombre"><span>Tarea ${escapar(tarea.tarea)}</span>${enlace}</span>${marca}</li>`;
}

/** La sección con el dominio, cuántas lleva practicadas y la lista de las tareas. */
function bloqueDeLasTareas(vista: VistaDeTareasPracticadas, practicadas: number): string {
  const items = vista.tareas.map((tarea) => itemDeLaTarea(vista, tarea)).join('');
  return (
    '<section class="bloque" aria-labelledby="titulo-tareas">' +
    `<h2 id="titulo-tareas">${escapar(vista.dominio)}</h2>` +
    `<p>${fraseDeLasPracticadas(practicadas, vista.tareas.length)}</p>` +
    `<ul class="lista lista--preguntas">${items}</ul>` +
    '<p class="texto-suave">Las tareas se presentan en un orden, de menos a más difíciles. ' +
    'La corrección es una ayuda para mejorar: no cuenta para el dominio, la ayuda ni la fase.</p></section>'
  );
}

/** El formulario para pedir otra tarea, solo si queda alguna por practicar. */
function formularioDePedir(vista: VistaDeTareasPracticadas, practicadas: number): string {
  if (practicadas === vista.tareas.length) {
    return '';
  }
  return (
    `<form method="post" action="/tarea/pedir">${campoDelDominio(vista.dominio)}` +
    '<button class="boton boton--ancho" type="submit">Tarea de práctica</button></form>'
  );
}

/**
 * La vista, dentro de `marcoDelExamen('Tareas de práctica', { href: '/', etiqueta: 'Volver a Hoy' }, …)` (`./marco.ts`).
 * Contenido: `<section class="bloque" aria-labelledby="titulo-tareas">` con `<h2 id="titulo-tareas"><dominio></h2>`, `<p>Has practicado
 * <n> de <total> tareas.</p>` (con `total` 1: «Has practicado <n> de 1 tarea.»), `<ul class="lista lista--preguntas">` con un `<li>`
 * por tarea: `<span class="pregunta__nombre"><span>Tarea <id></span>` y, según el caso, `</span>` con
 * - practicada y corregida: `<a href="/tarea/correccion?dominio=<d>&tarea=<id>&criterio=1">Ver la corrección</a>` y la marca
 *   `<span class="marca marca--hecho">Practicada</span>`;
 * - practicada y sin corregir (sin entregar, o la IA no pudo): `<a href="/tarea?dominio=<d>&tarea=<id>">Entregar mi trabajo</a>` (abre otra
 *   vez la tarea), `<span class="texto-suave">Sin entregar</span>` y la marca `<span class="marca">Practicada</span>`;
 * - por practicar: solo el nombre y `<span class="marca">Por practicar</span>`;
 * y detrás `<p class="texto-suave">Las tareas se presentan en un orden, de menos a más difíciles. La corrección es una ayuda para
 * mejorar: no cuenta para el dominio, la ayuda ni la fase.</p>`. Si queda alguna por practicar, fuera de la sección: `<form
 * method="post" action="/tarea/pedir">` con el campo oculto `dominio` y `<button class="boton boton--ancho" type="submit">Tarea de
 * práctica</button>`. Todo texto dinámico escapado con `escapar`; `dominio` y `tarea` en los `href` con `encodeURIComponent`, escapados.
 */
export function cuerpoDeTareasPracticadas(vista: VistaDeTareasPracticadas): string {
  const practicadas = vista.tareas.filter(({ practicada }) => practicada).length;
  const salida = { href: '/', etiqueta: 'Volver a Hoy' };
  const contenido = bloqueDeLasTareas(vista, practicadas) + formularioDePedir(vista, practicadas);
  return marcoDelExamen('Tareas de práctica', salida, contenido);
}
