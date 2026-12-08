import type {
  CatalogoParaElegir,
  PropuestaDeNombre,
  RejillaDeIconos,
} from '../../../aplicacion/mate/nombres-e-iconos-tipos.ts';
import { iconoDeObjetivo } from '../../iconos/icono.ts';
import { escapar } from '../../render/documento.ts';
import { rejillaDeIconos } from './rejilla-de-iconos.ts';
import { RUTA_DE_MATERIAL } from './vista.ts';
import type { RechazoDeLaCorreccion } from './vista-corregir.ts';
import { enlaceDeNombres, enlaceDeVerTodos, RUTA_DE_APROBAR_NOMBRES, RUTA_DE_NOMBRES } from './vista-iconos.ts';

// El cuerpo de la revisión «Nombres e iconos» (MATE-10.11, 10.14, 10.17), sin la aplicación: lo pinta `../mate-nombres.ts`.
// Maqueta: `docs/areas/PANT/maquetas/revision-icono.html`. Sin CSS nuevo: `.revision__fila`, `.tema`, `.objetivo`,
// `.rejilla`, `.marca` y `.marca--aviso` ya están en la hoja.

/** La fila abierta para corregir: la propuesta con lo que necesita su formulario. */
export interface FilaAbierta {
  /** Lo que lleva el formulario: la propuesta, o lo que escribió la persona si el guardado se rechazó. */
  readonly nombre: string;
  readonly icono: string;
  /** La rejilla de la fila (`verRejillaDeIconos`), con el nombre de cada icono; `iconos` vacía si no hay sugeridos. */
  readonly rejilla: RejillaDeIconos;
  /** El catálogo entero (`verTodosLosIconos`), solo si la rejilla no tiene sugeridos (MATE-10.14). */
  readonly catalogo?: CatalogoParaElegir;
  /** Solo si el guardado de esta fila se rechazó. */
  readonly rechazo?: RechazoDeLaCorreccion;
}

/** Todo lo que hace falta para pintar la revisión: las filas, cuál está abierta y su formulario. */
export interface VistaDeNombres {
  readonly dominio: string;
  /** Las filas, una por objetivo, en el orden de la aplicación (`abrirRevisionDeNombres`). */
  readonly propuestas: readonly PropuestaDeNombre[];
  /** La posición (desde 0) de la fila abierta; las demás van cerradas, con «Cambiar». */
  readonly abierta: number;
  readonly fila: FilaAbierta;
  /** El nombre de cada icono, para dibujar las filas cerradas y la vista previa (los de `fila.rejilla`). */
  readonly nombresDeLosIconos: Readonly<Record<string, string>>;
}

const FLECHA = '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';

const FRASE_CON_IA =
  'La IA propone un nombre corto y un icono para cada objetivo: cámbialos si quieres. Mientras no los apruebes, «Progreso» enseña los propuestos.';
const FRASE_SIN_IA =
  'Escribe un nombre corto y elige un icono para cada objetivo. «Progreso» enseña lo que escribas mientras no lo apruebes.';

/** Un campo oculto: lo que no se ve pero tiene que llegar al servidor con el formulario. */
function campoOculto(nombre: string, valor: string): string {
  return `<input type="hidden" name="${nombre}" value="${escapar(valor)}">`;
}

/** El motivo de un rechazo, con el `id` al que apunta el ancla de la redirección (`#error-<id>`). */
function motivoDelRechazo(id: string, motivo: string): string {
  return `<p class="campo__error" id="error-${id}" role="alert" tabindex="-1">${escapar(motivo)}</p>`;
}

/** El enlace de volver a Material, con la flecha de la maqueta. */
function enlaceDeVolver(dominio: string): string {
  const direccion = `${RUTA_DE_MATERIAL}?dominio=${encodeURIComponent(dominio)}`;
  return `<a class="boton boton--secundario boton--volver" href="${escapar(direccion)}">${FLECHA}Volver a Material</a>`;
}

