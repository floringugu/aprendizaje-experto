import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { DominioDeHoy, ModeloDeHoy } from '../../aplicacion/pant/pantallas.ts';
import { bloqueDeLaTarjeta } from '../render/bloque-de-la-tarjeta.ts';
import { cuerpoDelBloqueDelAviso } from '../render/bloque-del-aviso.ts';
import { escapar } from '../render/documento.ts';
import type { PantallaWeb } from '../render/pantalla-web.ts';
import { claseDeColor } from '../render/parada-de-objetivo.ts';

// Hoy (§17.6), en `/`: los dominios con su fase, el diagnóstico pendiente y los repasos. Maquetas:
// `docs/areas/PANT/maquetas/hoy-fases.html` y `hoy-primera-vez.html`. Sin elogios, plazos ni fechas de fin (§17.7).

const SIN_DOMINIOS = '<p>Aún no hay ningún dominio: añade tu material en la pestaña Material.</p>';

/** El enlace «Empezar el diagnóstico»: un `GET` a la práctica del dominio. El nombre, escapado y con `encodeURIComponent`. */
function enlaceDelDiagnostico(dominio: string, texto: string): string {
  const enlace = `/practica?dominio=${escapar(encodeURIComponent(dominio))}`;
  return `<a class="boton boton--ancho" href="${enlace}">${texto}</a>`;
}

/**
 * Lo que Hoy dice del examen final de un dominio en curso (TARE-2.1, TARE-2.2): el aviso de que aparece al dominar todos
 * los objetivos, o el enlace al examen cuando se ofrece. Sin `examenFinal`, nada. El enlace es un `GET` porque `/examen`
 * solo enseña la pantalla: el examen empieza con un `POST` desde ahí.
 */
function bloqueDelExamenFinal(dominio: string, examenFinal: 'ofrecido' | 'al_dominar_todos' | undefined): string {
  if (examenFinal === undefined) {
    return '';
  }
  if (examenFinal === 'al_dominar_todos') {
    return '<p>El examen final aparece al dominar todos los objetivos.</p>';
  }
  const enlace = `/examen?dominio=${escapar(encodeURIComponent(dominio))}`;
  return `<p>Has dominado todos los objetivos.</p><a class="boton boton--ancho" href="${enlace}">Examen final</a>`;
}

/**
 * El botón «Empezar la práctica»: un formulario `POST` a `/practica/empezar`, no un enlace, porque empezar una sesión
 * cambia el estado y un `GET` no debe hacerlo. El dominio va en un campo oculto, escapado como atributo.
 */
function botonDeLaPractica(dominio: string, texto: string): string {
  return (
    '<form method="post" action="/practica/empezar">' +
    `<input type="hidden" name="dominio" value="${escapar(dominio)}">` +
    `<button class="boton boton--ancho" type="submit">${texto}</button></form>`
  );
}

const CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

/**
 * La cabecera de un dominio: un enlace a su «Progreso» con el nombre, su fase y un chevron (PANT-10.1, PANT-10.3), o un `<div>` sin
 * enlace si el dominio no se puede abrir. El color de la fase va en la clase de la cabecera y el `id` del `<h2>` sale de la posición.
 */
function cabeceraDelDominio(dominio: DominioDeHoy, id: string): string {
  const titulo = `<h2 id="${id}">${escapar(dominio.dominio)}</h2>`;
  if (dominio.estado === 'no_se_puede_abrir') {
    return `<div class="dominio__cabecera">${titulo}</div>`;
  }
  const color = dominio.rango === undefined ? '' : claseDeColor(dominio.rango.color);
  const clase = color === '' ? 'dominio__cabecera' : `dominio__cabecera ${color}`;
  const nombre = dominio.rango?.nombre;
  const fase = nombre === undefined ? '' : `<span class="dominio__fase">${escapar(nombre)}</span>`;
  const enlace = `/progreso?dominio=${escapar(encodeURIComponent(dominio.dominio))}`;
  return `<a class="${clase}" href="${enlace}">${titulo}${fase}${CHEVRON}</a>`;
}

/** Lo que va debajo de la cabecera de un dominio, según su estado (DIAG-1.1: con el diagnóstico pendiente, solo el diagnóstico). */
function detalleDelDominio(dominio: DominioDeHoy): string {
  switch (dominio.estado) {
    case 'diagnostico_pendiente':
      return (
        '<div class="marcas"><span class="marca marca--aviso">Diagnóstico pendiente</span></div>' +
        '<p>Antes de practicar, el diagnóstico mide con preguntas el conocimiento previo de este dominio.</p>' +
        enlaceDelDiagnostico(dominio.dominio, 'Empezar el diagnóstico')
      );
    case 'en_curso':
      return (
        (dominio.repasosPendientes ? '<p>Tiene repasos para hoy.</p>' : '') +
        bloqueDelExamenFinal(dominio.dominio, dominio.examenFinal) +
        botonDeLaPractica(dominio.dominio, 'Empezar la práctica')
      );
    case 'no_se_puede_abrir':
      return `<p>${escapar(dominio.motivo)}</p>`;
  }
}

