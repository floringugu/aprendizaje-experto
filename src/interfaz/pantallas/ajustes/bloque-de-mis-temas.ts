import type { OpcionDeTema, SelectorDeTema } from '../../../aplicacion/pant/temas.ts';
import { TEMAS_BASE } from '../../../dominio/pant/temas-de-fabrica.ts';
import { escapar } from '../../render/documento.ts';
import { CAMPO_DE_LA_BASE, CAMPO_DEL_REEMPLAZO } from '../temas/borrador-del-editor.ts';

// El bloque «Mis temas» de Ajustes (PANT-5.1, PANT-7, PANT-8): crear un tema, y por cada tema personal editarlo, exportarlo,
// renombrarlo y borrarlo; e importar uno de un fichero. Va detrás del selector (`bloque-del-tema.ts`). Las acciones y los
// recursos a los que apuntan están en `acciones-de-temas.ts`. La maqueta `ajustes.html` no lo tiene: usa las clases de
// `.campo`, `.boton` y las de `componentes/temas.css`.

/** A donde envía el formulario de renombrar (`POST`): `nombre` y `nuevoNombre`. */
export const RUTA_DE_RENOMBRAR_TEMA = '/temas/renombrar';
/** A donde envía el formulario de borrar (`POST`): `nombre`. */
export const RUTA_DE_BORRAR_TEMA = '/temas/borrar';
/** A donde envía el formulario de importar (`POST`, multipart): el campo `CAMPO_DEL_FICHERO_DE_TEMA`. */
export const RUTA_DE_IMPORTAR_TEMA = '/temas/importar';
/** El recurso con el fichero de un tema personal (`GET`, `?nombre=`). */
export const RUTA_DE_EXPORTAR_TEMA = '/temas/exportar';

/** El nombre del campo con el tema al que se refiere un formulario de renombrar o borrar, o el parámetro de exportar. */
export const CAMPO_DEL_NOMBRE_DEL_TEMA = 'nombre';
/** El nombre del campo con el nombre nuevo, en el formulario de renombrar. */
export const CAMPO_DEL_NOMBRE_NUEVO = 'nuevoNombre';
/** El nombre del campo del fichero que se importa. */
export const CAMPO_DEL_FICHERO_DE_TEMA = 'fichero';

/** Lo que pinta el bloque: el selector (de él salen los temas personales) y el motivo, sin escapar, del último renombrar, borrar o importar rechazado. */
export interface VistaDeMisTemas {
  readonly selector: SelectorDeTema;
  readonly rechazo?: string | undefined;
}

/** La página del editor, a donde llevan «Crear un tema» (con `base`) y «Editar» (con `reemplaza`). */
const RUTA_DEL_EDITOR = '/temas/editar';

/** El motivo del último rechazo, con el foco en él: las acciones redirigen a `#error-temas`. Sin rechazo, nada. */
function parrafoDelRechazo(rechazo: string | undefined): string {
  return rechazo === undefined
    ? ''
    : `<p class="campo__error" id="error-temas" role="alert" tabindex="-1">${escapar(rechazo)}</p>`;
}

/** Crear: un `GET` al editor con la base elegida, que no guarda nada hasta que la persona pulsa guardar en él. */
function formularioDeCrear(): string {
  const bases = TEMAS_BASE.map((base) => `<option value="${base}">${base}</option>`).join('');
  return (
    `<form class="campo" method="get" action="${RUTA_DEL_EDITOR}">` +
    '<label for="base-del-tema-nuevo">Crear un tema a partir de</label>' +
    `<select id="base-del-tema-nuevo" name="${CAMPO_DE_LA_BASE}">${bases}</select>` +
    '<button class="boton boton--ancho" type="submit">Crear un tema</button></form>'
  );
}

/** El campo oculto con el nombre del tema, que escribió la persona: va escapado en el atributo. */
function campoOcultoDelNombre(nombre: string): string {
  return `<input type="hidden" name="${CAMPO_DEL_NOMBRE_DEL_TEMA}" value="${escapar(nombre)}">`;
}

