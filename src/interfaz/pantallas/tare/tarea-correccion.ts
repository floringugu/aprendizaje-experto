import type { CorreccionDeTarea, CriterioDeTareaCorregido, TareaPresentada } from '../../../aplicacion/tare/tareas.ts';
import { escapar } from '../../render/documento.ts';
import { marcoDelExamen, rutaDelDominio } from './marco.ts';

// La vista de la corrección de una tarea, un criterio por ficha (`docs/areas/TARE/maquetas/practica/correccion-criterio-1.html` a
// `-4`), con las fichas de AYUD (`fichas__*`, `article.ficha`) tal cual, como `./correccion.ts` hace con el examen. La elige
// `tare-tarea-correccion.ts`. Sin nota en conjunto (TARE-1.10).

const RUTA_DE_LA_CORRECCION = '/tarea/correccion';
const RUTA_DE_LAS_TAREAS = '/tareas';

/** Lo que enseña la vista. */
export interface VistaDeCorreccionDeTarea {
  readonly dominio: string;
  /** La tarea, de donde salen su enunciado y su rúbrica (para el número del nivel más alto de cada criterio). */
  readonly tarea: TareaPresentada;
  /** El trabajo entregado; sin él (un reinicio lo borró), la sección no lleva la cita «Tu trabajo». */
  readonly trabajo?: string;
  /** La corrección, con al menos un criterio. */
  readonly correccion: CorreccionDeTarea;
  /** El criterio que se ve, de 1 al total; lo que no es entero va al primero y lo que se pasa del rango, al borde. */
  readonly criterio: number;
}

/** `/tarea/correccion?dominio=<d>&tarea=<id>&criterio=<k>`, sin escapar para HTML; `dominio` y `tarea` con `encodeURIComponent`. */
export function rutaDeLaCorreccionDeTarea(dominio: string, tarea: string, criterio: number): string {
  // El `id` de la tarea y el dominio pueden traer `&`, `#` o espacios: codificados no rompen la consulta.
  return `${rutaDelDominio(RUTA_DE_LA_CORRECCION, dominio)}&tarea=${encodeURIComponent(tarea)}&criterio=${String(criterio)}`;
}

/** El criterio que se ve: de 1 a `total`; lo que no es un entero va al primero, y lo que se pasa del rango, al borde. */
function criterioAcotado(criterio: number, total: number): number {
  return Number.isInteger(criterio) ? Math.min(Math.max(criterio, 1), total) : 1;
}

/** Un botón o enlace con su `href` ya escapado para el atributo. */
function enlace(clases: string, ruta: string, texto: string): string {
  const href = escapar(ruta);
  return `<a class="${clases}" href="${href}">${texto}</a>`;
}

/** La sección con el dominio y la tarea, su enunciado y, si lo hay, el trabajo entregado. */
function bloqueDeLaTarea(vista: VistaDeCorreccionDeTarea): string {
  const trabajo =
    vista.trabajo === undefined
      ? ''
      : `<blockquote class="cita cita--respuesta"><p>Tu trabajo</p><p>${escapar(vista.trabajo)}</p></blockquote>`;
  return (
    '<section class="bloque" aria-labelledby="titulo-tarea">' +
    `<p class="etiqueta texto-suave" id="titulo-tarea">${escapar(vista.dominio)} · tarea ${escapar(vista.tarea.tarea)}</p>` +
    `<p>${escapar(vista.tarea.enunciado)}</p>${trabajo}</section>`
  );
}

/** Un dato de la ficha: su nombre, la marca si la hay (ya escrita) y el texto. */
function datoDeLaFicha(nombre: string, marca: string, texto: string): string {
  return (
    '<div class="cambio"><div class="dato">' +
    `<p class="dato__nombre">${nombre}</p>${marca}<p>${escapar(texto)}</p></div></div>`
  );
}

/** La marca de un nivel: `<p><span class="marca[ marca--hecho]">Nivel <n></span></p>`; sin número, no hay marca. */
function marcaDelNivel(nivel: number | undefined, clase: string): string {
  if (nivel === undefined) {
    return '';
  }
  return `<p><span class="${clase}">Nivel ${String(nivel)}</span></p>`;
}

/** El número del nivel de mayor número del criterio en la rúbrica de la tarea; `undefined` si no se encuentra. */
function nivelMasAlto(tarea: TareaPresentada, nombre: string): number | undefined {
  const niveles = tarea.rubrica.find(({ criterio }) => criterio === nombre)?.niveles ?? [];
  // Sin niveles no hay máximo: `Math.max()` daría `-Infinity`.
  return niveles.length === 0 ? undefined : Math.max(...niveles.map(({ nivel }) => nivel));
}

