import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { ModeloDeProgreso, ObjetivoDeProgreso } from '../../aplicacion/pant/pantallas.ts';
import { ICONO_GENERAL, iconoDeObjetivo } from '../iconos/icono.ts';
import { hojaDeLaTarjeta } from '../render/bloque-de-la-tarjeta.ts';
import { escapar } from '../render/documento.ts';
import { pedirNombresAlAbrir } from '../render/pedir-nombres.ts';
import type { PantallaWeb } from '../render/pantalla-web.ts';
import { claseDeColor, paradaDeObjetivo } from '../render/parada-de-objetivo.ts';

// «Progreso» de un dominio (PANT-11), en `/progreso?dominio=<dominio>`: el camino de paradas y la lista de objetivos, con el «?» que
// abre la hoja de la tarjeta de los rangos. Maqueta: `docs/areas/PANT/maquetas/progreso.html`. Sin clasificaciones, comparaciones,
// comunidad, racha ni puntos (PANT-11.7). Se llega desde Hoy, tocando un dominio.

// Para pasar una fracción (0,76) a porcentaje entero (76); como en `pantalla-bucle.ts`, el 100 no se escribe suelto.
const CIEN = Number('100');

const VOLVER_A_HOY =
  '<a class="boton boton--secundario boton--volver" href="/"><svg class="icono" viewBox="0 0 24 24" aria-hidden="true">' +
  '<path d="M15 5l-7 7 7 7"/></svg>Volver a Hoy</a>';

const AYUDA_DE_LOS_RANGOS =
  '<button type="button" class="boton boton--secundario boton--icono cabecera__ayuda" aria-label="Qué significan los rangos" ' +
  'command="show-modal" commandfor="hoja-rangos">?</button>';

// El candado suelto de la lista, dentro de `.rango`; el de la parada del camino lleva además su `<span>` (`CANDADO_DE_LA_PARADA`).
const CANDADO_DE_LA_LISTA =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/>' +
  '<path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

/** El nombre con que se enseña un objetivo, ya escapado: el `nombre` del modelo o, sin él, el id del objetivo. */
function nombreDelObjetivo(objetivo: ObjetivoDeProgreso): string {
  return escapar(objetivo.nombre ?? objetivo.objetivo);
}

/** Una parada del camino: su círculo con el icono y la insignia o el candado, y al lado su nombre y su rango. */
function paradaDelCamino(objetivo: ObjetivoDeProgreso): string {
  return (
    `<li>${paradaDeObjetivo(objetivo)}<span class="camino__texto">` +
    `<strong class="objetivo__nombre">${nombreDelObjetivo(objetivo)}</strong>` +
    `<span class="texto-suave">${escapar(objetivo.rango)}</span></span></li>`
  );
}

/** La barra hacia el umbral de dominio de un objetivo en Bronce (PANT-11.4): el `aria-label` la hace legible sin verla. */
function barraDelUmbral(objetivo: ObjetivoDeProgreso, barra: NonNullable<ObjetivoDeProgreso['barra']>): string {
  const texto = escapar(barra.texto);
  const umbral = String(Math.round(barra.umbral * CIEN));
  const acierto = String(Math.round(barra.acierto * CIEN));
  const etiqueta = `${nombreDelObjetivo(objetivo)}: ${texto}, umbral de dominio ${umbral} %`;
  return (
    '<div class="umbral">' +
    `<progress class="bucle__barra" max="100" value="${acierto}" aria-label="${etiqueta}"></progress>` +
    `<span class="umbral__marca" aria-hidden="true"></span><span class="umbral__valor">${texto}</span></div>`
  );
}

/** Lo que va debajo de la línea de un objetivo: la barra hacia el umbral (Bronce) y la fecha de la próxima prueba (Plata y Oro). */
function detalleDelObjetivo(objetivo: ObjetivoDeProgreso): string {
  const barra = objetivo.barra === undefined ? '' : barraDelUmbral(objetivo, objetivo.barra);
  const prueba =
    objetivo.proximaPrueba === undefined
      ? ''
      : `<p class="texto-suave">Próxima prueba: ${escapar(objetivo.proximaPrueba)}</p>`;
  return barra + prueba;
}

/** Una fila de la lista: su icono, su nombre y su rango con el color (y el candado si está cerrado), y su detalle. */
function filaDeLaLista(objetivo: ObjetivoDeProgreso): string {
  const icono = iconoDeObjetivo(objetivo.icono ?? ICONO_GENERAL);
  const candado = objetivo.candado ? CANDADO_DE_LA_LISTA : '';
  return (
    `<li><div class="objetivos__linea"><span class="objetivo">${icono}` +
    `<span class="objetivo__nombre">${nombreDelObjetivo(objetivo)}</span></span>` +
    `<span class="rango ${claseDeColor(objetivo.color)}">${candado}${escapar(objetivo.rango)}</span></div>` +
    `${detalleDelObjetivo(objetivo)}</li>`
  );
}

/** El camino y la lista de objetivos, cada uno en su sección; sin objetivos, no hay nada que enseñar. */
function seccionesDeLosObjetivos(objetivos: readonly ObjetivoDeProgreso[]): string {
  if (objetivos.length === 0) {
    return '<p>Este dominio aún no tiene objetivos.</p>';
  }
  return (
    '<section class="bloque" aria-labelledby="titulo-camino"><h2 id="titulo-camino">Camino</h2>' +
    `<ol class="camino" aria-label="Camino de objetivos">${objetivos.map(paradaDelCamino).join('')}</ol></section>` +
    '<section class="bloque" aria-labelledby="titulo-lista"><h2 id="titulo-lista">Objetivos</h2>' +
    `<ul class="objetivos">${objetivos.map(filaDeLaLista).join('')}</ul></section>`
  );
}