/** La dirección de `ruta` con un solo parámetro, ya escapada para un atributo: `URLSearchParams` codifica el nombre. */
function direccionConElNombre(ruta: string, parametro: string, nombre: string): string {
  return escapar(`${ruta}?${new URLSearchParams({ [parametro]: nombre }).toString()}`);
}

/** El nombre accesible de un botón o enlace de un tema: empieza por el texto visible y dice de qué tema es: `Borrar «Bosque»`. */
function etiquetaDeLaAccion(accion: string, nombre: string): string {
  return `aria-label="${escapar(`${accion} «${nombre}»`)}"`;
}

/** Renombrar: el nombre viejo va oculto y el nuevo lo escribe la persona; `indice` hace único el `id` de cada tema. */
function formularioDeRenombrar(nombre: string, indice: number): string {
  const id = `nuevo-nombre-${String(indice)}`;
  return (
    `<form class="campo" method="post" action="${RUTA_DE_RENOMBRAR_TEMA}">${campoOcultoDelNombre(nombre)}` +
    `<label for="${id}">Nuevo nombre</label>` +
    `<input id="${id}" name="${CAMPO_DEL_NOMBRE_NUEVO}" type="text" autocomplete="off" required>` +
    `<button class="boton boton--secundario boton--ancho" type="submit" ${etiquetaDeLaAccion('Renombrar', nombre)}>Renombrar</button></form>`
  );
}

/** Borrar: el botón y, debajo, lo que pasa si el tema era el elegido y cómo no perderlo. */
function formularioDeBorrar(nombre: string): string {
  return (
    `<form class="campo tema-personal__borrar" method="post" action="${RUTA_DE_BORRAR_TEMA}">${campoOcultoDelNombre(nombre)}` +
    `<button class="boton boton--secundario boton--ancho" type="submit" ${etiquetaDeLaAccion('Borrar', nombre)}>Borrar</button>` +
    '<p class="texto-suave">Si es el tema que usas, vuelve Base. Puedes exportarlo antes.</p></form>'
  );
}

/** Un tema personal plegado: el nombre es el `<summary>` y lo que se puede hacer con él, dentro. */
function temaPersonal(opcion: OpcionDeTema, indice: number): string {
  const renombrar = opcion.puedeRenombrarse ? formularioDeRenombrar(opcion.nombre, indice) : '';
  const borrar = opcion.puedeBorrarse ? formularioDeBorrar(opcion.nombre) : '';
  return (
    `<li><details class="tema-personal"><summary>${escapar(opcion.nombre)}</summary>` +
    `<a class="boton boton--secundario" href="${direccionConElNombre(RUTA_DEL_EDITOR, CAMPO_DEL_REEMPLAZO, opcion.nombre)}" ${etiquetaDeLaAccion('Editar', opcion.nombre)}>Editar</a>` +
    `<a class="boton boton--secundario" href="${direccionConElNombre(RUTA_DE_EXPORTAR_TEMA, CAMPO_DEL_NOMBRE_DEL_TEMA, opcion.nombre)}" download ${etiquetaDeLaAccion('Exportar', opcion.nombre)}>Exportar</a>` +
    `${renombrar}${borrar}</details></li>`
  );
}

/** La lista de los personales, en el orden del selector; sin ninguno, nada (no hay lista vacía que leer). */
function listaDeTemasPersonales(personales: readonly OpcionDeTema[]): string {
  return personales.length === 0
    ? ''
    : `<ul class="temas-personales">${personales.map((opcion, indice) => temaPersonal(opcion, indice)).join('')}</ul>`;
}

const AYUDA_DE_IMPORTAR =
  'Elige un fichero .json exportado desde aquí. Antes de guardarlo lo repasas y puedes cambiarle el nombre.';

/** Importar: un `POST` multipart que no guarda nada, lleva el fichero al editor para repasarlo. */
function formularioDeImportar(): string {
  return (
    `<form class="campo" method="post" action="${RUTA_DE_IMPORTAR_TEMA}" enctype="multipart/form-data">` +
    '<label for="fichero-de-tema">Importar un tema</label>' +
    `<input id="fichero-de-tema" name="${CAMPO_DEL_FICHERO_DE_TEMA}" type="file" accept=".json,application/json" required aria-describedby="ayuda-fichero-de-tema">` +
    `<p class="texto-suave" id="ayuda-fichero-de-tema">${AYUDA_DE_IMPORTAR}</p>` +
    '<button class="boton boton--ancho" type="submit">Importar el tema</button></form>'
  );
}

