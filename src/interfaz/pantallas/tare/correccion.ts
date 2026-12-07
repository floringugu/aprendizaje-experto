import { filasDeLasPreguntas, type FilaDePregunta } from '../../../aplicacion/pant/pantalla-examen.ts';
import type { CorreccionDelExamen, ResultadoDelExamen } from '../../../aplicacion/tare/examen-final.ts';
import { escapar } from '../../render/documento.ts';
import { marcoDelExamen, rutaDelDominio } from './marco.ts';

// La vista de la corrección de una pregunta abierta, un criterio por ficha (`docs/areas/TARE/maquetas/correccion-criterio-1.html`,
// `-2` y `correccion-dudosa.html`), con las fichas de AYUD (`fichas__*`, `article.ficha`) tal cual. `tare-examen-resultado.ts` la elige.

const RUTA_DEL_RESULTADO = '/examen/resultado';
const RUTA_DE_LA_CORRECCION = '/examen/correccion';
const NOTA_DUDOSA = 'Nota dudosa: no cuenta para el aprobado';

/** Un criterio de la corrección, como lo trae la API. */
type CriterioCorregido = CorreccionDelExamen['criterios'][number];

/** Lo que enseña la vista. */
export interface VistaDeCorreccion {
  readonly dominio: string;
  /** El resultado del examen, de donde salen la etiqueta («P4»), el objetivo y el resultado de la pregunta. */
  readonly resultado: ResultadoDelExamen;
  /** El `id` de la pregunta (existe en `resultado.preguntas`). */
  readonly pregunta: string;
  /** Con `enunciado` y `respuesta` (sin la propiedad si no la respondió) y, por criterio, `nivelQueBasta` si lo tiene. */
  readonly correccion: CorreccionDelExamen;
  /** El criterio que se ve, de 1 a `correccion.criterios.length`; fuera de rango se lleva al primero o al último. */
  readonly criterio: number;
}

/**
 * La dirección de la corrección de una pregunta en un criterio: `/examen/correccion?dominio=<d>&pregunta=<id>&criterio=<k>`,
 * sin escapar para HTML (quien la pone en un `href` la pasa por `escapar`). `dominio` y `pregunta` van con `encodeURIComponent`.
 */
export function rutaDeLaCorreccion(dominio: string, pregunta: string, criterio: number): string {
  // El `id` de la pregunta y el dominio pueden traer `&`, `#` o espacios: codificados no rompen la consulta.
  return `${rutaDelDominio(RUTA_DE_LA_CORRECCION, dominio)}&pregunta=${encodeURIComponent(pregunta)}&criterio=${String(criterio)}`;
}

/** El `href` escapado de un enlace. */
function enlace(clases: string, ruta: string, texto: string): string {
  return `<a class="${clases}" href="${escapar(ruta)}">${texto}</a>`;
}

/** El criterio que se ve: de 1 a `total`; lo que no es un entero va al primero, y lo que se pasa del rango, al borde. */
function criterioAcotado(criterio: number, total: number): number {
  if (!Number.isInteger(criterio)) {
    return 1;
  }
  return Math.min(Math.max(criterio, 1), total);
}

/** La sección que avisa de la nota dudosa (arriba del todo). */
function bloqueDeLaNotaDudosa(): string {
  return (
    '<section class="bloque bloque--limon" aria-labelledby="titulo-dudosa">' +
    `<h2 id="titulo-dudosa">${NOTA_DUDOSA}</h2>` +
    '<p>La IA corrigió esta pregunta tres veces y en un criterio sus notas se separan más de un nivel. ' +
    'No cuenta ni como acertada ni como fallada.</p></section>'
  );
}

/** Lo que contestó la persona; sin respuesta (la propiedad no existe), no hay cita. */
function citaDeLaRespuesta(respuesta: string | undefined): string {
  if (respuesta === undefined) {
    return '';
  }
  return `<blockquote class="cita cita--respuesta"><p>Tu respuesta</p><p>${escapar(respuesta)}</p></blockquote>`;
}

/** La sección con la etiqueta y el objetivo de la pregunta, su enunciado y la respuesta de la persona. */
function bloqueDeLaPregunta(fila: FilaDePregunta, correccion: CorreccionDelExamen): string {
  return (
    '<section class="bloque" aria-labelledby="titulo-pregunta">' +
    `<p class="etiqueta texto-suave" id="titulo-pregunta">${escapar(fila.etiqueta)} · ${escapar(fila.objetivo)} · abierta</p>` +
    `<p class="enunciado">${escapar(correccion.enunciado)}</p>${citaDeLaRespuesta(correccion.respuesta)}</section>`
  );
}

