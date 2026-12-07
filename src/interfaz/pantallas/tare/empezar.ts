import { fraseDeLaDuracion, resumenDelExamen } from '../../../aplicacion/pant/pantalla-examen.ts';
import type { ExamenPresentado } from '../../../aplicacion/tare/examen-final.ts';
import { escapar } from '../../render/documento.ts';
import { campoDelDominio, marcoDelExamen, rutaDelDominio } from './marco.ts';

// Las vistas de «Empezar el examen» (`docs/areas/TARE/maquetas/empezar-modelo-material.html`, `-modelo-internet`,
// `-sin-modelos`, `-no-cumple`; `tare-examen.ts` elige cuál sale). Marco: `marcoDelExamen`. El HTML y las clases son los de
// la maqueta: léela con `sed -n '/<main/,/<\/main>/p' <fichero>`.

const TITULO_DE_LA_VISTA = 'Examen final';
const SALIDA_A_HOY = { href: '/', etiqueta: 'Volver al dominio' };

type Modelo = ExamenPresentado['modelos'][number];

/** Un modelo de internet es el que trae universidad y no trae documento (el documento es del material). */
function esDeInternet(modelo: Modelo): boolean {
  return modelo.universidad !== undefined && modelo.documento === undefined;
}

/** La dirección va como enlace solo si es `http://` o `https://`: otro esquema (`javascript:`…) se queda en texto. */
function direccionDelModelo(direccion: string): string {
  const texto = escapar(direccion);
  const minuscula = direccion.toLowerCase();
  if (minuscula.startsWith('https://') || minuscula.startsWith('http://')) {
    return `<a href="${texto}">${texto}</a>`;
  }
  return `<span>${texto}</span>`;
}

/** El `<li>` de un modelo: del material (con `documento`), de internet (con `universidad`) o ninguno si no trae nada. */
function itemDelModelo(modelo: Modelo): string {
  if (modelo.documento !== undefined) {
    return `<li><span>${escapar(modelo.documento)}</span><span class="marca marca--cielo">Tu material</span></li>`;
  }
  if (modelo.universidad === undefined) {
    return '';
  }
  const direccion = modelo.direccion === undefined ? '' : direccionDelModelo(modelo.direccion);
  return (
    `<li><span class="pregunta__nombre"><span class="texto-suave">${escapar(modelo.universidad)}</span>` +
    `${direccion}</span></li>`
  );
}

/** Lo que dice la maqueta cuando ningún modelo está en el material. */
const AVISO_DE_INTERNET =
  '<p class="texto-suave">No hay ningún examen en tu material: son exámenes oficiales de grandes universidades que se han buscado en internet.</p>';

/** La sección con los modelos y la frase de la duración; vacía si no hay modelos (entonces la frase va en «El tiempo»). */
function bloqueDeLosModelos(examen: ExamenPresentado): string {
  const { modelos } = examen;
  if (modelos.length === 0) {
    return '';
  }
  const titulo = modelos.length === 1 ? 'Su modelo' : 'Sus modelos';
  const aviso = modelos.every(esDeInternet) ? AVISO_DE_INTERNET : '';
  return (
    `<section class="bloque" aria-labelledby="titulo-modelo"><h2 id="titulo-modelo">${titulo}</h2>${aviso}` +
    `<ul class="lista">${modelos.map(itemDelModelo).join('')}</ul>` +
    `<p>${escapar(fraseDeLaDuracion(examen.duracion))}</p></section>`
  );
}

/** La sección de las cifras del examen: el dominio, cuántas preguntas y cuántas de cada tipo. */
function bloqueDelExamen(dominio: string, examen: ExamenPresentado): string {
  const resumen = resumenDelExamen(examen);
  const cifra = (valor: number, nombre: string): string =>
    `<p class="cifra"><span class="cifra__valor">${String(valor)}</span><span class="cifra__nombre">${nombre}</span></p>`;
  return (
    `<section class="bloque bloque--cielo" aria-labelledby="titulo-examen"><h2 id="titulo-examen">${escapar(dominio)}</h2>` +
    `<p>${String(resumen.preguntas)} preguntas que cubren todos los objetivos.</p>` +
    `<div class="cifras">${cifra(resumen.cerradas, 'cerradas')}${cifra(resumen.abiertas, 'abiertas')}` +
    `${cifra(resumen.minutos, 'minutos')}</div></section>`
  );
}