function seccionDelDominio(dominio: DominioDeHoy, posicion: number): string {
  // El `id` sale de la posición y no del nombre: un nombre con espacios no vale como `id` ni en `aria-labelledby`.
  const id = `dominio-${String(posicion)}`;
  return (
    `<section class="bloque" aria-labelledby="${id}">` +
    `${cabeceraDelDominio(dominio, id)}${detalleDelDominio(dominio)}</section>`
  );
}

/**
 * El `<main class="pantalla">` de Hoy, con el `<h1>Hoy</h1>` y, por este orden: el bloque del aviso (`modelo.aviso`), el de la
 * tarjeta de los rangos (`modelo.tarjetaDeRangos`, `bloqueDeLaTarjeta` de `../render/bloque-de-la-tarjeta.ts`, justo detrás del
 * aviso; PANT-12.1) y un `<section class="bloque" aria-labelledby="dominio-<n>">` por dominio, todos del mismo color (sin
 * `bloque--<color>`). Sin `aviso` ni `tarjetaDeRangos`, no sale su bloque. Maqueta: `hoy-fases.html` y `hoy-primera-vez.html`.
 * La cabecera de cada dominio sale de `dominio.rango` y es, para `diagnostico_pendiente` y `en_curso`:
 * `<a class="dominio__cabecera <clase>" href="/progreso?dominio=<dominio con encodeURIComponent y escapado>"><h2 id="dominio-<n>">
 * <dominio escapado></h2>[<span class="dominio__fase"><rango.nombre></span>]<svg viewBox="0 0 24 24" aria-hidden="true"><path
 * d="M9 5l7 7-7 7"/></svg></a>`. `<clase>` es `claseDeColor(rango.color)` (`../render/parada-de-objetivo.ts`), vacía sin `rango` o con
 * `sin-rango` (entonces no hay `fase--…` y la clase es solo `dominio__cabecera`), y el `<span class="dominio__fase">` solo sale si
 * `rango.nombre` existe («Novato», «Intermedio»…, escrito). Para `no_se_puede_abrir`, la cabecera es un `<div
 * class="dominio__cabecera"><h2 id=…>` sin enlace ni chevron. Ya no hay marca «Fase: …» ni lista de objetivos. Debajo de la cabecera:
 * - `diagnostico_pendiente`: `<div class="marcas"><span class="marca marca--aviso">Diagnóstico pendiente</span></div>`, «Antes de
 *   practicar, el diagnóstico mide con preguntas el conocimiento previo de este dominio.» y el botón «Empezar el diagnóstico»;
 * - `en_curso`: «Tiene repasos para hoy.» si los hay; con `examenFinal` `al_dominar_todos`, `<p>El examen final aparece al dominar
 *   todos los objetivos.</p>`; con `ofrecido`, `<p>Has dominado todos los objetivos.</p>` y el enlace `<a class="boton
 *   boton--ancho" href="/examen?dominio=<dominio>">Examen final</a>` (el dominio con `encodeURIComponent` y escapado), los dos antes
 *   del botón; sin `examenFinal`, nada de esto; y el botón «Empezar la práctica»;
 * - `no_se_puede_abrir`: el motivo, sin botón.
 * «Empezar el diagnóstico» es un enlace `boton boton--ancho` a `/practica?dominio=<dominio>`; «Empezar la práctica», un formulario
 * `POST /practica/empezar` con `dominio` oculto, porque empieza una sesión. Sin dominios, «Aún no hay ningún dominio: añade tu
 * material en la pestaña Material.».
 */
export function cuerpoDeHoy(modelo: ModeloDeHoy): string {
  const secciones = modelo.dominios.length === 0 ? SIN_DOMINIOS : modelo.dominios.map(seccionDelDominio).join('');
  // El aviso y, detrás, la tarjeta van delante de los dominios: es lo primero que se lee la primera vez, y sin ellos el HTML no cambia.
  const aviso = modelo.aviso === undefined ? '' : cuerpoDelBloqueDelAviso(modelo.aviso);
  const tarjeta = modelo.tarjetaDeRangos === undefined ? '' : bloqueDeLaTarjeta(modelo.tarjetaDeRangos);
  return `<main class="pantalla"><h1>Hoy</h1>${aviso}${tarjeta}${secciones}</main>`;
}

/** La pantalla Hoy: el modelo de `abrirPantalla`, con la pestaña Hoy marcada. */
export const pantalla: PantallaWeb = {
  ruta: '/',
  pagina: ({ aplicacion, dispositivo }) => {
    const modelo = aplicacion.abrirPantalla({ dispositivo, pantalla: 'hoy' });
    if (!modelo.ok) {
      return modelo;
    }
    // `abrirPantalla` devuelve el modelo de cualquier pantalla: para `hoy` siempre es el de Hoy, pero el tipo no lo sabe.
    if (modelo.valor.pantalla !== 'hoy') {
      return rechazar('La aplicación no devolvió el modelo de Hoy.');
    }
    return aceptar({ titulo: 'Hoy', cuerpo: cuerpoDeHoy(modelo.valor), pestana: 'hoy' });
  },
};