/**
 * El `<main class="pantalla">` de «Progreso» y, fuera del `<main>`, la hoja de la tarjeta (`hojaDeLaTarjeta(tarjeta)`, de
 * `../render/bloque-de-la-tarjeta.ts`). Dentro del `<main>`, por este orden, como en la maqueta:
 * 1. `<a class="boton boton--secundario boton--volver" href="/"><svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path
 *    d="M15 5l-7 7 7 7"/></svg>Volver a Hoy</a>`;
 * 2. `<div class="cabecera"><h1>Progreso</h1>` y el botón `<button type="button" class="boton boton--secundario boton--icono
 *    cabecera__ayuda" aria-label="Qué significan los rangos" command="show-modal" commandfor="hoja-rangos">?</button></div>`;
 * 3. `<p class="texto-suave">Dominio <dominio escapado></p>`;
 * 4. `<section class="bloque" aria-labelledby="titulo-camino"><h2 id="titulo-camino">Camino</h2><ol class="camino" aria-label="Camino
 *    de objetivos">` con un `<li>` por objetivo, en el orden del modelo: `paradaDeObjetivo(objetivo)` (`../render/parada-de-objetivo.ts`)
 *    y `<span class="camino__texto"><strong class="objetivo__nombre">nombre</strong><span class="texto-suave">rango</span></span>`;
 * 5. `<section class="bloque" aria-labelledby="titulo-lista"><h2 id="titulo-lista">Objetivos</h2><ul class="objetivos">` con un `<li>`
 *    por objetivo: `<div class="objetivos__linea"><span class="objetivo">iconoDeObjetivo(icono)<span
 *    class="objetivo__nombre">nombre</span></span><span class="rango <claseDeColor(color)>">[candado]rango</span></div>`, donde el
 *    candado (solo si `candado`) es el `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/>
 *    <path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>` suelto dentro de `.rango`, delante del texto; y debajo, con `barra`: `<div
 *    class="umbral"><progress class="bucle__barra" max="100" value="<acierto*100 redondeado>" aria-label="<nombre>: <texto>, umbral
 *    de dominio <umbral*100 redondeado> %"></progress><span class="umbral__marca" aria-hidden="true"></span><span
 *    class="umbral__valor"><texto></span></div>`; con `proximaPrueba`: `<p class="texto-suave">Próxima prueba: <fecha></p>`.
 * `nombre` e `icono` son opcionales en el modelo: sin `nombre`, se usa el `objetivo` (el id); sin `icono`, `ICONO_GENERAL`. Todo texto del
 * modelo, escapado con `escapar`. Sin objetivos, el dominio no tiene nada que enseñar: en lugar de las dos secciones, `<p>Este dominio
 * aún no tiene objetivos.</p>`.
 */
export function cuerpoDeProgreso(modelo: ModeloDeProgreso, tarjeta: string): string {
  return (
    '<main class="pantalla">' +
    `${VOLVER_A_HOY}<div class="cabecera"><h1>Progreso</h1>${AYUDA_DE_LOS_RANGOS}</div>` +
    `<p class="texto-suave">Dominio ${escapar(modelo.dominio)}</p>` +
    `${seccionesDeLosObjetivos(modelo.objetivos)}</main>${hojaDeLaTarjeta(tarjeta)}`
  );
}

/**
 * La pantalla «Progreso», en `/progreso`: lee `dominio` de la consulta (sin él, rechaza con «Falta el dominio de Progreso.»),
 * pide sin esperarla los nombres y los iconos que falten (`pedirNombresAlAbrir`, MATE-10.7), pide
 * `aplicacion.abrirPantalla({ dispositivo, pantalla: 'progreso', dominio })` y `aplicacion.tarjetaDeRangos({ dispositivo })`, y
 * rechaza con su motivo si alguna rechaza; si `abrirPantalla` devuelve el modelo de otra pantalla, rechaza «La aplicación no devolvió
 * el modelo de Progreso.». La página lleva el título «Progreso» y la pestaña Hoy marcada. Como no cambia nada del estado, no lleva
 * acciones.
 */
export const pantalla: PantallaWeb = {
  ruta: '/progreso',
  pagina: ({ aplicacion, dispositivo, parametros }) => {
    const dominio = parametros.get('dominio');
    if (dominio === null) {
      return rechazar('Falta el dominio de Progreso.');
    }
    pedirNombresAlAbrir(aplicacion, dominio);
    const modelo = aplicacion.abrirPantalla({ dispositivo, pantalla: 'progreso', dominio });
    if (!modelo.ok) {
      return modelo;
    }
    const tarjeta = aplicacion.tarjetaDeRangos({ dispositivo });
    if (!tarjeta.ok) {
      return tarjeta;
    }
    // `abrirPantalla` devuelve el modelo de cualquier pantalla: para `progreso` siempre es el de Progreso, pero el tipo no lo sabe.
    if (modelo.valor.pantalla !== 'progreso') {
      return rechazar('La aplicación no devolvió el modelo de Progreso.');
    }
    // Progreso solo lee: no lleva acciones, y la pestaña marcada es Hoy porque se llega desde ahí.
    return aceptar({ titulo: 'Progreso', cuerpo: cuerpoDeProgreso(modelo.valor, tarjeta.valor), pestana: 'hoy' });
  },
};
