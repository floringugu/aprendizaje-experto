import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { Fase } from '../../aplicacion/mast/dominio.ts';
import type { DominioDeHoy, ModeloDeHoy, ObjetivoDeHoy } from '../../aplicacion/pant/pantallas.ts';
import { cuerpoDelBloqueDelAviso } from '../render/bloque-del-aviso.ts';
import { escapar } from '../render/documento.ts';
import type { PantallaWeb } from '../render/pantalla-web.ts';

// Hoy (§17.6), en `/`: los dominios, el diagnóstico pendiente, los repasos y la fase. Maqueta:
// `docs/areas/PANT/maquetas/hoy.html`. Sin elogios, plazos ni fechas de fin (§17.7).

/** Los fondos de los bloques, por turnos: el dominio `n` lleva el color `n` módulo cuatro. */
const COLORES = ['menta', 'melocoton', 'cielo', 'limon'] as const;

const TEXTO_DE_LA_FASE: Readonly<Record<Fase, string>> = {
  // Inalcanzable: con el diagnóstico pendiente el dominio sale como `diagnostico_pendiente` (DIAG-1.1). El tipo la pide.
  diagnostico: 'Fase: diagnóstico',
  novato: 'Fase: novato',
  intermedio: 'Fase: intermedio',
  avanzado_experto: 'Fase: avanzado y experto',
};

/** Cada estado de un objetivo en la ruta, con su marca: solo «Dominado» lleva el color de «hecho». */
const MARCA_DEL_OBJETIVO: Readonly<Record<ObjetivoDeHoy['estado'], string>> = {
  dominado: '<span class="marca marca--hecho">Dominado</span>',
  abierto: '<span class="marca">En práctica</span>',
  cerrado: '<span class="marca">Sin empezar</span>',
};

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

function listaDeObjetivos(objetivos: readonly ObjetivoDeHoy[]): string {
  const filas = objetivos.map(
    ({ objetivo, estado }) => `<li><span>${escapar(objetivo)}</span>${MARCA_DEL_OBJETIVO[estado]}</li>`,
  );
  return `<ul class="lista">${filas.join('')}</ul>`;
}

/** Lo que va debajo del título de un dominio y su marca, según su estado (DIAG-1.1: con el diagnóstico pendiente, nada más). */
function detalleDelDominio(dominio: DominioDeHoy): string {
  switch (dominio.estado) {
    case 'diagnostico_pendiente':
      return (
        '<p>Antes de practicar, el diagnóstico mide con preguntas el conocimiento previo de este dominio.</p>' +
        enlaceDelDiagnostico(dominio.dominio, 'Empezar el diagnóstico')
      );
    case 'en_curso':
      return (
        listaDeObjetivos(dominio.objetivos) +
        (dominio.repasosPendientes ? '<p>Tiene repasos para hoy.</p>' : '') +
        bloqueDelExamenFinal(dominio.dominio, dominio.examenFinal) +
        botonDeLaPractica(dominio.dominio, 'Empezar la práctica')
      );
    case 'no_se_puede_abrir':
      return `<p>${escapar(dominio.motivo)}</p>`;
  }
}

/** La marca que va a la derecha del título de un dominio; un dominio que no se puede abrir no lleva ninguna. */
function marcaDelDominio(dominio: DominioDeHoy): string {
  switch (dominio.estado) {
    case 'diagnostico_pendiente':
      return '<span class="marca marca--aviso">Diagnóstico pendiente</span>';
    case 'en_curso':
      return `<span class="marca">${TEXTO_DE_LA_FASE[dominio.fase]}</span>`;
    case 'no_se_puede_abrir':
      return '';
  }
}

function seccionDelDominio(dominio: DominioDeHoy, posicion: number): string {
  // El color da la vuelta al llegar al último; el `?? 'menta'` solo contenta a `noUncheckedIndexedAccess`.
  const color = COLORES[posicion % COLORES.length] ?? 'menta';
  // El `id` sale de la posición y no del nombre: un nombre con espacios no vale como `id` ni en `aria-labelledby`.
  const id = `dominio-${String(posicion)}`;
  return (
    `<section class="bloque bloque--${color}" aria-labelledby="${id}">` +
    `<div class="fila"><h2 id="${id}">${escapar(dominio.dominio)}</h2>${marcaDelDominio(dominio)}</div>` +
    `${detalleDelDominio(dominio)}</section>`
  );
}

/**
 * El `<main class="pantalla">` de Hoy, con el `<h1>Hoy</h1>` y un `<section class="bloque bloque--<color>">` por
 * dominio, con los colores menta, melocotón, cielo y limón por turnos, en ese orden. Cada sección lleva el
 * nombre del dominio en su `<h2>` (con `aria-labelledby`) y:
 * - `diagnostico_pendiente`: la marca «Diagnóstico pendiente» (`marca--aviso`), «Antes de practicar, el
 *   diagnóstico mide con preguntas el conocimiento previo de este dominio.» y el botón «Empezar el
 *   diagnóstico»;
 * - `en_curso`: la marca «Fase: novato», «Fase: intermedio» o «Fase: avanzado y experto»; la lista de
 *   objetivos con «Dominado» (`marca--hecho`), «En práctica» (`abierto`) o «Sin empezar» (`cerrado`); «Tiene
 *   repasos para hoy.» si los hay; con `examenFinal` `al_dominar_todos`, `<p>El examen final aparece al dominar todos los
 *   objetivos.</p>`; con `ofrecido`, `<p>Has dominado todos los objetivos.</p>` y el enlace `<a class="boton boton--ancho"
 *   href="/examen?dominio=<dominio>">Examen final</a>` (como `docs/areas/TARE/maquetas/dominio-listo.html`; el dominio con
 *   `encodeURIComponent` y escapado), los dos antes del botón; sin `examenFinal`, nada de esto; y el botón «Empezar la práctica»;
 * - `no_se_puede_abrir`: el motivo, sin botón.
 * «Empezar el diagnóstico» es un enlace `boton boton--ancho` a `/practica?dominio=<dominio>`; «Empezar la práctica»,
 * un formulario `POST /practica/empezar` con `dominio` oculto, porque empieza una sesión. Sin dominios, «Aún no hay
 * ningún dominio: añade tu material en la pestaña Material.».
 * Con `modelo.aviso` (la primera vez en una instalación nueva, PANT-9.1), `cuerpoDelBloqueDelAviso(modelo.aviso)` va justo
 * detrás del `<h1>` y antes de los dominios, o de «Aún no hay ningún dominio…». Sin `aviso`, el cuerpo es el de siempre.
 */
export function cuerpoDeHoy(modelo: ModeloDeHoy): string {
  const secciones = modelo.dominios.length === 0 ? SIN_DOMINIOS : modelo.dominios.map(seccionDelDominio).join('');
  // El aviso va delante de los dominios: es lo primero que se lee la primera vez, y sin él el HTML no cambia.
  const aviso = modelo.aviso === undefined ? '' : cuerpoDelBloqueDelAviso(modelo.aviso);
  return `<main class="pantalla"><h1>Hoy</h1>${aviso}${secciones}</main>`;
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
