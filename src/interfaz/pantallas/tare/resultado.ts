import {
  filasDeLasPreguntas,
  filasDeLosObjetivos,
  type FilaDeObjetivo,
  type FilaDePregunta,
} from '../../../aplicacion/pant/pantalla-examen.ts';
import type { ResultadoDelExamen } from '../../../aplicacion/tare/examen-final.ts';
import { escapar } from '../../render/documento.ts';
import { marcoDelExamen, rutaDelDominio } from './marco.ts';
import { rutaDeLaCorreccion } from './correccion.ts';

// La vista del resultado del examen entregado y corregido (`docs/areas/TARE/maquetas/resultado-aprobado.html` y
// `resultado-suspendido.html`). `tare-examen-resultado.ts` la elige con `consultarResultadoExamenFinal` cuando no está
// `corrigiendo`.

const SALIDA_A_HOY = { href: '/', etiqueta: 'Volver al dominio' };
const RUTA_DE_LA_PRACTICA = '/practica';
const PRIMER_CRITERIO = 1;
const CIEN = Number('100');
// El espacio duro de la maqueta entre la cifra y el «%», para que no se parta en dos líneas.
const ESPACIO_DURO = ' ';

/** Lo que enseña la vista. */
export interface VistaDeResultado {
  readonly dominio: string;
  /** Un resultado ya corregido (`corrigiendo: false`). */
  readonly resultado: ResultadoDelExamen;
}

/** «89 %», con espacio duro; el porcentaje entero de `acertadas` sobre `cuentan`, y 0 si no cuenta ninguna. */
function textoDelPorcentaje(acertadas: number, cuentan: number): string {
  // Sin preguntas que cuenten no hay división posible: 0 %.
  const entero = cuentan === 0 ? 0 : Math.round((acertadas / cuentan) * CIEN);
  return `${String(entero)}${ESPACIO_DURO}%`;
}

/** Lo que dice de las preguntas con nota dudosa; vacío si no hay ninguna (TARE-4.3). */
function fraseDeLasDudosas(resultado: ResultadoDelExamen): string {
  const dudosas = resultado.preguntas.filter((pregunta) => pregunta.resultado === 'dudosa').length;
  if (dudosas === 0) {
    return '';
  }
  const frase =
    dudosas === 1
      ? 'La pregunta con nota dudosa no cuenta.'
      : `Las ${String(dudosas)} preguntas con nota dudosa no cuentan.`;
  return `<p>${frase}</p>`;
}

/** La sección de arriba: el dominio, si aprobó, el acierto y lo que no cuenta (TARE-4.4). */
function bloqueDelAcierto(vista: VistaDeResultado): string {
  const { resultado } = vista;
  const { acertadas, cuentan } = resultado.acierto;
  const color = resultado.aprobado ? 'menta' : 'melocoton';
  const marca = resultado.aprobado
    ? '<span class="marca marca--hecho">Aprobado</span>'
    : '<span class="marca marca--fallo">Suspendido</span>';
  const porcentaje = textoDelPorcentaje(acertadas, cuentan);
  // PENDIENTE(tare-datos-pantallas): aquí irá «Se aprueba con un acierto del N % o más» (la cifra la trae la configuración).
  return (
    `<section class="bloque bloque--${color}" aria-labelledby="titulo-acierto">` +
    `<div class="fila"><h2 id="titulo-acierto">${escapar(vista.dominio)}</h2>${marca}</div>` +
    `<p class="cifra cifra--grande"><span class="cifra__valor">${porcentaje}</span>` +
    `<span class="cifra__nombre">de acierto: ${String(acertadas)} de ${String(cuentan)} (${porcentaje})</span></p>` +
    `${fraseDeLasDudosas(resultado)}</section>`
  );
}

/** El `<li>` de una pregunta: su nombre, el enlace a su corrección si es abierta y su marca. */
function itemDeLaPregunta(dominio: string, fila: FilaDePregunta): string {
  // PENDIENTE(tare-datos-pantallas): aquí irá «Sin responder» en las que no se contestaron.
  const detalle =
    fila.tipo === 'abierta'
      ? `<a href="${escapar(rutaDeLaCorreccion(dominio, fila.id, PRIMER_CRITERIO))}">Ver la corrección</a>`
      : '<span class="texto-suave">Cerrada</span>';
  return (
    `<li><span class="pregunta__nombre"><span>${escapar(fila.etiqueta)} · ${escapar(fila.objetivo)}</span>${detalle}</span>` +
    `<span class="marca marca--${fila.marca.clase}">${escapar(fila.marca.texto)}</span></li>`
  );
}

