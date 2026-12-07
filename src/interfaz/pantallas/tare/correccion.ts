import { filasDeLasPreguntas, type FilaDePregunta } from '../../../aplicacion/pant/pantalla-examen.ts';
import type { CorreccionDePregunta, ResultadoDelExamen } from '../../../aplicacion/tare/examen-final.ts';
import { escapar } from '../../render/documento.ts';
import { marcoDelExamen, rutaDelDominio } from './marco.ts';

// La vista de la corrección de una pregunta abierta, un criterio por ficha (`docs/areas/TARE/maquetas/correccion-criterio-1.html`,
// `-2` y `correccion-dudosa.html`), con las fichas de AYUD (`fichas__*`, `article.ficha`) tal cual. `tare-examen-resultado.ts` la elige.

const RUTA_DEL_RESULTADO = '/examen/resultado';
const RUTA_DE_LA_CORRECCION = '/examen/correccion';
const NOTA_DUDOSA = 'Nota dudosa: no cuenta para el aprobado';

/** Un criterio de la corrección, como lo trae la API. */
type CriterioCorregido = CorreccionDePregunta['criterios'][number];

/** Lo que enseña la vista. */
export interface VistaDeCorreccion {
  readonly dominio: string;
  /** El resultado del examen, de donde salen la etiqueta («P4»), el objetivo y el resultado de la pregunta. */
  readonly resultado: ResultadoDelExamen;
  /** El `id` de la pregunta (existe en `resultado.preguntas`). */
  readonly pregunta: string;
  readonly correccion: CorreccionDePregunta;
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

/** La sección con la etiqueta y el objetivo de la pregunta. */
function bloqueDeLaPregunta(fila: FilaDePregunta): string {
  // PENDIENTE(tare-datos-pantallas): aquí irán el enunciado y «Tu respuesta» (`<blockquote class="cita cita--respuesta">`).
  return (
    '<section class="bloque" aria-labelledby="titulo-pregunta">' +
    `<p class="etiqueta texto-suave" id="titulo-pregunta">${escapar(fila.etiqueta)} · ${escapar(fila.objetivo)} · abierta</p></section>`
  );
}

/** Un dato de la ficha: su nombre y, si lo hay, la marca, y el texto. */
function datoDeLaFicha(nombre: string, marca: string, texto: string): string {
  return (
    '<div class="cambio"><div class="dato">' +
    `<p class="dato__nombre">${nombre}</p>${marca}<p>${escapar(texto)}</p></div></div>`
  );
}

/** La ficha de un criterio: su texto, la nota dudosa si la hay y los tres datos. */
function fichaDelCriterio(criterio: CriterioCorregido, posicion: string, notaDudosa: boolean): string {
  const aviso = notaDudosa ? `<p><span class="marca marca--aviso">${NOTA_DUDOSA}</span></p>` : '';
  const marcaDelNivel = `<p><span class="marca">Nivel ${String(criterio.nivel)}</span></p>`;
  const nombreDelNivel = notaDudosa ? 'Nivel que quedó (la nota del medio)' : 'Tu nivel';
  // PENDIENTE(tare-datos-pantallas): «Tu nivel» irá con `marca--fallo` o `marca--hecho` cuando se sepa el nivel que basta.
  // PENDIENTE(tare-datos-pantallas): aquí irá «Para acertar esta pregunta basta el nivel N en este criterio».
  return (
    `<article class="ficha" aria-label="${escapar(posicion)}">` +
    `<p class="etiqueta texto-suave">${escapar(posicion)}</p>` +
    `<p class="ficha__texto">${escapar(criterio.criterio)}</p>${aviso}` +
    datoDeLaFicha(nombreDelNivel, marcaDelNivel, criterio.descriptorNivel) +
    // El número del nivel más alto no viene en la API: sale solo su descriptor, sin marca.
    datoDeLaFicha('El nivel más alto', '', criterio.descriptorNivelMaximo) +
    datoDeLaFicha('Por qué', '', criterio.justificacion) +
    '</article>'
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

/** El bloque del último criterio: la marca de la pregunta y la vuelta al resultado. */
function bloqueFinal(vista: VistaDeCorreccion, fila: FilaDePregunta): string {
  const color = colorDelBloqueFinal(fila, vista.correccion.notaDudosa);
  // PENDIENTE(tare-datos-pantallas): aquí irá el motivo de «Está fallada porque…».
  return (
    '<div class="fichas__final">' +
    `<section class="bloque bloque--${color}" aria-labelledby="titulo-resultado">` +
    `<div class="fila"><h2 id="titulo-resultado">La ${escapar(fila.etiqueta)}</h2>` +
    `<span class="marca marca--${fila.marca.clase}">${escapar(fila.marca.texto)}</span></div>` +
    `${volverAlResultado(vista.dominio)}</section></div>`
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
 * Todo texto dinámico escapado con `escapar`; los `href`, escapados.
 * PENDIENTE(tare-datos-pantallas): sin el enunciado ni «Tu respuesta» (`<blockquote class="cita cita--respuesta">`), sin «Para
 * acertar esta pregunta basta el nivel N en este criterio» y sin el motivo de «Está fallada porque…» en el bloque final: la
 * `CorreccionDePregunta` no los trae. Por eso «Tu nivel» no se pinta con `marca--fallo` ni `marca--hecho` (no se sabe si basta).
 */
export function cuerpoDeCorreccion(vista: VistaDeCorreccion): string {
  const fila = filaDeLaPregunta(vista);
  const sinFichas = vista.correccion.resultado === 'corrigiendo' || vista.correccion.criterios.length === 0;
  const contenido =
    (vista.correccion.notaDudosa ? bloqueDeLaNotaDudosa() : '') +
    bloqueDeLaPregunta(fila) +
    '<p class="bucle__aviso" role="note">La nota de la IA puede tener errores.</p>' +
    (sinFichas ? seccionCorrigiendo(vista.dominio) : seccionDeLasFichas(vista, fila));
  const salida = { href: rutaDelDominio(RUTA_DEL_RESULTADO, vista.dominio), etiqueta: 'Volver al resultado' };
  return marcoDelExamen(`Corrección de la ${fila.etiqueta}`, salida, contenido);
}