/** Un dato de la ficha: su nombre y, si lo hay, la marca, y el texto. */
function datoDeLaFicha(nombre: string, marca: string, texto: string): string {
  return (
    '<div class="cambio"><div class="dato">' +
    `<p class="dato__nombre">${nombre}</p>${marca}<p>${escapar(texto)}</p></div></div>`
  );
}

/** La marca del nivel del criterio: verde si llega al nivel que basta, roja si no, y sin color si el criterio no lo tiene. */
function marcaDelNivel(criterio: CriterioCorregido): string {
  const { nivel, nivelQueBasta } = criterio;
  const color = nivelQueBasta === undefined ? '' : ` marca--${nivel >= nivelQueBasta ? 'hecho' : 'fallo'}`;
  return `<p><span class="marca${color}">Nivel ${String(nivel)}</span></p>`;
}

/** La línea que dice el nivel que basta en el criterio; sin `nivelQueBasta`, nada (no se inventa). */
function lineaDelNivelQueBasta(criterio: CriterioCorregido): string {
  if (criterio.nivelQueBasta === undefined) {
    return '';
  }
  return `<p class="texto-suave">Para acertar esta pregunta basta el nivel ${String(criterio.nivelQueBasta)} en este criterio.</p>`;
}

/** La ficha de un criterio: su texto, la nota dudosa si la hay, los tres datos y el nivel que basta. */
function fichaDelCriterio(criterio: CriterioCorregido, posicion: string, notaDudosa: boolean): string {
  const aviso = notaDudosa ? `<p><span class="marca marca--aviso">${NOTA_DUDOSA}</span></p>` : '';
  const nombreDelNivel = notaDudosa ? 'Nivel que quedó (la nota del medio)' : 'Tu nivel';
  return (
    `<article class="ficha" aria-label="${escapar(posicion)}">` +
    `<p class="etiqueta texto-suave">${escapar(posicion)}</p>` +
    `<p class="ficha__texto">${escapar(criterio.criterio)}</p>${aviso}` +
    datoDeLaFicha(nombreDelNivel, marcaDelNivel(criterio), criterio.descriptorNivel) +
    // El número del nivel más alto no viene en la API: sale solo su descriptor, sin marca.
    datoDeLaFicha('El nivel más alto', '', criterio.descriptorNivelMaximo) +
    datoDeLaFicha('Por qué', '', criterio.justificacion) +
    `${lineaDelNivelQueBasta(criterio)}</article>`
  );
}

/** La barra de progreso: un segmento por criterio, llenos hasta el que se ve. */
function progresoDeLosCriterios(visto: number, total: number): string {
  const segmentos = Array.from(
    { length: total },
    (_, indice) => `<li class="fichas__segmento${indice < visto ? ' fichas__segmento--lleno' : ''}"></li>`,
  );
  return `<ol class="fichas__progreso" aria-hidden="true">${segmentos.join('')}</ol>`;
}

/** El color del bloque final: limón si la nota es dudosa; si no, menta si la pregunta está acertada y melocotón si no. */
function colorDelBloqueFinal(fila: FilaDePregunta, notaDudosa: boolean): string {
  if (notaDudosa) {
    return 'limon';
  }
  return fila.marca.clase === 'hecho' ? 'menta' : 'melocoton';
}

/**
 * El motivo de una pregunta fallada: el primer criterio que no llega al nivel que basta. Sin ese criterio, o si la
 * pregunta no está fallada o es dudosa, no hay motivo (no se inventa).
 */
function motivoDeLaFalla(vista: VistaDeCorreccion, fila: FilaDePregunta): string {
  if (fila.marca.clase !== 'fallo' || vista.correccion.notaDudosa) {
    return '';
  }
  const corto = vista.correccion.criterios.find(
    ({ nivel, nivelQueBasta }) => nivelQueBasta !== undefined && nivelQueBasta > nivel,
  );
  if (corto?.nivelQueBasta === undefined) {
    return '';
  }
  return (
    `<p>Está fallada porque en «${escapar(corto.criterio)}» tu nivel es el ${String(corto.nivel)} y basta el ${String(corto.nivelQueBasta)}. ` +
    'Un criterio que no llega al nivel que basta ya la falla.</p>'
  );
}