/** La lista de preguntas con su marca. */
function listaDePreguntas(dominio: string, filas: readonly FilaDePregunta[]): string {
  return `<ul class="lista lista--preguntas">${filas.map((fila) => itemDeLaPregunta(dominio, fila)).join('')}</ul>`;
}

/** Aprobado: todas las preguntas, cada abierta con su enlace. */
function bloqueDeLasPreguntas(dominio: string, filas: readonly FilaDePregunta[]): string {
  return (
    '<section class="bloque" aria-labelledby="titulo-preguntas"><h2 id="titulo-preguntas">Las preguntas</h2>' +
    `${listaDePreguntas(dominio, filas)}</section>`
  );
}

/** La frase de las preguntas dudosas de un objetivo: « · 1 nota dudosa», « · 2 notas dudosas», o nada. */
function fraseDeLasDudosasDelObjetivo(dudosas: number): string {
  if (dudosas === 0) {
    return '';
  }
  return ` · ${String(dudosas)} ${dudosas === 1 ? 'nota dudosa' : 'notas dudosas'}`;
}

/** El `<li>` de un objetivo: lo acertado y su marca de si vuelve a la práctica (TARE-5.1). */
function itemDelObjetivo(fila: FilaDeObjetivo): string {
  const cuentas = `${String(fila.acertadas)} de ${String(fila.cuentan)} · ${textoDelPorcentaje(fila.acertadas, fila.cuentan)}`;
  const marca = fila.vuelveAPractica
    ? '<span class="marca marca--fallo">Vuelve a la práctica</span>'
    : '<span class="marca marca--hecho">Sigue dominado</span>';
  return (
    `<li><span class="pregunta__nombre"><span>${escapar(fila.objetivo)}</span>` +
    `<span class="texto-suave">${cuentas}${fraseDeLasDudosasDelObjetivo(fila.dudosas)}</span></span>${marca}</li>`
  );
}

/** Suspendido: «Los objetivos», con lo que dice de la fase. */
function bloqueDeLosObjetivos(filas: readonly FilaDeObjetivo[]): string {
  return (
    '<section class="bloque" aria-labelledby="titulo-objetivos"><h2 id="titulo-objetivos">Los objetivos</h2>' +
    `<ul class="lista lista--preguntas">${filas.map(itemDelObjetivo).join('')}</ul><p>Tu fase no retrocede.</p></section>`
  );
}

/** Suspendido: «Qué sigue»; el enlace a la práctica solo si algún objetivo vuelve a ella. */
function bloqueDeQueSigue(dominio: string, hayFallados: boolean): string {
  const enlace = hayFallados
    ? `<a class="boton boton--ancho" href="${escapar(rutaDelDominio(RUTA_DE_LA_PRACTICA, dominio))}">Ir a la práctica</a>`
    : '';
  return (
    '<section class="bloque bloque--cielo" aria-labelledby="titulo-despues"><h2 id="titulo-despues">Qué sigue</h2>' +
    '<p>El examen final no se ofrece hasta que todos los objetivos estén dominados otra vez, y entonces tendrá preguntas ' +
    'nuevas. Solo cuentan los intentos que hagas desde ahora para volver a dominar los objetivos que fallaste.</p>' +
    `${enlace}</section>`
  );
}

/** Suspendido: «Las preguntas abiertas», solo con las abiertas; sin ninguna, la sección no sale. */
function bloqueDeLasAbiertas(dominio: string, filas: readonly FilaDePregunta[]): string {
  const abiertas = filas.filter((fila) => fila.tipo === 'abierta');
  if (abiertas.length === 0) {
    return '';
  }
  return (
    '<section class="bloque" aria-labelledby="titulo-abiertas"><h2 id="titulo-abiertas">Las preguntas abiertas</h2>' +
    '<p class="texto-suave">Las corrige la IA tres veces, criterio a criterio.</p>' +
    `${listaDePreguntas(dominio, abiertas)}</section>`
  );
}

