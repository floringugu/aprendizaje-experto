import { segundosQueQuedan, textoDelTiempo } from '../../../aplicacion/pant/pantalla-examen.ts';
import type { ExamenPresentado } from '../../../aplicacion/tare/examen-final.ts';
import { escapar } from '../../render/documento.ts';
import { campoDelDominio, marcoDelExamen } from './marco.ts';

// La vista del examen en curso (`docs/areas/TARE/maquetas/en-curso-cerrada.html` y `en-curso-abierta.html`): una pregunta por
// página, con el tiempo que queda. `tare-examen.ts` la elige. El reloj lo cuenta el navegador (`data-termina` en `<time>`,
// `src/interfaz/cliente/`); el servidor pinta el valor del momento de la página.

const SALIDA_A_HOY = { href: '/', etiqueta: 'Salir del examen: el tiempo sigue contando' };

// Constantes técnicas de tiempo (como en `pantalla-examen.ts`): los números sueltos no se escriben.
const MS_POR_SEGUNDO = Number('1000');
const SEGUNDOS_POR_MINUTO = Number('60');

type Pregunta = ExamenPresentado['preguntas'][number];

/** Lo que enseña la vista del examen en curso. */
export interface VistaEnCurso {
  readonly dominio: string;
  readonly examen: ExamenPresentado;
  /** La pregunta que se ve, de 1 a `examen.preguntas.length`. */
  readonly n: number;
  /** La respuesta ya guardada de la pregunta que se ve, si la hay (opción elegida, o el texto de la abierta). */
  readonly respuesta?: string;
  /** El instante de la página: de él sale el valor inicial del reloj. */
  readonly ahora: Date;
}

/** El instante en que se acaba el tiempo, ISO 8601: `empezadoEn` más `duracion.minutos`. Con un `empezadoEn` ilegible, el `empezadoEn` tal cual. */
export function terminaEn(examen: ExamenPresentado): string {
  const empezado = Date.parse(examen.empezadoEn);
  // Una fecha que no se entiende da NaN, y `toISOString` fallaría con ella: se devuelve tal cual.
  if (Number.isNaN(empezado)) {
    return examen.empezadoEn;
  }
  const msDeDuracion = examen.duracion.minutos * SEGUNDOS_POR_MINUTO * MS_POR_SEGUNDO;
  return new Date(empezado + msDeDuracion).toISOString();
}

/** El reloj: el valor inicial lo pinta el servidor y el navegador lo sigue contando desde `data-termina`. */
function bloqueDelTiempo(vista: VistaEnCurso): string {
  const segundos = segundosQueQuedan(vista.examen.empezadoEn, vista.examen.duracion.minutos, vista.ahora);
  return (
    '<p class="tiempo" role="timer" aria-label="Tiempo que queda"><span class="tiempo__nombre">Tiempo que queda</span>' +
    `<time class="tiempo__valor" data-termina="${escapar(terminaEn(vista.examen))}">${textoDelTiempo(segundos)}</time></p>`
  );
}

/** La barra de progreso: un segmento por pregunta, llenos los `n` primeros (el de la pregunta que se ve incluido). */
function barraDeProgreso(total: number, n: number): string {
  const segmentos = Array.from({ length: total }, (_, indice) =>
    indice < n ? '<li class="fichas__segmento fichas__segmento--lleno"></li>' : '<li class="fichas__segmento"></li>',
  );
  return `<ol class="fichas__progreso" aria-hidden="true">${segmentos.join('')}</ol>`;
}

/** Las opciones de una cerrada; queda marcada la que es igual a la respuesta ya guardada. */
function camposDeUnaCerrada(pregunta: Pregunta, respuesta: string | undefined): string {
  const opciones = pregunta.opciones.map((opcion) => {
    const valor = escapar(opcion);
    const marcada = opcion === respuesta ? ' checked' : '';
    return (
      `<li><label class="opcion"><input type="radio" name="respuesta" value="${valor}"${marcada}>` +
      `<span class="opcion__marca" aria-hidden="true"></span>${valor}</label></li>`
    );
  });
  return (
    '<fieldset><legend class="etiqueta">Elige una respuesta</legend>' +
    `<ul class="opciones">${opciones.join('')}</ul></fieldset>`
  );
}

/** El cuadro de texto de una abierta, con lo ya guardado dentro. */
function campoDeUnaAbierta(respuesta: string | undefined): string {
  return (
    '<div class="campo"><label for="respuesta-abierta">Tu respuesta</label>' +
    `<textarea id="respuesta-abierta" name="respuesta" rows="8">${escapar(respuesta ?? '')}</textarea></div>`
  );
}

/** Un botón del pie: guarda la respuesta del formulario y pasa a la pregunta que dice `va`. */
function botonDelPie(va: 'anterior' | 'siguiente', texto: string, clases: string): string {
  return `<button type="submit" name="va" value="${va}" class="${clases}">${texto}</button>`;
}

/** El pie del formulario: «Anterior» salvo en la primera pregunta y «Siguiente» salvo en la última. */
function pieDelFormulario(total: number, n: number): string {
  const anterior = n === 1 ? '' : botonDelPie('anterior', 'Anterior', 'boton boton--secundario');
  const siguiente = n === total ? '' : botonDelPie('siguiente', 'Siguiente', 'boton');
  return `<div class="fichas__pie">${anterior}${siguiente}</div>`;
}