/** Lo que se ve de una fila de un vistazo: el nombre o, si aún no tiene, su instrucción (MATE-10.14). */
const nombreParaVer = (fila: PropuestaDeNombre): string => (fila.nombre === '' ? fila.instruccion : fila.nombre);

/** El título de una fila, con su marca junto a él si la tiene (la propuesta de la IA que nadie ha cambiado). */
function tituloDeLaFila(fila: PropuestaDeNombre, posicion: number, total: number): string {
  const marca = fila.marca === '' ? '' : `<span class="marca marca--aviso">${escapar(fila.marca)}</span>`;
  const titulo = `<h2 id="objetivo-${String(posicion)}">Objetivo ${String(posicion)} de ${String(total)}</h2>`;
  return `<div class="revision__fila">${titulo}${marca}</div>`;
}

/** Una fila cerrada: el dibujo, el nombre y «Cambiar», que abre su fila. */
function filaCerrada(dominio: string, fila: PropuestaDeNombre): string {
  const nombre = escapar(nombreParaVer(fila));
  const direccion = escapar(enlaceDeNombres(dominio, fila.objetivo));
  return (
    `<div class="revision__fila"><span class="objetivo">${iconoDeObjetivo(fila.icono)}<span class="objetivo__nombre">${nombre}</span></span>` +
    `<a class="boton boton--secundario boton--ancho" href="${direccion}" aria-label="Cambiar el nombre y el icono de ${nombre}">Cambiar</a></div>`
  );
}

/** El campo del nombre: su etiqueta, la ayuda del máximo, el control y, si el rechazo es suyo, el motivo (MATE-10.17). */
function campoDelNombre(vista: VistaDeNombres, posicion: number): string {
  const { fila } = vista;
  const motivo = fila.rechazo?.control === 'nombre' ? fila.rechazo.motivo : undefined;
  const id = `nombre-${String(posicion)}`;
  const ayuda = `ayuda-${id}`;
  // Con error, el lector lo lee primero: va antes que la ayuda en `aria-describedby`.
  const descripcion = motivo === undefined ? ayuda : `error-nombre ${ayuda}`;
  const invalido = motivo === undefined ? '' : ' aria-invalid="true"';
  const control =
    `<input type="text" id="${id}" name="nombre" value="${escapar(fila.nombre)}" autocomplete="off" spellcheck="false"` +
    ` maxlength="${String(fila.rejilla.longitudMaximaDelNombre)}"${invalido} aria-describedby="${descripcion}">`;
  const texto = `<p class="texto-suave" id="${ayuda}">Hasta ${String(fila.rejilla.longitudMaximaDelNombre)} caracteres.</p>`;
  const error = motivo === undefined ? '' : motivoDelRechazo('nombre', motivo);
  const clase = motivo === undefined ? 'campo' : 'campo campo--error';
  return `<div class="${clase}"><label for="${id}">Nombre</label>${texto}${control}${error}</div>`;
}

/** Un ámbito del catálogo entero: su título y su rejilla, que el título nombra para el lector de pantalla. */
function ambitoDelCatalogo(
  ambito: { readonly ambito: string; readonly iconos: readonly string[] },
  posicion: number,
  vista: VistaDeNombres,
): string {
  const id = `ambito-${String(posicion)}`;
  const rejilla = rejillaDeIconos({
    campo: 'icono',
    iconos: ambito.iconos,
    elegido: vista.fila.icono,
    nombresDeLosIconos: vista.fila.catalogo?.nombresDeLosIconos ?? vista.nombresDeLosIconos,
    etiquetadaPor: id,
  });
  return `<h3 id="${id}">${escapar(ambito.ambito)}</h3>${rejilla}`;
}