/** Suspendido: los objetivos, qué sigue y las abiertas. */
function bloquesDelSuspenso(dominio: string, resultado: ResultadoDelExamen, filas: readonly FilaDePregunta[]): string {
  const objetivos = filasDeLosObjetivos(resultado);
  const hayFallados = objetivos.some((objetivo) => objetivo.vuelveAPractica);
  return `${bloqueDeLosObjetivos(objetivos)}${bloqueDeQueSigue(dominio, hayFallados)}${bloqueDeLasAbiertas(dominio, filas)}`;
}

/**
 * La vista, dentro de `marcoDelExamen('Resultado del examen final', …)` con la «×» a Hoy (`href` «/») y `etiqueta` «Volver al
 * dominio». Contenido, como `resultado-aprobado.html` y `resultado-suspendido.html`:
 * 1. `<section class="bloque bloque--menta|bloque--melocoton" aria-labelledby="titulo-acierto">` (menta si `aprobado`) con
 *    `<div class="fila"><h2 id="titulo-acierto">` el `dominio` `</h2><span class="marca marca--hecho|marca--fallo">Aprobado|Suspendido</span></div>`,
 *    `<p class="cifra cifra--grande"><span class="cifra__valor"><p> %</span><span class="cifra__nombre">de acierto: <a> de <c>
 *    (<p> %)</span></p>` (con `acierto.acertadas`, `acierto.cuentan` y el porcentaje entero `Math.round`; con `cuentan` 0,
 *    0 %) y, si alguna pregunta es `dudosa`, `<p>` «La pregunta con nota dudosa no cuenta.» (en plural: «Las <n> preguntas
 *    con nota dudosa no cuentan.»);
 * 2. `<p class="bucle__aviso" role="note">La nota de la IA puede tener errores.</p>`;
 * 3. aprobado: `<section class="bloque" aria-labelledby="titulo-preguntas">` con `<h2 id="titulo-preguntas">Las preguntas</h2>` y
 *    la lista de `filasDeLasPreguntas` (`src/aplicacion/pant/pantalla-examen.ts`) como `corrigiendo.html`, con en cada
 *    abierta el enlace «Ver la corrección» (`<a href="/examen/correccion?dominio=<d>&pregunta=<id>&criterio=1">` dentro del
 *    `<span class="pregunta__nombre">`, tras el nombre; el `href` escapado, como `resultado-suspendido.html`);
 *    suspendido: tres secciones, como esa maqueta: «Los objetivos» (`filasDeLosObjetivos`: `<li>` con `<span
 *    class="pregunta__nombre"><span>objetivo</span><span class="texto-suave"><a> de <c> · <p> %[ · <n> nota dudosa|notas
 *    dudosas]</span></span>` y la marca «Vuelve a la práctica» `marca--fallo` o «Sigue dominado» `marca--hecho`, y debajo
 *    `<p>` «Tu fase no retrocede.»), «Qué sigue» (`<section class="bloque bloque--cielo" aria-labelledby="titulo-despues">` con
 *    `<p>` «El examen final no se ofrece hasta que todos los objetivos estén dominados otra vez, y entonces tendrá preguntas
 *    nuevas. Solo cuentan los intentos que hagas desde ahora para volver a dominar los objetivos que fallaste.» y
 *    `<a class="boton boton--ancho" href="/practica?dominio=<d>">Ir a la práctica</a>`) y «Las preguntas abiertas» (`<p
 *    class="texto-suave">Las corrige la IA tres veces, criterio a criterio.</p>` y solo las filas abiertas, con su enlace). Un
 *    examen suspendido sin objetivos fallados no sale en la práctica real, pero no se rompe: sin la marca de «Vuelve» y sin el
 *    enlace de práctica.
 * Todo texto dinámico escapado con `escapar`.
 * PENDIENTE(tare-datos-pantallas): sin el «Se aprueba con un acierto del 85 % o más» ni el «con menos del 85 %» de la
 * maqueta (la cifra la trae la configuración, no el resultado), y sin «Sin responder» en las preguntas (ver `corrigiendo.ts`).
 */
export function cuerpoDeResultado(vista: VistaDeResultado): string {
  const { dominio, resultado } = vista;
  const filas = filasDeLasPreguntas(resultado);
  const detalle = resultado.aprobado
    ? bloqueDeLasPreguntas(dominio, filas)
    : bloquesDelSuspenso(dominio, resultado, filas);
  const contenido = `${bloqueDelAcierto(vista)}<p class="bucle__aviso" role="note">La nota de la IA puede tener errores.</p>${detalle}`;
  return marcoDelExamen('Resultado del examen final', SALIDA_A_HOY, contenido);
}
