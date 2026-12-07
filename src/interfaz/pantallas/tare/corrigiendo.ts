import { filasDeLasPreguntas, type FilaDePregunta } from '../../../aplicacion/pant/pantalla-examen.ts';
import type { ResultadoDelExamen } from '../../../aplicacion/tare/examen-final.ts';
import { escapar } from '../../render/documento.ts';
import { marcoDelExamen } from './marco.ts';

// La vista «Corrigiendo el examen» (`docs/areas/TARE/maquetas/corrigiendo.html`): el examen se entregó al acabarse el tiempo y
// sus abiertas esperan a la IA (TARE-2.10). Sin campos ni formularios. `tare-examen.ts` la elige con `consultarExamenFinal`
// (`entregado: true, corrigiendo: true`).

const SALIDA_A_HOY = { href: '/', etiqueta: 'Volver al dominio' };
const RAYA = '—';

/** Lo que enseña la vista. */
export interface VistaDeCorrigiendo {
  readonly dominio: string;
  /** Las preguntas con respuesta (`EstadoDelExamen.respuestas`). */
  readonly respuestas: number;
  /** Las preguntas sin responder (`EstadoDelExamen.sinResponder`). */
  readonly sinResponder: number;
  /** El resultado del examen por corregir (`corrigiendo: true`), de donde salen las preguntas. */
  readonly resultado: ResultadoDelExamen;
}

/** Una cifra de la cabecera: su valor y su nombre. */
function cifra(valor: string, nombre: string): string {
  return `<p class="cifra"><span class="cifra__valor">${valor}</span><span class="cifra__nombre">${nombre}</span></p>`;
}

/** «con tus 7 respuestas», o «con tu respuesta» si es una. */
function frasePorLasRespuestas(respuestas: number): string {
  const suyas = respuestas === 1 ? 'tu respuesta' : `tus ${String(respuestas)} respuestas`;
  return `Se acabó el tiempo y se entregó con ${suyas}. La IA está corrigiendo las preguntas abiertas.`;
}

/** Lo que dice de las preguntas sin responder, tras la frase de lo que se sabrá; nada de ellas si no hay ninguna. */
function fraseDeLaCorreccion(sinResponder: number): string {
  const sabra = 'El acierto y si has aprobado se sabrán al acabar la corrección.';
  if (sinResponder === 0) {
    return sabra;
  }
  const cuentan =
    sinResponder === 1
      ? 'La pregunta sin responder cuenta como fallada.'
      : `Las ${String(sinResponder)} preguntas sin responder cuentan como falladas.`;
  return `${sabra} ${cuentan}`;
}

/** La sección que dice que la IA está corrigiendo, con las cifras que aún no se saben. */
function bloqueDeLaCorreccion(vista: VistaDeCorrigiendo): string {
  const cifras = `${cifra(RAYA, 'acierto')}${cifra(RAYA, 'aprobado')}${cifra(String(vista.sinResponder), 'sin responder')}`;
  return (
    '<section class="bloque bloque--limon" role="status" aria-labelledby="titulo-corrigiendo">' +
    '<h2 id="titulo-corrigiendo">Corrigiendo el examen</h2>' +
    `<p>${frasePorLasRespuestas(vista.respuestas)}</p>` +
    '<progress class="bucle__barra" aria-label="Corrigiendo el examen"></progress>' +
    `<div class="cifras">${cifras}</div>` +
    `<p class="texto-suave">${fraseDeLaCorreccion(vista.sinResponder)}</p></section>`
  );
}

/** El `<li>` de una pregunta: su etiqueta, su objetivo, su tipo y su marca. */
function itemDeLaPregunta(fila: FilaDePregunta): string {
  const tipo = fila.tipo === 'cerrada' ? 'Cerrada' : 'Abierta';
  // PENDIENTE(tare-datos-pantallas): aquí irá «Sin responder» en las que no se contestaron.
  return (
    `<li><span class="pregunta__nombre"><span>${escapar(fila.etiqueta)} · ${escapar(fila.objetivo)}</span>` +
    `<span class="texto-suave">${tipo}</span></span>` +
    `<span class="marca marca--${fila.marca.clase}">${escapar(fila.marca.texto)}</span></li>`
  );
}

/** La lista de las preguntas con la marca que tiene cada una ahora. */
function bloqueDeLasPreguntas(resultado: ResultadoDelExamen): string {
  const items = filasDeLasPreguntas(resultado).map(itemDeLaPregunta).join('');
  return (
    '<section class="bloque" aria-labelledby="titulo-preguntas"><h2 id="titulo-preguntas">Las preguntas</h2>' +
    `<ul class="lista lista--preguntas">${items}</ul></section>`
  );
}

/**
 * La vista, dentro de `marcoDelExamen('Examen final', …)` con la «×» a Hoy (`href` «/») y `etiqueta` «Volver al dominio».
 * Contenido, como `corrigiendo.html`:
 * 1. `<section class="bloque bloque--limon" role="status" aria-labelledby="titulo-corrigiendo">` con
 *    `<h2 id="titulo-corrigiendo">Corrigiendo el examen</h2>`, `<p>` «Se acabó el tiempo y se entregó con tus <respuestas>
 *    respuestas. La IA está corrigiendo las preguntas abiertas.» (con «tu respuesta» en singular si es 1),
 *    `<progress class="bucle__barra" aria-label="Corrigiendo el examen"></progress>`, `<div class="cifras">` con tres
 *    `<p class="cifra">`: «—» «acierto», «—» «aprobado» y `sinResponder` «sin responder», y `<p class="texto-suave">`
 *    «El acierto y si has aprobado se sabrán al acabar la corrección. Las <n> preguntas sin responder cuentan como falladas.»
 *    (esta última frase solo si `sinResponder` no es 0; con 1: «La pregunta sin responder cuenta como fallada.»);
 * 2. `<section class="bloque" aria-labelledby="titulo-preguntas">` con `<h2 id="titulo-preguntas">Las preguntas</h2>` y
 *    `<ul class="lista lista--preguntas">` con un `<li>` por fila de `filasDeLasPreguntas(resultado)`
 *    (`pantalla-examen.ts`): `<span class="pregunta__nombre"><span><etiqueta> · <objetivo></span><span
 *    class="texto-suave">Cerrada|Abierta</span></span><span class="marca marca--<clase>"><texto de la marca></span>`.
 * Todo texto dinámico escapado con `escapar`.
 * PENDIENTE(tare-datos-pantallas): la maqueta marca «Sin responder» en las que no se contestaron; `ResultadoDelExamen` no las
 * distingue de «Fallada», así que salen como `filasDeLasPreguntas` las da.
 */
export function cuerpoDeCorrigiendo(vista: VistaDeCorrigiendo): string {
  const contenido = `${bloqueDeLaCorreccion(vista)}${bloqueDeLasPreguntas(vista.resultado)}`;
  return marcoDelExamen('Examen final', SALIDA_A_HOY, contenido);
}
