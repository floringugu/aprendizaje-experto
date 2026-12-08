import type { CriterioRubrica, Fuente } from '../../../aplicacion/comun/contenido.ts';
import type { TareaPresentada } from '../../../aplicacion/tare/tareas.ts';
import { escapar } from '../../render/documento.ts';
import { campoDelDominio, marcoDelExamen } from './marco.ts';

// La vista de una tarea de práctica (`docs/areas/TARE/maquetas/practica/tarea.html`, `tarea-sin-texto.html`, `entregar.html` y
// `entregar-en-blanco.html`): su enunciado, el texto profesional si lo tiene, la rúbrica entera y el campo del trabajo. La elige
// `tare-tarea.ts`. Sin estilos en línea. Todo texto dinámico, escapado con `escapar` (`../../render/documento.ts`).

/** Lo que enseña la vista. */
export interface VistaDeTarea {
  readonly dominio: string;
  readonly tarea: TareaPresentada;
  /** El lugar de la tarea en el contenido, de 1 a `total` («tarea 3 de 5»). */
  readonly posicion: number;
  readonly total: number;
  /** El trabajo que ya escribió o entregó, para volver a ponerlo en el campo; sin él, el campo sale vacío. */
  readonly trabajo?: string;
  /** Con `true`, el campo lleva el error «Escribe tu trabajo antes de entregarlo.» (maqueta `entregar-en-blanco.html`). */
  readonly enBlanco?: boolean;
}

/**
 * La vista, dentro de `marcoDelExamen('Tarea de práctica', { href: '/', etiqueta: 'Volver a Hoy' }, …)` (`./marco.ts`).
 * Contenido, como `tarea.html`:
 * 1. `<section class="bloque bloque--cielo" aria-labelledby="titulo-tarea">` con `<p class="etiqueta texto-suave"><dominio> · tarea
 *    <posicion> de <total></p>`, `<h2 id="titulo-tarea">Tarea <id></h2>` y `<p>` el enunciado;
 * 2. solo si `tarea.fuente`: `<section class="bloque" aria-labelledby="titulo-texto">` con `<h2 id="titulo-texto">El texto
 *    profesional</h2>`, `<p class="texto-suave">«<documento>», <lugar></p>` y `<blockquote class="cita"><p><fragmento></p></blockquote>`;
 * 3. `<section class="bloque" aria-labelledby="titulo-rubrica">` con `<h2 id="titulo-rubrica">La rúbrica</h2>`, `<p
 *    class="texto-suave">La IA corrige tu trabajo con estos criterios y niveles. Tú no lo puntúas.</p>` y, por criterio, `<div
 *    class="dato"><p class="dato__nombre"><criterio></p><ul class="lista lista--niveles">` con un `<li><span class="marca[
 *    marca--hecho]">Nivel <n></span><span><descriptor></span></li>` por nivel, en el orden de la rúbrica; solo el nivel de mayor
 *    número lleva `marca--hecho` (ningún nivel es «acertado» ni «fallado»: una tarea no tiene nivel que basta);
 * 4. `<form class="pregunta" method="post" action="/tarea/entregar">` con los campos ocultos `dominio` y `tarea` (el id; `campoDelDominio`
 *    de `./marco.ts` para el primero), `<div class="campo">` con `<label for="trabajo">Tu trabajo</label>` y `<textarea id="trabajo"
 *    name="trabajo" rows="9">` con `trabajo` escapado (vacío si no hay), `<button class="boton boton--ancho" type="submit">Entregar mi
 *    trabajo</button>` y `<p class="texto-suave">No tienes que ponerte nota: la corrige la IA, criterio a criterio.</p>`. Con
 *    `enBlanco`, el `<div>` es `campo campo--error`, el `<textarea>` lleva `aria-invalid="true" aria-describedby="error-trabajo"` y
 *    detrás va `<p class="campo__error" id="error-trabajo">Escribe tu trabajo antes de entregarlo.</p>`.
 */