/** «El tiempo»; sin modelos lleva antes la frase de la duración, que no tiene otra sección donde ir. */
function bloqueDelTiempo(examen: ExamenPresentado): string {
  const duracion = examen.modelos.length === 0 ? `<p>${escapar(fraseDeLaDuracion(examen.duracion))}</p>` : '';
  return (
    `<section class="bloque" aria-labelledby="titulo-tiempo"><h2 id="titulo-tiempo">El tiempo</h2>${duracion}` +
    '<p>El tiempo ya cuenta desde que pediste el examen, aunque salgas de la aplicación. ' +
    'Al acabarse, se entrega lo que haya.</p></section>'
  );
}

/**
 * La vista del examen que cumple, dentro de `marcoDelExamen('Examen final', …)`: la «×» vuelve a Hoy (`href` «/»)
 * con `etiqueta` «Volver al dominio». Contenido, como `empezar-modelo-material.html`:
 * 1. `<section class="bloque bloque--cielo" aria-labelledby="titulo-examen">` con `<h2 id="titulo-examen">` el `dominio`,
 *    `<p>` «<n> preguntas que cubren todos los objetivos.» y `<div class="cifras">` con tres `<p class="cifra">` (valor y
 *    nombre: «cerradas», «abiertas», «minutos»), todo de `resumenDelExamen` (`src/aplicacion/pant/pantalla-examen.ts`);
 * 2. con modelos (`examen.modelos` no vacío), `<section class="bloque" aria-labelledby="titulo-modelo">` con
 *    `<h2 id="titulo-modelo">` «Su modelo» (uno) o «Sus modelos» (varios) y `<ul class="lista">` con un `<li>` por modelo:
 *    con `documento`, `<span>documento</span><span class="marca marca--cielo">Tu material</span>`; con `universidad`,
 *    como `empezar-modelo-internet.html` (`<span class="pregunta__nombre">` con la universidad y, si hay `direccion`, su
 *    enlace; el enlace solo si empieza por `https://` o `http://`, si no va como texto) y, antes de la lista, el
 *    `<p class="texto-suave">` de esa maqueta si todos son de internet. Después, `<p>` con `fraseDeLaDuracion`;
 * 3. sin modelos (`examen.modelos` vacío), en vez de la sección anterior, la frase de la duración dentro de la sección
 *    siguiente;
 * 4. `<section class="bloque" aria-labelledby="titulo-tiempo">` con `<h2 id="titulo-tiempo">El tiempo</h2>` y `<p>` «El
 *    tiempo ya cuenta desde que pediste el examen, aunque salgas de la aplicación. Al acabarse, se entrega lo que haya.»
 *    (texto del dueño, 07-12-2026, no el de la maqueta);
 * 5. `<a class="boton boton--ancho" href="/examen?dominio=<d>&n=1">Empezar el examen</a>` (dominio con `encodeURIComponent`
 *    y el `href` escapado).
 * PENDIENTE(tare-datos-pantallas): de un modelo de internet la maqueta enseña también el título del examen; `modelos` no lo
 * trae, y no se inventa.
 */
export function cuerpoDeEmpezar(dominio: string, examen: ExamenPresentado): string {
  // La dirección del botón lleva `&`: se escapa entera (`&amp;`) por ir dentro de un atributo.
  const empezar = escapar(`${rutaDelDominio('/examen', dominio)}&n=1`);
  const contenido =
    `${bloqueDelExamen(dominio, examen)}${bloqueDeLosModelos(examen)}${bloqueDelTiempo(examen)}` +
    `<a class="boton boton--ancho" href="${empezar}">Empezar el examen</a>`;
  return marcoDelExamen(TITULO_DE_LA_VISTA, SALIDA_A_HOY, contenido);
}