/** La ficha de un criterio con nota dudosa: sin nivel de la persona y sin «Por qué» (TARE-1.8). */
function contenidoDudoso(criterio: CriterioDeTareaCorregido): string {
  return (
    '<p><span class="marca marca--aviso">Nota dudosa</span></p>' +
    '<p>La IA corrigió este criterio tres veces y sus notas se separan más de un nivel, así que no te enseña ningún nivel.</p>' +
    datoDeLaFicha('Lo que pide el nivel más alto', '', criterio.descriptorNivelMaximo)
  );
}

/** La ficha de un criterio con nivel: «Tu nivel», «El nivel más alto» y «Por qué». */
function contenidoConNivel(criterio: CriterioDeTareaCorregido, maximo: number | undefined): string {
  return (
    datoDeLaFicha('Tu nivel', marcaDelNivel(criterio.nivel, 'marca'), criterio.descriptorNivel ?? '') +
    datoDeLaFicha('El nivel más alto', marcaDelNivel(maximo, 'marca marca--hecho'), criterio.descriptorNivelMaximo) +
    datoDeLaFicha('Por qué', '', criterio.justificacion ?? '')
  );
}

/** La ficha de un criterio: su texto y, según sea dudoso o no, sus datos. */
function fichaDelCriterio(
  vista: VistaDeCorreccionDeTarea,
  criterio: CriterioDeTareaCorregido,
  posicion: string,
): string {
  const cuerpo = criterio.notaDudosa
    ? contenidoDudoso(criterio)
    : contenidoConNivel(criterio, nivelMasAlto(vista.tarea, criterio.criterio));
  return (
    `<article class="ficha" aria-label="${escapar(posicion)}">` +
    `<p class="etiqueta texto-suave">${escapar(posicion)}</p>` +
    `<p class="ficha__texto">${escapar(criterio.criterio)}</p>${cuerpo}</article>`
  );
}

/** La barra de progreso: un segmento por criterio, llenos hasta el que se ve. */
function progresoDeLosCriterios(visto: number, total: number): string {
  const lleno = '<li class="fichas__segmento fichas__segmento--lleno"></li>'.repeat(visto);
  const vacio = '<li class="fichas__segmento"></li>'.repeat(total - visto);
  return `<ol class="fichas__progreso" aria-hidden="true">${lleno}${vacio}</ol>`;
}

/** La respuesta de referencia; vacía, no hay sección. */
function bloqueDeLaReferencia(referencia: string): string {
  if (referencia === '') {
    return '';
  }
  return (
    '<section class="bloque bloque--cielo" aria-labelledby="titulo-referencia">' +
    '<h2 id="titulo-referencia">La respuesta de referencia</h2>' +
    `<blockquote class="cita cita--respuesta"><p>${escapar(referencia)}</p></blockquote></section>`
  );
}

/** Lo que va en el último criterio en lugar de «Siguiente»: la referencia y la aclaración de que no hay nota. */
function bloqueFinal(vista: VistaDeCorreccionDeTarea): string {
  const tareas = enlace(
    'boton boton--ancho',
    rutaDelDominio(RUTA_DE_LAS_TAREAS, vista.dominio),
    'Ver las tareas practicadas',
  );
  return (
    '<div class="fichas__final">' +
    bloqueDeLaReferencia(vista.correccion.respuestaDeReferencia) +
    '<section class="bloque" aria-labelledby="titulo-sin-nota">' +
    `<h2 id="titulo-sin-nota">La tarea ${escapar(vista.tarea.tarea)}</h2>` +
    '<p>La corrección no tiene una nota en conjunto: es una ayuda para mejorar. No cuenta para tu dominio, tu ayuda ni tu fase.</p>' +
    `${tareas}</section></div>`
  );
}

/** El pie de las fichas: «Anterior» salvo en el primer criterio y «Siguiente» o, en el último, el bloque final. */
function pieDeLasFichas(vista: VistaDeCorreccionDeTarea, visto: number): string {
  const total = vista.correccion.criterios.length;
  const ir = (criterio: number): string => rutaDeLaCorreccionDeTarea(vista.dominio, vista.tarea.tarea, criterio);
  const anterior = visto > 1 ? enlace('boton boton--secundario', ir(visto - 1), 'Anterior') : '';
  const siguiente = visto < total ? enlace('boton', ir(visto + 1), 'Siguiente') : bloqueFinal(vista);
  return `<div class="fichas__pie">${anterior}${siguiente}</div>`;
}