/**
 * El bloque, como `<section class="bloque mis-temas" aria-labelledby="titulo-mis-temas">` con, en este orden:
 * - `<h2 id="titulo-mis-temas">Mis temas</h2>`;
 * - si hay `rechazo`, `<p class="campo__error" id="error-temas" role="alert" tabindex="-1">` con el motivo escapado
 *   (`escapar`): las acciones redirigen a `/ajustes#error-temas`;
 * - crear: `<form class="campo" method="get" action="/temas/editar">` con `<label for="base-del-tema-nuevo">Crear un tema a
 *   partir de</label>`, un `<select id="base-del-tema-nuevo" name="base">` con los cuatro temas de fábrica (`TEMAS_BASE`,
 *   de `dominio/pant/temas-de-fabrica.ts`) y el botón `<button class="boton boton--ancho" type="submit">Crear un tema</button>`;
 * - si hay temas personales (`opcion.personal`), un `<ul class="temas-personales">` con un `<li>` por tema, en el orden del
 *   selector, y en él un `<details class="tema-personal">` cuyo `<summary>` es el nombre (escapado). Dentro:
 *   `<a class="boton boton--secundario" href="/temas/editar?reemplaza=NOMBRE" aria-label="Editar «NOMBRE»">Editar</a>` y
 *   `<a class="boton boton--secundario" href="RUTA_DE_EXPORTAR_TEMA?nombre=NOMBRE" download aria-label="Exportar
 *   «NOMBRE»">Exportar</a>` (el nombre codificado con `URLSearchParams`, y escapado el atributo entero); un formulario `POST`
 *   a `RUTA_DE_RENOMBRAR_TEMA` con un campo oculto `nombre`, `<label for="nuevo-nombre-N">Nuevo nombre</label>` y `<input
 *   id="nuevo-nombre-N" name="nuevoNombre" type="text" autocomplete="off" required>` (`N` el índice, para que los `id` no se
 *   repitan) y el botón `<button class="boton boton--secundario boton--ancho" type="submit" aria-label="Renombrar
 *   «NOMBRE»">Renombrar</button>`; y otro `POST` a `RUTA_DE_BORRAR_TEMA` (`<form class="campo tema-personal__borrar">`) con el
 *   campo oculto `nombre`, el botón `<button class="boton boton--secundario boton--ancho" type="submit" aria-label="Borrar
 *   «NOMBRE»">Borrar</button>` y, debajo, `<p class="texto-suave">Si es el tema que usas, vuelve Base. Puedes exportarlo
 *   antes.</p>`. El `aria-label` de los cuatro lleva el nombre escapado y empieza por el texto visible. Solo se pinta lo
 *   que `puedeRenombrarse` y `puedeBorrarse` dejan (PANT-8.5: los temas de fábrica no salen aquí, no son personales);
 * - importar: `<form class="campo" method="post" action="RUTA_DE_IMPORTAR_TEMA" enctype="multipart/form-data">` con
 *   `<label for="fichero-de-tema">Importar un tema</label>`, `<input id="fichero-de-tema" name="fichero" type="file"
 *   accept=".json,application/json" required aria-describedby="ayuda-fichero-de-tema">`, `<p class="texto-suave"
 *   id="ayuda-fichero-de-tema">Elige un fichero .json exportado desde aquí. Antes de guardarlo lo repasas y puedes cambiarle
 *   el nombre.</p>` y el botón «Importar el tema».
 * Todo texto que escribe la persona (el nombre de un tema) va escapado.
 */
export function cuerpoDelBloqueDeMisTemas(vista: VistaDeMisTemas): string {
  const personales = vista.selector.opciones.filter((opcion) => opcion.personal);
  return (
    '<section class="bloque mis-temas" aria-labelledby="titulo-mis-temas"><h2 id="titulo-mis-temas">Mis temas</h2>' +
    parrafoDelRechazo(vista.rechazo) +
    formularioDeCrear() +
    listaDeTemasPersonales(personales) +
    formularioDeImportar() +
    '</section>'
  );
}