/** El formulario de «Pedirlo otra vez»: vuelve a `/examen/empezar` con el dominio. `clases` es la del botón. */
function formularioDePedirOtraVez(dominio: string, clases: string): string {
  return (
    `<form method="post" action="/examen/empezar">${campoDelDominio(dominio)}` +
    `<button type="submit" class="${clases}">Pedirlo otra vez</button></form>`
  );
}

/** La sección «El examen no se presenta», con una línea por falta (si no hay faltas, sin la lista ni su frase). */
function bloqueDeLasFaltas(vista: VistaDeNoCumple): string {
  const lista =
    vista.faltas.length === 0
      ? ''
      : '<p>El examen que ha escrito la IA no cumple lo que se puede comprobar. Le falta esto:</p>' +
        `<ul class="lista">${vista.faltas.map((falta) => `<li>${escapar(falta)}</li>`).join('')}</ul>`;
  return (
    '<section class="bloque bloque--melocoton" role="status" aria-labelledby="titulo-no-cumple">' +
    `<h2 id="titulo-no-cumple">El examen no se presenta</h2>${lista}` +
    `${formularioDePedirOtraVez(vista.dominio, 'boton boton--ancho')}</section>`
  );
}

/** La sección «No hay examen todavía»: sin modelos se ofrece subir uno al material, o pedirlo otra vez. */
function bloqueDeSinModelos(dominio: string): string {
  return (
    '<section class="bloque bloque--melocoton" role="status" aria-labelledby="titulo-sin-modelos">' +
    '<h2 id="titulo-sin-modelos">No hay examen todavía</h2>' +
    '<p>No se han encontrado exámenes de modelo. Puedes subir uno al material.</p>' +
    '<a class="boton boton--ancho" href="/material">Subir un examen al material</a>' +
    `${formularioDePedirOtraVez(dominio, 'boton boton--secundario boton--ancho')}</section>`
  );
}

/** Lo que enseña la vista del examen que no se presenta. */
export interface VistaDeNoCumple {
  readonly dominio: string;
  /** Una línea por falta (`textoDeLaFalta` de `src/aplicacion/pant/pantalla-examen.ts`), sin escapar. */
  readonly faltas: readonly string[];
  /** Lo que ofrece `empezarExamenFinal`: pedirlo otra vez o, sin modelos, subir un examen al material. */
  readonly ofrece: 'pedirlo_otra_vez' | 'subir_examen_al_material';
}

/**
 * La vista del examen que no se presenta, como `empezar-no-cumple.html` y `empezar-sin-modelos.html`. Cabecera como la de
 * `cuerpoDeEmpezar`. Con `pedirlo_otra_vez`: `<section class="bloque bloque--melocoton" role="status"
 * aria-labelledby="titulo-no-cumple">` con `<h2 id="titulo-no-cumple">El examen no se presenta</h2>`, el `<p>` «El examen que
 * ha escrito la IA no cumple lo que se puede comprobar. Le falta esto:», `<ul class="lista">` con un `<li>` por falta
 * (escapada) y el botón «Pedirlo otra vez»: `<form method="post" action="/examen/empezar">` con `campoDelDominio` y
 * `<button type="submit" class="boton boton--ancho">Pedirlo otra vez</button>`. Con `subir_examen_al_material`: la sección de
 * `empezar-sin-modelos.html` (`titulo-sin-modelos`, «No hay examen todavía», «No se han encontrado exámenes de modelo. Puedes
 * subir uno al material.»), el enlace `<a class="boton boton--ancho" href="/material">Subir un examen al material</a>` y el
 * formulario de «Pedirlo otra vez» con `boton--secundario boton--ancho`. Sin faltas, no sale la lista ni su `<p>`.
 * PENDIENTE(tare-datos-pantallas): las líneas llevarán el número y la fecha («Tiene 6 preguntas abiertas, y debería tener
 * entre 3 y 5») cuando la falta los traiga; hoy salen sin ellos.
 */
export function cuerpoDeNoCumple(vista: VistaDeNoCumple): string {
  const bloque = vista.ofrece === 'pedirlo_otra_vez' ? bloqueDeLasFaltas(vista) : bloqueDeSinModelos(vista.dominio);
  return marcoDelExamen(TITULO_DE_LA_VISTA, SALIDA_A_HOY, bloque);
}