/** Las fichas: la barra de progreso, el criterio que se ve y el pie. */
function seccionDeLasFichas(vista: VistaDeCorreccionDeTarea, visto: number): string {
  const criterios = vista.correccion.criterios;
  const criterio = criterios[visto - 1];
  // `criterioAcotado` deja `visto` entre 1 y el total, y la corrección trae al menos un criterio.
  if (criterio === undefined) {
    return '';
  }
  const posicion = `Criterio ${String(visto)} de ${String(criterios.length)}`;
  return (
    '<section class="fichas" aria-label="Corrección por criterios">' +
    progresoDeLosCriterios(visto, criterios.length) +
    `<div class="fichas__pila" aria-live="polite">${fichaDelCriterio(vista, criterio, posicion)}</div>` +
    `${pieDeLasFichas(vista, visto)}</section>`
  );
}

/**
 * La vista, dentro de `marcoDelExamen('Corrección de la <id>', { href: '/tareas?dominio=<d>', etiqueta: 'Volver a las tareas' }, …)`
 * (`./marco.ts`). Contenido, como las maquetas:
 * 1. `<section class="bloque" aria-labelledby="titulo-tarea">` con `<p class="etiqueta texto-suave" id="titulo-tarea"><dominio> ·
 *    tarea <id></p>`, `<p>` el enunciado y, si hay `trabajo`, `<blockquote class="cita cita--respuesta"><p>Tu trabajo</p><p>` el
 *    trabajo `</p></blockquote>`;
 * 2. `<p class="bucle__aviso" role="note">La nota de la IA puede tener errores.</p>`;
 * 3. `<section class="fichas" aria-label="Corrección por criterios">` con `<ol class="fichas__progreso" aria-hidden="true">` (un
 *    segmento por criterio, llenos hasta el que se ve), `<div class="fichas__pila" aria-live="polite">` con el `<article class="ficha"
 *    aria-label="Criterio k de n">` del criterio: `<p class="etiqueta texto-suave">Criterio k de n</p>`, `<p class="ficha__texto">` el
 *    criterio y tres `<div class="cambio"><div class="dato">` con `<p class="dato__nombre">`: «Tu nivel» (`<p><span class="marca">Nivel
 *    <n></span></p>` y `<p>` el `descriptorNivel`), «El nivel más alto» (`<span class="marca marca--hecho">Nivel <máximo></span>`,
 *    con el número del nivel de mayor número del criterio en `tarea.rubrica` (el de igual nombre; si no se encuentra, sin marca), y el
 *    `descriptorNivelMaximo`) y «Por qué» (`justificacion`). Sin «Para acertar basta el nivel N»: una tarea no lo tiene. Si el nivel
 *    de la persona es el más alto, se repite en «El nivel más alto» (la marca con el mismo número);
 *    un criterio `notaDudosa` (maqueta `correccion-criterio-2-dudosa.html`) lleva en la ficha `<p><span class="marca
 *    marca--aviso">Nota dudosa</span></p>`, `<p>La IA corrigió este criterio tres veces y sus notas se separan más de un nivel, así
 *    que no te enseña ningún nivel.</p>` y un solo dato, «Lo que pide el nivel más alto» con el `descriptorNivelMaximo`, sin marca; sin
 *    «Tu nivel», sin «Por qué»;
 *    el pie `<div class="fichas__pie">`: «Anterior» (`<a class="boton boton--secundario" href=…&criterio=<k-1>>`) salvo en el primero;
 *    «Siguiente» (`<a class="boton" …>`) salvo en el último; en el último, en su lugar, `<div class="fichas__final">` con, si
 *    `respuestaDeReferencia` no está vacía, `<section class="bloque bloque--cielo" aria-labelledby="titulo-referencia"><h2
 *    id="titulo-referencia">La respuesta de referencia</h2><blockquote class="cita cita--respuesta"><p>` la referencia `</p></blockquote></section>`
 *    y `<section class="bloque" aria-labelledby="titulo-sin-nota"><h2 id="titulo-sin-nota">La tarea <id></h2><p>La corrección no tiene
 *    una nota en conjunto: es una ayuda para mejorar. No cuenta para tu dominio, tu ayuda ni tu fase.</p><a class="boton boton--ancho"
 *    href="/tareas?dominio=<d>">Ver las tareas practicadas</a></section>`.
 * Todo texto dinámico escapado con `escapar`; los `href`, escapados.
 */
export function cuerpoDeCorreccionDeTarea(vista: VistaDeCorreccionDeTarea): string {
  const criterios = vista.correccion.criterios;
  const visto = criterioAcotado(vista.criterio, criterios.length);
  const contenido =
    bloqueDeLaTarea(vista) +
    '<p class="bucle__aviso" role="note">La nota de la IA puede tener errores.</p>' +
    seccionDeLasFichas(vista, visto);
  const salida = { href: rutaDelDominio(RUTA_DE_LAS_TAREAS, vista.dominio), etiqueta: 'Volver a las tareas' };
  return marcoDelExamen(`Corrección de la ${vista.tarea.tarea}`, salida, contenido);
}