/** Los iconos: los sugeridos con «Ver todos» debajo o, sin sugeridos, el catálogo entero por ámbitos (MATE-10.14). */
function apartadoDeLosIconos(vista: VistaDeNombres, objetivo: string): string {
  const { fila } = vista;
  const error = fila.rechazo?.control === 'icono' ? motivoDelRechazo('icono', fila.rechazo.motivo) : '';
  if (fila.rejilla.iconos.length === 0) {
    const ambitos = (fila.catalogo?.ambitos ?? []).map((ambito, posicion) =>
      ambitoDelCatalogo(ambito, posicion, vista),
    );
    return `<fieldset><legend class="etiqueta">Iconos</legend>${ambitos.join('')}</fieldset>${error}`;
  }
  const rejilla = rejillaDeIconos({
    campo: 'icono',
    iconos: fila.rejilla.iconos,
    elegido: fila.icono,
    nombresDeLosIconos: fila.rejilla.nombresDeLosIconos,
  });
  const verTodos = escapar(enlaceDeVerTodos(vista.dominio, objetivo, { desde: 'nombres' }));
  return (
    `<fieldset><legend class="etiqueta">Iconos que sugiere la IA</legend>${rejilla}</fieldset>${error}` +
    `<a class="boton boton--secundario boton--ancho" href="${verTodos}">Ver todos</a>`
  );
}

/** El formulario de la fila abierta: lo que escribe la persona y el botón de guardar. */
function formularioDeLaFila(vista: VistaDeNombres, fila: PropuestaDeNombre, posicion: number): string {
  const { rechazo } = vista.fila;
  // Un rechazo que no es de un campo va arriba del formulario, sin marcar ninguno.
  const general =
    rechazo !== undefined && rechazo.control === undefined ? motivoDelRechazo('general', rechazo.motivo) : '';
  return (
    `<form method="post" action="${RUTA_DE_NOMBRES}">` +
    campoOculto('dominio', vista.dominio) +
    campoOculto('objetivo', fila.objetivo) +
    general +
    campoDelNombre(vista, posicion) +
    apartadoDeLosIconos(vista, fila.objetivo) +
    '<button class="boton boton--ancho" type="submit">Guardar</button></form>'
  );
}

/** La fila abierta: su instrucción si aún no tiene nombre, la vista previa y el formulario. */
function filaAbierta(vista: VistaDeNombres, fila: PropuestaDeNombre, posicion: number): string {
  const instruccion = fila.nombre === '' ? `<p class="texto-suave">${escapar(fila.instruccion)}</p>` : '';
  const previa =
    `<div class="revision__fila"><span class="tema" aria-hidden="true">${iconoDeObjetivo(vista.fila.icono)}</span>` +
    '<p class="texto-suave">Así se verá en «Progreso», sin rango todavía.</p></div>';
  return instruccion + previa + formularioDeLaFila(vista, fila, posicion);
}

/** Una sección por fila (`posicion` desde 1): abierta o cerrada según la vista. */
function seccionDeLaFila(vista: VistaDeNombres, fila: PropuestaDeNombre, indice: number): string {
  const posicion = indice + 1;
  const cuerpo = indice === vista.abierta ? filaAbierta(vista, fila, posicion) : filaCerrada(vista.dominio, fila);
  const titulo = tituloDeLaFila(fila, posicion, vista.propuestas.length);
  return `<section class="bloque" aria-labelledby="objetivo-${String(posicion)}">${titulo}${cuerpo}</section>`;
}

/** El formulario de aprobar todas las filas a la vez (MATE-10.13). */
function formularioDeAprobar(dominio: string): string {
  return (
    `<form method="post" action="${RUTA_DE_APROBAR_NOMBRES}">${campoOculto('dominio', dominio)}` +
    '<button class="boton boton--ancho" type="submit">Aprobar los nombres y los iconos</button></form>'
  );
}