/** El bloque del último criterio: la marca de la pregunta, por qué está fallada y la vuelta al resultado. */
function bloqueFinal(vista: VistaDeCorreccion, fila: FilaDePregunta): string {
  const color = colorDelBloqueFinal(fila, vista.correccion.notaDudosa);
  return (
    '<div class="fichas__final">' +
    `<section class="bloque bloque--${color}" aria-labelledby="titulo-resultado">` +
    `<div class="fila"><h2 id="titulo-resultado">La ${escapar(fila.etiqueta)}</h2>` +
    `<span class="marca marca--${fila.marca.clase}">${escapar(fila.marca.texto)}</span></div>` +
    `${motivoDeLaFalla(vista, fila)}${volverAlResultado(vista.dominio)}</section></div>`
  );
}

/** El botón ancho que vuelve al resultado. */
function volverAlResultado(dominio: string): string {
  return enlace('boton boton--ancho', rutaDelDominio(RUTA_DEL_RESULTADO, dominio), 'Volver al resultado');
}

/** El pie de las fichas: «Anterior» salvo en el primer criterio y «Siguiente» o, en el último, el bloque final. */
function pieDeLasFichas(vista: VistaDeCorreccion, fila: FilaDePregunta, visto: number): string {
  const total = vista.correccion.criterios.length;
  const ir = (criterio: number): string => rutaDeLaCorreccion(vista.dominio, vista.pregunta, criterio);
  const anterior = visto > 1 ? enlace('boton boton--secundario', ir(visto - 1), 'Anterior') : '';
  const siguiente = visto < total ? enlace('boton', ir(visto + 1), 'Siguiente') : bloqueFinal(vista, fila);
  return `<div class="fichas__pie">${anterior}${siguiente}</div>`;
}

/** Las fichas: la barra de progreso, el criterio que se ve y el pie. */
function seccionDeLasFichas(vista: VistaDeCorreccion, fila: FilaDePregunta): string {
  const criterios = vista.correccion.criterios;
  const visto = criterioAcotado(vista.criterio, criterios.length);
  const posicion = `Criterio ${String(visto)} de ${String(criterios.length)}`;
  const criterio = criterios[visto - 1];
  // `criterioAcotado` deja `visto` entre 1 y el total, y con `criterios` no vacío siempre hay criterio.
  if (criterio === undefined) {
    return '';
  }
  return (
    '<section class="fichas" aria-label="Corrección por criterios">' +
    progresoDeLosCriterios(visto, criterios.length) +
    `<div class="fichas__pila" aria-live="polite">${fichaDelCriterio(criterio, posicion, vista.correccion.notaDudosa)}</div>` +
    `${pieDeLasFichas(vista, fila, visto)}</section>`
  );
}

/** Lo que va en lugar de las fichas si la pregunta espera a la IA o no trae criterios. */
function seccionCorrigiendo(dominio: string): string {
  return `<p role="status">Corrigiendo…</p>${volverAlResultado(dominio)}`;
}

/** La fila de la pregunta en el resultado: de ahí salen su etiqueta, su objetivo y su marca. */
function filaDeLaPregunta(vista: VistaDeCorreccion): FilaDePregunta {
  const fila = filasDeLasPreguntas(vista.resultado).find((candidata) => candidata.id === vista.pregunta);
  if (fila === undefined) {
    // Quien llama ya comprobó que la pregunta es del examen (`posicionDeLaPregunta`): esto es un error de programa.
    throw new Error(`La pregunta ${vista.pregunta} no está en el resultado del examen.`);
  }
  return fila;
}

