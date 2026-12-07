import { TEXTO_DEL_AVISO } from '../../../aplicacion/pant/aviso.ts';
import { fechaEnEspanol } from '../../../aplicacion/pant/pantalla-examen-fechas.ts';
import type { ExamenAprobado, NivelExperto } from '../../../aplicacion/tare/tareas.ts';
import { escapar } from '../../render/documento.ts';
import { marcoDelExamen } from './marco.ts';

// La vista «Nivel experto» (`docs/areas/TARE/maquetas/nivel-experto.html`): lo da el examen final aprobado (TARE-3), con el
// aviso de que la aplicación no da títulos (PANT-9). `tare-nivel-experto.ts` la elige con `evaluarNivelExperto`.

const SALIDA_A_HOY = { href: '/', etiqueta: 'Volver al dominio' };

/** El espacio que no se parte: separa la cifra del «%» sin que el porcentaje quede a dos líneas. */
const ESPACIO_DURO = '\u00a0';

/** Lo que enseña la vista. */
export interface VistaDelNivelExperto {
  readonly dominio: string;
  readonly nivel: NivelExperto;
}

/** Un examen aprobado: su fecha en español y la marca con el porcentaje (TARE-3.7). */
function filaDelExamen(examen: ExamenAprobado): string {
  const fecha = escapar(fechaEnEspanol(examen.fecha));
  const porcentaje = escapar(String(examen.porcentaje));
  return `<li><span>${fecha}</span><span class="marca marca--hecho">${porcentaje}${ESPACIO_DURO}% · Aprobado</span></li>`;
}

/** La lista de exámenes aprobados, en su orden; vacía (sin `<ul>`) si no hay ninguno. */
function listaDeExamenes(examenes: readonly ExamenAprobado[]): string {
  if (examenes.length === 0) {
    return '';
  }
  return `<ul class="lista">${examenes.map(filaDelExamen).join('')}</ul>`;
}

/** La sección con el dominio y el titular: menta y afirmativo si cumple la definición, neutro y negativo si no. */
function bloqueDelNivel(vista: VistaDelNivelExperto): string {
  const cumple = vista.nivel.cumpleDefinicionOperativa;
  const clases = cumple ? 'bloque bloque--menta' : 'bloque';
  const titular = cumple ? 'Nivel experto según los exámenes finales de la app' : 'Todavía no tienes el nivel experto';
  return (
    `<section class="${clases}" aria-labelledby="titulo-nivel">` +
    `<p class="etiqueta texto-suave">${escapar(vista.dominio)}</p><h2 id="titulo-nivel">${titular}</h2>${listaDeExamenes(vista.nivel.examenesAprobados)}</section>`
  );
}

/** El aviso de que la aplicación no da títulos y, si hay fecha, desde cuándo otro aprobado da el nivel. */
function avisoDeLosTitulos(nivel: NivelExperto): string {
  const aviso = `<p class="bucle__aviso" role="note">${escapar(TEXTO_DEL_AVISO)}</p>`;
  if (nivel.otroAprobadoDesde === undefined) {
    return aviso;
  }
  const fecha = escapar(fechaEnEspanol(nivel.otroAprobadoDesde));
  return `${aviso}<p>Otro examen final aprobado te dará el nivel desde el ${fecha}.</p>`;
}

/** La separación en meses, en cifras: «1 mes» en singular y «3 meses» en plural. */
function mesesDeSeparacion(meses: number): string {
  return meses === 1 ? '1 mes' : `${String(meses)} meses`;
}

/** La sección «Cómo se define», con las cifras de `nivel.regla`. */
function bloqueDeLaConvencion(regla: NivelExperto['regla']): string {
  const examenes = String(regla.examenesRequeridos);
  const separacion = mesesDeSeparacion(regla.separacionMinimaMeses);
  return (
    '<section class="bloque" aria-labelledby="titulo-convencion"><h2 id="titulo-convencion">Cómo se define</h2>' +
    `<p>${examenes} exámenes finales aprobados, separados al menos ${separacion} y con preguntas que no habías visto. ` +
    'Esta definición de nivel experto es una convención propuesta, no un estándar validado.</p></section>'
  );
}

/**
 * La vista, dentro de `marcoDelExamen('Nivel experto', …)` con la «×» a Hoy (`href` «/») y `etiqueta` «Volver al dominio».
 * Contenido, como `nivel-experto.html`:
 * 1. `<section class="bloque bloque--menta|bloque" aria-labelledby="titulo-nivel">` (menta si `cumpleDefinicionOperativa`) con
 *    `<p class="etiqueta texto-suave">` el `dominio`, y `<h2 id="titulo-nivel">`: «Nivel experto según los exámenes finales de
 *    la app» si lo cumple y «Todavía no tienes el nivel experto» si no;
 * 2. `<p class="bucle__aviso" role="note">` con `TEXTO_DEL_AVISO` de `src/aplicacion/pant/aviso.ts` (el aviso de que no da
 *    títulos), y debajo, solo si `nivel.otroAprobadoDesde` no es `undefined`, `<p>` «Otro examen final aprobado te dará el nivel desde
 *    el <fecha>.» con `fechaEnEspanol` (decisión del dueño, 07-12-2026);
 * 3. `<section class="bloque" aria-labelledby="titulo-convencion">` con `<h2 id="titulo-convencion">Cómo se define</h2>` y
 *    `<p>` «<n> exámenes finales aprobados, separados al menos <m> meses y con preguntas que no habías visto. Esta definición
 *    de nivel experto es una convención propuesta, no un estándar validado.» con `nivel.regla.examenesRequeridos` (n) y
 *    `nivel.regla.separacionMinimaMeses` (m), en cifras («1 mes» si m es 1);
 * 4. en la sección 1, si `nivel.examenesAprobados` no está vacío, tras el `<h2>`, `<ul class="lista">` con un `<li>` por examen,
 *    en su orden: `<span>` la fecha con `fechaEnEspanol` y `<span class="marca marca--hecho"><porcentaje> % · Aprobado</span>`
 *    (`porcentaje` de `ExamenAprobado`, con espacio duro antes del «%»), como la maqueta; sin lista si no hay ninguno.
 * Todo texto dinámico escapado con `escapar`.
 */
export function cuerpoDelNivelExperto(vista: VistaDelNivelExperto): string {
  const contenido = `${bloqueDelNivel(vista)}${avisoDeLosTitulos(vista.nivel)}${bloqueDeLaConvencion(vista.nivel.regla)}`;
  return marcoDelExamen('Nivel experto', SALIDA_A_HOY, contenido);
}
