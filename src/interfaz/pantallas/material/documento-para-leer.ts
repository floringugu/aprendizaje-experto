import type {
  DocumentoParaLeer,
  FuenteCitada,
  ObjetivoParaLeer,
  PreguntaParaLeer,
} from '../../../aplicacion/mate/descarga.ts';
import { iconoDeObjetivo } from '../../iconos/icono.ts';
import { escapar } from '../../render/documento.ts';
import { FLECHA_DE_VOLVER } from './cuerpo-de-revision.ts';
import { RUTA_DEL_DIAGRAMA_DE_DESCARGA } from './vista-descarga.ts';

// El cuerpo de la página «para leer» (MATE-9), sin la aplicación: lo pinta `../mate-descarga.ts`. Es un documento para
// imprimir: la hoja `hoja-dialogo.css` tiene sus estilos de pantalla y de impresión (`.para-leer`).

type Tarea = DocumentoParaLeer['tareas'][number];
type Ejemplo = ObjetivoParaLeer['ejemplos'][number];
type Rubrica = DocumentoParaLeer['solucionario']['rubricas'][number];
type Respuesta = DocumentoParaLeer['solucionario']['respuestas'][number];

/** Un texto de la persona o de la IA: escapado, y con sus saltos de línea tal cual (`white-space: pre-line`). */
function texto(contenido: string, clase = 'para-leer__texto'): string {
  return `<p class="${clase}">${escapar(contenido)}</p>`;
}

/** «Fuente: apuntes.pdf, página 12»; sin fuente, nada. Nunca lleva el fragmento citado. */
function fuenteDe(fuente: FuenteCitada | undefined): string {
  return fuente === undefined ? '' : texto(`Fuente: ${fuente.documento}, ${fuente.lugar}`, 'para-leer__fuente');
}

/** El diagrama como `<img>` que el servidor da aparte: el navegador no ejecuta nada de un SVG en una imagen. */
function diagramaDe(consultaDelDiagrama: Record<string, string>, descripcion: string): string {
  const consulta = new URLSearchParams(consultaDelDiagrama);
  const origen = `${RUTA_DEL_DIAGRAMA_DE_DESCARGA}?${consulta.toString()}`;
  return `<div class="diagrama"><img src="${escapar(origen)}" alt="${escapar(descripcion)}"></div>`;
}

function ejemploDe(dominio: string, objetivo: string, ejemplo: Ejemplo): string {
  const pasos = ejemplo.pasos.map((paso) => `<li>${escapar(paso)}</li>`).join('');
  const diagrama =
    ejemplo.diagrama === undefined
      ? ''
      : diagramaDe({ dominio, objetivo, ejemplo: ejemplo.id }, `Diagrama del ejemplo ${ejemplo.id}`);
  return (
    `<article class="para-leer__pieza"><h4>Ejemplo resuelto ${escapar(ejemplo.id)}</h4>` +
    `<ol class="para-leer__pasos">${pasos}</ol>${diagrama}${fuenteDe(ejemplo.fuente)}</article>`
  );
}

/** Las opciones de un ítem de opciones, sin señalar la correcta; los demás ítems no las llevan. */
function opcionesDe(pregunta: PreguntaParaLeer): string {
  if (pregunta.opciones === undefined) {
    return '';
  }
  const opciones = pregunta.opciones.map((opcion) => `<li>${escapar(opcion)}</li>`).join('');
  return `<ul class="para-leer__opciones">${opciones}</ul>`;
}

/** La pregunta lleva su número, que es el de su respuesta en el solucionario. */
function preguntaDe(pregunta: PreguntaParaLeer): string {
  return (
    `<li value="${String(pregunta.numero)}">${texto(pregunta.enunciado, 'para-leer__enunciado')}` +
    `${opcionesDe(pregunta)}${fuenteDe(pregunta.fuente)}</li>`
  );
}

function preguntasDe(preguntas: readonly PreguntaParaLeer[]): string {
  if (preguntas.length === 0) {
    return '';
  }
  return `<h3>Preguntas</h3><ol class="para-leer__preguntas">${preguntas.map(preguntaDe).join('')}</ol>`;
}

function objetivoDe(dominio: string, objetivo: ObjetivoParaLeer): string {
  const id = escapar(objetivo.id);
  const ejemplos = objetivo.ejemplos.map((ejemplo) => ejemploDe(dominio, objetivo.id, ejemplo)).join('');
  const diagrama =
    objetivo.diagrama === undefined
      ? ''
      : diagramaDe({ dominio, objetivo: objetivo.id }, `Diagrama de la instrucción de ${objetivo.nombre}`);
  // El título es el nombre con su icono (PANT-14.1); el id queda en el ancla.
  const titulo = `<h2 id="objetivo-${id}" class="objetivo">${iconoDeObjetivo(objetivo.icono)}<span class="objetivo__nombre">${escapar(objetivo.nombre)}</span></h2>`;
  return (
    `<section class="para-leer__objetivo" aria-labelledby="objetivo-${id}">${titulo}` +
    `${texto(objetivo.instruccion)}${diagrama}${fuenteDe(objetivo.fuente)}` +
    `${ejemplos === '' ? '' : `<h3>Ejemplos resueltos</h3>${ejemplos}`}${preguntasDe(objetivo.preguntas)}</section>`
  );
}