/**
 * La página entera como la maqueta, dentro de `<main class="pantalla">`:
 * - el enlace de volver `<a class="boton boton--secundario boton--volver" href="/material?dominio=<dominio>">` con la flecha de
 *   la maqueta y «Volver a Material»; `<h1>Nombres e iconos</h1>`;
 * - un `<p class="texto-suave">`: si alguna fila lleva `marca`, «La IA propone un nombre corto y un icono para cada objetivo:
 *   cámbialos si quieres. Mientras no los apruebes, «Progreso» enseña los propuestos.»; si ninguna, «Escribe un nombre corto y
 *   elige un icono para cada objetivo. «Progreso» enseña lo que escribas mientras no lo apruebes.»;
 * - una `<section class="bloque" aria-labelledby="objetivo-<n>">` por fila (n desde 1) con `<h2 id="objetivo-<n>">Objetivo <n> de
 *   <total></h2>` y, si la fila tiene `marca`, `<span class="marca marca--aviso"><marca></span>` junto al título en un
 *   `<div class="revision__fila">`;
 * - fila cerrada: `<span class="objetivo">` con el dibujo (`iconoDeObjetivo`) y `<span class="objetivo__nombre">` con el nombre
 *   o, si no tiene (`nombre` vacío), su `instruccion`; y `<a class="boton boton--secundario boton--ancho"
 *   href="enlaceDeNombres(dominio, objetivo)" aria-label="Cambiar el nombre y el icono de <nombre o instrucción>">Cambiar</a>`;
 * - fila abierta: si no tiene nombre, `<p class="texto-suave">` con su instrucción; la vista previa `<span class="tema"
 *   aria-hidden="true">` con el icono y «Así se verá en «Progreso», sin rango todavía.»; y un
 *   `<form method="post" action="/material/nombres">` (`RUTA_DE_NOMBRES`) con los ocultos `dominio` y `objetivo`, el campo del
 *   nombre (`<label for="nombre-<n>">Nombre</label>`, `maxlength` `rejilla.longitudMaximaDelNombre`, ayuda «Hasta N
 *   caracteres.» enlazada con `aria-describedby`; con rechazo de control `nombre`, `campo--error`, `aria-invalid` y el motivo
 *   en `<p class="campo__error" role="alert">`), la rejilla de iconos dentro de `<fieldset><legend class="etiqueta">Iconos que
 *   sugiere la IA</legend>` (campo `icono`, `rejillaDeIconos`; el elegido marcado) si `rejilla.iconos` no está vacía, y tras ella
 *   el rechazo del icono si lo hay y el enlace «Ver todos» (`enlaceDeVerTodos(dominio, objetivo, { desde: 'nombres' })`, clase
 *   `boton boton--secundario boton--ancho`); si está vacía, `fila.catalogo` por ámbitos (un `<h3 id>` y una rejilla con
 *   `etiquetadaPor` por ámbito, campo `icono`, elegido marcado) bajo el `<legend class="etiqueta">Iconos</legend>`; y un
 *   `<button class="boton boton--ancho" type="submit">Guardar</button>`;
 * - si no hay ninguna fila, en vez de las secciones, `<p class="texto-suave">No hay nombres ni iconos por revisar.</p>` y
 *   ni el botón de aprobar;
 * - al final, `<form method="post" action="/material/nombres/aprobar">` (`RUTA_DE_APROBAR_NOMBRES`) con el oculto `dominio` y
 *   `<button class="boton boton--ancho" type="submit">Aprobar los nombres y los iconos</button>`.
 * Todo texto de fuera, escapado con `escapar`. La instrucción solo se enseña de una fila sin nombre.
 */
export function cuerpoDeNombres(vista: VistaDeNombres): string {
  const hayIa = vista.propuestas.some((fila) => fila.marca !== '');
  const frase = `<p class="texto-suave">${hayIa ? FRASE_CON_IA : FRASE_SIN_IA}</p>`;
  const cabecera = `<main class="pantalla">${enlaceDeVolver(vista.dominio)}<h1>Nombres e iconos</h1>${frase}`;
  if (vista.propuestas.length === 0) {
    return `${cabecera}<p class="texto-suave">No hay nombres ni iconos por revisar.</p></main>`;
  }
  const secciones = vista.propuestas.map((fila, indice) => seccionDeLaFila(vista, fila, indice)).join('');
  return `${cabecera}${secciones}${formularioDeAprobar(vista.dominio)}</main>`;
}