/**
 * La vista, dentro de `marcoDelExamen('Corrección de la <etiqueta>', …)` con la «×» a `/examen/resultado?dominio=<d>` y
 * `etiqueta` «Volver al resultado». Contenido, como las maquetas:
 * 1. con `notaDudosa`, `<section class="bloque bloque--limon" aria-labelledby="titulo-dudosa">` con `<h2 id="titulo-dudosa">Nota
 *    dudosa: no cuenta para el aprobado</h2>` y `<p>` «La IA corrigió esta pregunta tres veces y en un criterio sus notas se
 *    separan más de un nivel. No cuenta ni como acertada ni como fallada.»;
 * 2. `<section class="bloque" aria-labelledby="titulo-pregunta">` con `<p class="etiqueta texto-suave" id="titulo-pregunta">`
 *    «<etiqueta> · <objetivo> · abierta»;
 * 3. `<p class="bucle__aviso" role="note">La nota de la IA puede tener errores.</p>`;
 * 4. `<section class="fichas" aria-label="Corrección por criterios">` con `<ol class="fichas__progreso" aria-hidden="true">` (un
 *    segmento por criterio, llenos hasta el que se ve), dentro de `<div class="fichas__pila" aria-live="polite">` el
 *    `<article class="ficha" aria-label="Criterio k de n">` con `<p class="etiqueta texto-suave">Criterio k de n</p>`,
 *    `<p class="ficha__texto">` el criterio, y tres `<div class="cambio"><div class="dato">` con `<p class="dato__nombre">`:
 *    «Tu nivel» (`<p><span class="marca">Nivel <n></span></p>` y `<p>` el `descriptorNivel`), «El nivel más alto» (`<span
 *    class="marca marca--hecho">Nivel <máximo></span>` y el `descriptorNivelMaximo`; el número del máximo no viene: sale
 *    solo el descriptor, sin marca) y «Por qué» (la `justificacion`). Con `notaDudosa`, la ficha lleva
 *    `<p><span class="marca marca--aviso">Nota dudosa: no cuenta para el aprobado</span></p>` bajo el criterio y el primer dato se
 *    llama «Nivel que quedó (la nota del medio)»;
 * 5. el pie `<div class="fichas__pie">`: «Anterior» (`<a class="boton boton--secundario" href="/examen/correccion?dominio=<d>&pregunta=<id>&criterio=<k-1>">`)
 *    salvo en el primer criterio; «Siguiente» (`<a class="boton" …&criterio=<k+1>>`) salvo en el último; en el último, en su
 *    lugar, `<div class="fichas__final">` con `<section class="bloque bloque--melocoton|bloque--menta" aria-labelledby="titulo-resultado">`
 *    (`<div class="fila"><h2 id="titulo-resultado">La <etiqueta></h2><span class="marca marca--…"><marca de la
 *    pregunta></span></div>` con la marca de `filasDeLasPreguntas`; limón si `notaDudosa`) y el enlace `<a class="boton boton--ancho"
 *    href="/examen/resultado?dominio=<d>">Volver al resultado</a>`;
 * 6. una pregunta que espera a la IA (`correccion.resultado === 'corrigiendo'`) o sin criterios: en vez de las fichas, `<p
 *    role="status">Corrigiendo…</p>` y el enlace «Volver al resultado».
 * Todo texto dinámico escapado con `escapar`; los `href`, escapados. Con los datos de `CorreccionDelExamen`, como la
 * maqueta (`correccion-criterio-2.html`):
 * 7. en la sección de la pregunta, tras la etiqueta, `<p class="enunciado">` con el `enunciado` y, si hay `respuesta`,
 *    `<blockquote class="cita cita--respuesta"><p>Tu respuesta</p><p>` la `respuesta` `</p></blockquote>` (sin respuesta, sin el blockquote);
 * 8. si el criterio trae `nivelQueBasta`: la marca de «Tu nivel» (y de «Nivel que quedó…») es `marca marca--hecho` si
 *    `nivel >= nivelQueBasta` y `marca marca--fallo` si no (sin `nivelQueBasta`, `marca` a secas, como hoy), y al final de la
 *    ficha `<p class="texto-suave">Para acertar esta pregunta basta el nivel N en este criterio.</p>`;
 * 9. en el bloque final, si la pregunta está fallada (`fila.marca.clase === 'fallo'`, no `notaDudosa`) y algún criterio
 *    tiene `nivelQueBasta` mayor que su `nivel`: tras el `div.fila`, `<p>Está fallada porque en «<criterio>» tu nivel es el
 *    <nivel> y basta el <nivelQueBasta>. Un criterio que no llega al nivel que basta ya la falla.</p>` con el primero de
 *    esos criterios; si ninguno lo cumple, sin el párrafo (no se inventa el motivo).
 */
export function cuerpoDeCorreccion(vista: VistaDeCorreccion): string {
  const fila = filaDeLaPregunta(vista);
  const sinFichas = vista.correccion.resultado === 'corrigiendo' || vista.correccion.criterios.length === 0;
  const contenido =
    (vista.correccion.notaDudosa ? bloqueDeLaNotaDudosa() : '') +
    bloqueDeLaPregunta(fila, vista.correccion) +
    '<p class="bucle__aviso" role="note">La nota de la IA puede tener errores.</p>' +
    (sinFichas ? seccionCorrigiendo(vista.dominio) : seccionDeLasFichas(vista, fila));
  const salida = { href: rutaDelDominio(RUTA_DEL_RESULTADO, vista.dominio), etiqueta: 'Volver al resultado' };
  return marcoDelExamen(`Corrección de la ${fila.etiqueta}`, salida, contenido);
}
