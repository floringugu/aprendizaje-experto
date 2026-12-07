import { TEXTO_DEL_AVISO } from '../../../aplicacion/pant/aviso.ts';
import type { NivelExperto } from '../../../aplicacion/tare/tareas.ts';
import { escapar } from '../../render/documento.ts';
import { marcoDelExamen } from './marco.ts';

// La vista «Nivel experto» (`docs/areas/TARE/maquetas/nivel-experto.html`): lo da el examen final aprobado (TARE-3), con el
// aviso de que la aplicación no da títulos (PANT-9). `tare-nivel-experto.ts` la elige con `evaluarNivelExperto`.

const SALIDA_A_HOY = { href: '/', etiqueta: 'Volver al dominio' };

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

/** AAAA-MM-DD: cuatro cifras de año, dos de mes y dos de día. */
const FECHA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/u;

/** Lo que enseña la vista. */
export interface VistaDelNivelExperto {
  readonly dominio: string;
  readonly nivel: NivelExperto;
}

/** Los días de un mes (`mes` de 1 a 12): el día 0 del mes siguiente es el último de este, y en UTC no hay horario de verano. */
function diasDelMes(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

/** «15 de enero de 2026» a partir de «2026-01-15» (AAAA-MM-DD, sin hora local: la fecha es la UTC que da el dominio). */
export function fechaEnEspanol(fecha: string): string {
  const partes = FECHA_ISO.exec(fecha);
  if (partes === null) {
    return fecha;
  }
  // El patrón tiene tres grupos, pero el tipo de TypeScript no lo sabe: los valores por defecto no se usan.
  const [, anio = '', mes = '', dia = ''] = partes;
  const nombreDelMes = MESES[Number(mes) - 1] as string | undefined;
  const numeroDeDia = Number(dia);
  // Un mes o un día que no existen (2026-13-01, 2026-02-30) no son una fecha: vuelve la cadena tal cual.
  if (nombreDelMes === undefined || numeroDeDia < 1 || numeroDeDia > diasDelMes(Number(anio), Number(mes))) {
    return fecha;
  }
  return `${String(numeroDeDia)} de ${nombreDelMes} de ${anio}`;
}

/** La sección con el dominio y el titular: menta y afirmativo si cumple la definición, neutro y negativo si no. */
function bloqueDelNivel(vista: VistaDelNivelExperto): string {
  const cumple = vista.nivel.cumpleDefinicionOperativa;
  const clases = cumple ? 'bloque bloque--menta' : 'bloque';
  const titular = cumple ? 'Nivel experto según los exámenes finales de la app' : 'Todavía no tienes el nivel experto';
  // PENDIENTE(tare-datos-pantallas): aquí irá la lista de exámenes aprobados con su fecha y su porcentaje.
  return (
    `<section class="${clases}" aria-labelledby="titulo-nivel">` +
    `<p class="etiqueta texto-suave">${escapar(vista.dominio)}</p><h2 id="titulo-nivel">${titular}</h2></section>`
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

/** La sección «Cómo se define», sin cifras: `NivelExperto` no las trae. */
function bloqueDeLaConvencion(): string {
  // PENDIENTE(tare-datos-pantallas): aquí irán las cifras de la definición («separados al menos 3 meses»).
  return (
    '<section class="bloque" aria-labelledby="titulo-convencion"><h2 id="titulo-convencion">Cómo se define</h2>' +
    '<p>Dos exámenes finales aprobados, con preguntas que no habías visto. Esta definición de nivel experto es una ' +
    'convención propuesta, no un estándar validado.</p></section>'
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
 *    `<p>` «Dos exámenes finales aprobados, con preguntas que no habías visto. Esta definición de nivel experto es una convención
 *    propuesta, no un estándar validado.» (sin cifras).
 * Todo texto dinámico escapado con `escapar`.
 * PENDIENTE(tare-datos-pantallas): sin la lista de exámenes aprobados con su fecha y su porcentaje, y sin las cifras de la
 * definición («separados al menos 3 meses»): `NivelExperto` no las trae.
 */
export function cuerpoDelNivelExperto(vista: VistaDelNivelExperto): string {
  const contenido = `${bloqueDelNivel(vista)}${avisoDeLosTitulos(vista.nivel)}${bloqueDeLaConvencion()}`;
  return marcoDelExamen('Nivel experto', SALIDA_A_HOY, contenido);
}