export function cuerpoDeTarea(vista: VistaDeTarea): string {
  const contenido = [
    bloqueDelEnunciado(vista),
    vista.tarea.fuente === undefined ? '' : bloqueDelTexto(vista.tarea.fuente),
    bloqueDeLaRubrica(vista.tarea.rubrica),
    formularioDelTrabajo(vista),
  ].join('');
  return marcoDelExamen('Tarea de práctica', { href: '/', etiqueta: 'Volver a Hoy' }, contenido);
}

function bloqueDelEnunciado(vista: VistaDeTarea): string {
  return (
    '<section class="bloque bloque--cielo" aria-labelledby="titulo-tarea">' +
    `<p class="etiqueta texto-suave">${escapar(vista.dominio)} · tarea ${String(vista.posicion)} de ${String(vista.total)}</p>` +
    `<h2 id="titulo-tarea">Tarea ${escapar(vista.tarea.tarea)}</h2>` +
    `<p>${escapar(vista.tarea.enunciado)}</p>` +
    '</section>'
  );
}

function bloqueDelTexto(fuente: Fuente): string {
  return (
    '<section class="bloque" aria-labelledby="titulo-texto">' +
    '<h2 id="titulo-texto">El texto profesional</h2>' +
    `<p class="texto-suave">«${escapar(fuente.documento)}», ${escapar(fuente.lugar)}</p>` +
    `<blockquote class="cita"><p>${escapar(fuente.fragmento)}</p></blockquote>` +
    '</section>'
  );
}

function bloqueDeLaRubrica(rubrica: readonly CriterioRubrica[]): string {
  return (
    '<section class="bloque" aria-labelledby="titulo-rubrica">' +
    '<h2 id="titulo-rubrica">La rúbrica</h2>' +
    '<p class="texto-suave">La IA corrige tu trabajo con estos criterios y niveles. Tú no lo puntúas.</p>' +
    rubrica.map(fichaDelCriterio).join('') +
    '</section>'
  );
}

function fichaDelCriterio(criterio: CriterioRubrica): string {
  // Solo el nivel más alto lleva la marca «hecho»: ningún nivel es «acertado» ni «fallado», una tarea no tiene nivel que basta.
  const nivelMasAlto = Math.max(...criterio.niveles.map((nivel) => nivel.nivel));
  const niveles = criterio.niveles
    .map((nivel) => {
      const marca = nivel.nivel === nivelMasAlto ? 'marca marca--hecho' : 'marca';
      return `<li><span class="${marca}">Nivel ${String(nivel.nivel)}</span><span>${escapar(nivel.descriptor)}</span></li>`;
    })
    .join('');
  return `<div class="dato"><p class="dato__nombre">${escapar(criterio.criterio)}</p><ul class="lista lista--niveles">${niveles}</ul></div>`;
}

function formularioDelTrabajo(vista: VistaDeTarea): string {
  const enBlanco = vista.enBlanco === true;
  // `aria-invalid` y `aria-describedby` avisan a los lectores de pantalla de que el campo tiene un error y dónde se explica.
  const atributosDelError = enBlanco ? ' aria-invalid="true" aria-describedby="error-trabajo"' : '';
  const error = enBlanco
    ? '<p class="campo__error" id="error-trabajo">Escribe tu trabajo antes de entregarlo.</p>'
    : '';
  return (
    '<form class="pregunta" method="post" action="/tarea/entregar">' +
    campoDelDominio(vista.dominio) +
    `<input type="hidden" name="tarea" value="${escapar(vista.tarea.tarea)}">` +
    `<div class="${enBlanco ? 'campo campo--error' : 'campo'}">` +
    '<label for="trabajo">Tu trabajo</label>' +
    `<textarea id="trabajo" name="trabajo" rows="9"${atributosDelError}>${escapar(vista.trabajo ?? '')}</textarea>` +
    error +
    '</div>' +
    '<button class="boton boton--ancho" type="submit">Entregar mi trabajo</button>' +
    '<p class="texto-suave">No tienes que ponerte nota: la corrige la IA, criterio a criterio.</p>' +
    '</form>'
  );
}