/** Las tareas, aparte porque no cuelgan de ningún objetivo, con el enunciado y sin la rúbrica, que va al final. */
function tareasDe(tareas: readonly Tarea[]): string {
  if (tareas.length === 0) {
    return '';
  }
  const piezas = tareas.map(
    (tarea) =>
      `<li><h3>Tarea ${escapar(tarea.id)}</h3>${texto(tarea.enunciado, 'para-leer__enunciado')}${fuenteDe(tarea.fuente)}</li>`,
  );
  return (
    '<section class="para-leer__tareas" aria-labelledby="titulo-tareas"><h2 id="titulo-tareas">Tareas</h2>' +
    `<ul class="para-leer__lista">${piezas.join('')}</ul></section>`
  );
}

/** Todas las respuestas aceptadas con su explicación, bajo el número de la pregunta. */
function respuestaDe(respuesta: Respuesta): string {
  const aceptadas = respuesta.respuestas.map((aceptada) => `<li>${escapar(aceptada)}</li>`).join('');
  return (
    `<li value="${String(respuesta.numero)}"><ul class="para-leer__aceptadas">${aceptadas}</ul>` +
    `${texto(respuesta.feedback, 'para-leer__feedback')}</li>`
  );
}

function rubricaDe(rubrica: Rubrica): string {
  const criterios = rubrica.criterios.map((criterio) => {
    const niveles = criterio.niveles
      .map((nivel) => `<li>Nivel ${String(nivel.nivel)}: ${escapar(nivel.descriptor)}</li>`)
      .join('');
    return `<li><strong>${escapar(criterio.criterio)}</strong><ul>${niveles}</ul></li>`;
  });
  return `<li><h4>Tarea ${escapar(rubrica.tarea)}</h4><ul class="para-leer__criterios">${criterios.join('')}</ul></li>`;
}

/** Las respuestas y las rúbricas, al final y en una hoja nueva: el papel sirve para ponerse a prueba antes de mirarlas. */
function solucionarioDe(solucionario: DocumentoParaLeer['solucionario']): string {
  const respuestas = solucionario.respuestas.map(respuestaDe).join('');
  const rubricas = solucionario.rubricas.map(rubricaDe).join('');
  return (
    '<section class="para-leer__solucionario" aria-labelledby="titulo-solucionario">' +
    '<h2 id="titulo-solucionario">Solucionario</h2>' +
    (respuestas === '' ? '' : `<h3>Respuestas</h3><ol class="para-leer__respuestas">${respuestas}</ol>`) +
    `${rubricas === '' ? '' : `<h3>Rúbricas</h3><ul class="para-leer__lista">${rubricas}</ul>`}</section>`
  );
}

/**
 * El `<main class="pantalla pantalla--sin-pestanas para-leer">` del documento, en este orden:
 * 1. `div.para-leer__acciones` (no se imprime): «Volver a Material» (`boton boton--secundario boton--volver`, a
 *    `/material`) y `<button class="boton" type="button" data-imprimir>Guardar como PDF</button>`, que el cliente
 *    conecta con el imprimir del navegador;
 * 2. `<h1>` con el dominio y «, para leer»;
 * 3. por objetivo, en el orden del documento, `section.para-leer__objetivo` con `<h2 id="objetivo-<id>" class="objetivo">` con el icono y el nombre del objetivo (PANT-14.1), la
 *    instrucción, su diagrama como `<div class="diagrama"><img>`, su fuente, los «Ejemplos resueltos» y las «Preguntas»
 *    (`ol` con `value` el número de cada una), estas sin su respuesta y con sus opciones sin señalar la correcta;
 * 4. si hay tareas, `section.para-leer__tareas` con cada enunciado y sin su rúbrica;
 * 5. `section.para-leer__solucionario` con las respuestas (todas las aceptadas y el feedback, con el número de su
 *    pregunta) y las rúbricas.
 * Una fuente se dice como «Fuente: <documento>, <lugar>», sin el fragmento. Todo texto de fuera va escapado.
 */
export function cuerpoDelDocumento(documento: DocumentoParaLeer): string {
  return (
    '<main class="pantalla pantalla--sin-pestanas para-leer">' +
    '<div class="para-leer__acciones">' +
    `<a class="boton boton--secundario boton--volver" href="/material">${FLECHA_DE_VOLVER}Volver a Material</a>` +
    '<button class="boton" type="button" data-imprimir>Guardar como PDF</button></div>' +
    `<h1>${escapar(documento.dominio)}, para leer</h1>` +
    documento.objetivos.map((objetivo) => objetivoDe(documento.dominio, objetivo)).join('') +
    tareasDe(documento.tareas) +
    solucionarioDe(documento.solucionario) +
    '</main>'
  );
}