/** El formulario de la pregunta que se ve: campos ocultos, etiqueta, enunciado, respuesta y pie. */
function formularioDeLaPregunta(vista: VistaEnCurso, pregunta: Pregunta, n: number): string {
  const total = vista.examen.preguntas.length;
  const abierta = pregunta.tipo === 'abierta';
  const etiqueta = `Pregunta ${String(n)} de ${String(total)} · ${escapar(pregunta.objetivo)}${abierta ? ' · abierta' : ''}`;
  const campos = abierta ? campoDeUnaAbierta(vista.respuesta) : camposDeUnaCerrada(pregunta, vista.respuesta);
  return (
    '<form class="pregunta" id="pregunta-actual" method="post" action="/examen/responder">' +
    `${campoDelDominio(vista.dominio)}<input type="hidden" name="pregunta" value="${escapar(pregunta.id)}">` +
    `<input type="hidden" name="n" value="${String(n)}">` +
    `<p class="etiqueta texto-suave">${etiqueta}</p><h2 class="enunciado">${escapar(pregunta.enunciado)}</h2>` +
    `${campos}${pieDelFormulario(total, n)}</form>`
  );
}

/** Entregar va fuera del formulario, pero lo envía con `form`: así también guarda la respuesta que se ve. */
const BLOQUE_DE_ENTREGAR =
  '<button type="submit" form="pregunta-actual" formaction="/examen/entregar" ' +
  'class="boton boton--secundario boton--ancho">Entregar el examen</button>' +
  '<p class="texto-suave">El tiempo sigue contando aunque salgas de la aplicación. Al acabarse, se entrega lo que haya.</p>';

/** La `n` llevada al rango de 1 a `total`; lo que no es un número se toma por la primera. */
function nEnRango(n: number, total: number): number {
  const entera = Number.isFinite(n) ? Math.trunc(n) : 1;
  return Math.min(Math.max(entera, 1), total);
}

/**
 * La vista, dentro de `marcoDelExamen('Examen final', …)` con la «×» a Hoy (`href` «/») y `etiqueta` «Salir del examen: el tiempo
 * sigue contando» (la persona sale a Hoy; el examen sigue en curso). Contenido, como `en-curso-cerrada.html` y
 * `en-curso-abierta.html`:
 * 1. `<p class="tiempo" role="timer" aria-label="Tiempo que queda"><span class="tiempo__nombre">Tiempo que queda</span><time class="tiempo__valor"
 *    data-termina="<terminaEn>">H:MM:SS</time></p>`, con `segundosQueQuedan` y `textoDelTiempo` (`pantalla-examen.ts`) con `ahora`;
 * 2. `<ol class="fichas__progreso" aria-hidden="true">` con un `<li class="fichas__segmento">` por pregunta, con
 *    `fichas__segmento--lleno` las `n` primeras (la que se ve incluida);
 * 3. `<form class="pregunta" id="pregunta-actual" method="post" action="/examen/responder">` con los campos ocultos `dominio`,
 *    `pregunta` (el `id` de la pregunta) y `n`, y: `<p class="etiqueta texto-suave">Pregunta <n> de <total> · <objetivo>` (más
 *    « · abierta» en una abierta)`</p>`, `<h2 class="enunciado">` el enunciado, y
 *    - una cerrada: `<fieldset><legend class="etiqueta">Elige una respuesta</legend><ul class="opciones">` con un
 *      `<li><label class="opcion"><input type="radio" name="respuesta" value="<opción>"[ checked]><span class="opcion__marca"
 *      aria-hidden="true"></span><opción></label></li>` por opción; `checked` la que es igual a `respuesta`;
 *    - una abierta: `<div class="campo"><label for="respuesta-abierta">Tu respuesta</label><textarea id="respuesta-abierta"
 *      name="respuesta" rows="8">respuesta</textarea></div>`;
 *    y el pie `<div class="fichas__pie">`: «Anterior» si `n` no es 1 y «Siguiente» si `n` no es la última, ambos
 *    `<button type="submit" name="va" value="anterior|siguiente" class="boton boton--secundario|boton">`: guardan la respuesta
 *    del formulario y pasan a esa pregunta;
 * 4. fuera del formulario, `<button type="submit" form="pregunta-actual" formaction="/examen/entregar" class="boton
 *    boton--secundario boton--ancho">Entregar el examen</button>` (envía también la respuesta de la pregunta que se ve) y
 *    `<p class="texto-suave">El tiempo sigue contando aunque salgas de la aplicación. Al acabarse, se entrega lo que haya.</p>`.
 * Todo texto dinámico escapado con `escapar`. Una `n` fuera de rango se lleva a la primera o a la última (`n` ya viene validada
 * por `tare-examen.ts`, pero la vista no se rompe). `examen.preguntas` vacío no ocurre: la vista saca solo la cabecera y el tiempo.
 */
export function cuerpoEnCurso(vista: VistaEnCurso): string {
  const reloj = bloqueDelTiempo(vista);
  const total = vista.examen.preguntas.length;
  const n = nEnRango(vista.n, total);
  const pregunta = vista.examen.preguntas[n - 1];
  // Sin preguntas no hay nada que contestar ni que entregar: solo la cabecera y el tiempo.
  if (pregunta === undefined) {
    return marcoDelExamen('Examen final', SALIDA_A_HOY, reloj);
  }
  const formulario = formularioDeLaPregunta(vista, pregunta, n);
  const contenido = `${reloj}${barraDeProgreso(total, n)}${formulario}${BLOQUE_DE_ENTREGAR}`;
  return marcoDelExamen('Examen final', SALIDA_A_HOY, contenido);
}
