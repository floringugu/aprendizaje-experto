import type {
  AvisoDeTema,
  BorradorDeTema,
  CampoEditable,
  EditorDeTema,
  ModoDeColor,
  NombreDeTemaBase,
  RevisionDeTema,
} from '../../../aplicacion/pant/temas.ts';
import { CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA } from '../../cliente/editor-de-tema.ts';
import { escapar } from '../../render/documento.ts';
import {
  CAMPO_DE_LA_BASE,
  CAMPO_DEL_NOMBRE,
  CAMPO_DEL_REEMPLAZO,
  colorDelCampo,
  conElColor,
  conElModo,
  parametrosDelEditor,
} from './borrador-del-editor.ts';
import { etiquetaDelColor, textoDelAviso } from './textos-de-temas.ts';

// El editor de un tema personal (PANT-5 y PANT-6). No hay maqueta: el CSS común (`componentes/temas.css`) sale de la de Ajustes.

/** Lo que pinta el editor. */
export interface VistaDelEditor {
  readonly editor: EditorDeTema;
  /** La revisión del borrador que se pinta: la vista previa y los avisos de la comprobación. */
  readonly revision: RevisionDeTema;
  readonly base: NombreDeTemaBase;
  /** El modo de la vista previa que viene marcado: sin JavaScript, el que había al recargar el editor. */
  readonly modo: ModoDeColor;
  /** Lo que lleva el campo del nombre. */
  readonly nombre: string;
  /** El nombre del tema guardado que se edita; sin él, es un tema nuevo. */
  readonly reemplaza?: string | undefined;
  /** El motivo con el que la aplicación rechazó el último guardado, sin escapar. */
  readonly rechazo?: string | undefined;
}

/** Los dos hijos del editor que el cliente vuelve a pedir al cambiar un color: la hoja de la vista previa y el bloque de avisos. */
export const ID_DE_LA_HOJA_DE_LA_VISTA_PREVIA = 'hoja-de-la-vista-previa';
export const ID_DE_LOS_AVISOS = 'avisos';

// Las rutas son las de `pant-temas.ts`, escritas aquí porque ese módulo importa este y no se pueden importar entre sí.
const RUTA_DEL_EDITOR = '/temas/editar';
const RUTA_DE_LA_VISTA_PREVIA = '/temas/vista-previa.css';
const RUTA_DE_GUARDAR = '/temas/guardar';
const RUTA_DE_AJUSTES = '/ajustes';

/** Cómo se llama cada campo de color en su etiqueta. */
const ETIQUETAS_DE_CAMPO: Readonly<Record<CampoEditable, string>> = {
  fondo: 'Fondo',
  acento: 'Acento',
  'bloque-melocoton': 'Bloque melocotón',
  'bloque-menta': 'Bloque menta',
  'bloque-cielo': 'Bloque cielo',
  'bloque-limon': 'Bloque limón',
};

/** Los cuatro bloques de la vista previa: la variante de `.bloque` y su texto. */
const BLOQUES_DE_LA_VISTA_PREVIA: readonly (readonly [string, string])[] = [
  ['melocoton', 'Melocotón'],
  ['menta', 'Menta'],
  ['cielo', 'Cielo'],
  ['limon', 'Limón'],
];

/** La ayuda que va bajo la etiqueta de un campo de color, si la tiene: el campo la enlaza con `aria-describedby`. */
const AYUDAS_DE_CAMPO: Readonly<Partial<Record<CampoEditable, string>>> = {
  acento: 'Es el color del botón principal y de la opción elegida.',
};

const TEXTO_SIN_AVISOS =
  'El tema pasa la comprobación en claro y en oscuro: contraste de textos y bordes, y colores distinguibles con deuteranopia y protanopia.';
const TEXTO_CON_AVISOS = 'Mientras haya avisos, el tema no se guarda.';

const ETIQUETAS_DE_MODO: Readonly<Record<ModoDeColor, string>> = { claro: 'Claro', oscuro: 'Oscuro' };

/**
 * Los parámetros del editor tal como van en una URL dentro de un atributo HTML: `&` escapado. Con `conModo` llevan el modo de
 * la vista: los enlaces que recargan el editor lo necesitan para no volver a claro; la hoja de la vista previa no, porque no
 * depende de él (y el cliente tampoco lo manda al pedirla).
 */
function consultaEscapada(vista: VistaDelEditor, borrador: BorradorDeTema, conModo: boolean): string {
  const parametros = parametrosDelEditor({ ...borrador, base: vista.base }, vista.nombre, vista.reemplaza);
  return escapar((conModo ? conElModo(parametros, vista.modo) : parametros).toString());
}

/**
 * Lo que sigue a un aviso: si falla un texto sobre un bloque y hay propuesta para ese bloque, el enlace que pone el color
 * propuesto. El campo de la propuesta es el del fondo del texto (`bloque-menta`…), porque solo se propone para bloques.
 * El espacio duro evita que «Usar» y el color se separen en dos líneas; el `aria-label` empieza por el texto visible y dice
 * a qué bloque se aplica, porque leído suelto «Usar #a1b2c3» no dice nada.
 */
function enlaceDeLaPropuesta(vista: VistaDelEditor, aviso: AvisoDeTema): string {
  if (aviso.tipo !== 'contraste_de_texto') {
    return '';
  }
  const propuesta = vista.revision.propuestas.find(({ campo }) => campo === aviso.fondo);
  if (propuesta === undefined) {
    return '';
  }
  const borrador = conElColor(vista.editor.borrador, propuesta.campo, propuesta.color);
  const consulta = consultaEscapada(vista, borrador, true);
  const etiqueta = `Usar ${propuesta.color} en ${etiquetaDelColor(aviso.fondo)}`;
  return `<a class="enlace-de-propuesta" href="${RUTA_DEL_EDITOR}?${consulta}" aria-label="${escapar(etiqueta)}">Usar&nbsp;${propuesta.color}</a>`;
}

function elementoDelAviso(vista: VistaDelEditor, aviso: AvisoDeTema): string {
  return `<li>${escapar(textoDelAviso(aviso))}${enlaceDeLaPropuesta(vista, aviso)}</li>`;
}

/** `base` y, si se edita un tema guardado, `reemplaza`: lo que el editor no deja cambiar. */
function camposOcultos(vista: VistaDelEditor): string {
  const base = `<input type="hidden" name="${CAMPO_DE_LA_BASE}" value="${escapar(vista.base)}">`;
  const reemplaza =
    vista.reemplaza === undefined
      ? ''
      : `<input type="hidden" name="${CAMPO_DEL_REEMPLAZO}" value="${escapar(vista.reemplaza)}">`;
  return base + reemplaza;
}

/** El campo del nombre; con un rechazo del guardado, lo señala y lleva el motivo detrás. */
function bloqueDelNombre(vista: VistaDelEditor): string {
  const { rechazo } = vista;
  const conError = rechazo !== undefined;
  const atributosDelError = conError ? ' aria-invalid="true" aria-describedby="error-nombre"' : '';
  const parrafoDelError = conError
    ? `<p class="campo__error" id="error-nombre" role="alert" tabindex="-1">${escapar(rechazo)}</p>`
    : '';
  return (
    '<section class="bloque"><h2>Nombre</h2>' +
    `<div class="${conError ? 'campo campo--error' : 'campo'}"><label for="nombre">Nombre del tema</label>` +
    `<input id="nombre" name="${CAMPO_DEL_NOMBRE}" type="text" autocomplete="off" value="${escapar(vista.nombre)}"${atributosDelError}>` +
    `${parrafoDelError}</div></section>`
  );
}

/**
 * Un campo de color: su etiqueta y el selector de color del navegador, con el color del borrador. Si el campo tiene ayuda, va
 * bajo la etiqueta, las dos en una columna a la izquierda, y el selector la lleva en `aria-describedby`.
 */
function campoDeColor(vista: VistaDelEditor, campo: CampoEditable): string {
  const etiqueta = `<label for="${campo}">${ETIQUETAS_DE_CAMPO[campo]}</label>`;
  const ayuda = AYUDAS_DE_CAMPO[campo];
  const texto =
    ayuda === undefined
      ? etiqueta
      : `<div class="campo-de-color__texto">${etiqueta}<p class="texto-suave" id="ayuda-${campo}">${ayuda}</p></div>`;
  const describedby = ayuda === undefined ? '' : ` aria-describedby="ayuda-${campo}"`;
  return (
    `<div class="campo-de-color">${texto}` +
    `<input id="${campo}" name="${campo}" type="color" autocomplete="off" value="${colorDelCampo(vista.editor.borrador, campo)}"${describedby}></div>`
  );
}

function bloqueDeLosColores(vista: VistaDelEditor): string {
  const campos = vista.editor.camposEditables.map((campo) => campoDeColor(vista, campo)).join('');
  return (
    `<section class="bloque"><h2>Colores</h2>${campos}` +
    `<p class="texto-suave">El acierto y el fallo son los de «${escapar(vista.base)}»; el modo oscuro lo calcula la aplicación a partir de estos colores.</p></section>`
  );
}

/** Una opción del interruptor claro/oscuro, marcada si es la `elegida`. El CSS (`:has`) lo lee, no el servidor. */
function segmentoDelModo(modo: ModoDeColor, elegido: ModoDeColor): string {
  const marcado = modo === elegido ? ' checked' : '';
  return `<label class="segmento"><input type="radio" name="${CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA}" value="${modo}" autocomplete="off"${marcado}>${ETIQUETAS_DE_MODO[modo]}</label>`;
}

/** Una opción de la maqueta de la vista previa, con las clases de las opciones de una pregunta. */
function opcionDeLaVistaPrevia(clases: string, texto: string): string {
  return `<li class="${clases}"><span class="opcion__marca" aria-hidden="true"></span>${texto}</li>`;
}

/**
 * Un trozo de pantalla de mentira, solo con las clases del CSS común: lee las variables que pone la hoja de la vista previa
 * (`.vista-previa`), así que cambia con el tema sin tocar el resto de la página. Nada de esto se pulsa.
 */
function maquetaDeLaVistaPrevia(): string {
  const bloques = BLOQUES_DE_LA_VISTA_PREVIA.map(
    ([clase, texto]) => `<div class="bloque bloque--${clase}">${texto}</div>`,
  ).join('');
  return (
    '<p class="vista-previa__titulo">Título de la pantalla</p>' +
    '<p>Un texto de la pantalla.</p>' +
    '<p class="texto-suave">Un texto suave, de apoyo.</p>' +
    `<div class="vista-previa__bloques">${bloques}</div>` +
    '<span class="boton">Botón principal</span>' +
    '<ul class="opciones">' +
    opcionDeLaVistaPrevia('opcion opcion--elegida', 'Opción elegida') +
    opcionDeLaVistaPrevia('opcion', 'Opción sin elegir') +
    opcionDeLaVistaPrevia('opcion opcion--correcta', 'Acierto') +
    opcionDeLaVistaPrevia('opcion opcion--fallada', 'Fallo') +
    '</ul>'
  );
}

/**
 * El bloque de la vista previa: el interruptor claro/oscuro, la maqueta y, detrás, la hoja con las variables del borrador.
 * El interruptor lo lee el CSS (`:has`), así que funciona sin JavaScript.
 */
function bloqueDeLaVistaPrevia(vista: VistaDelEditor): string {
  const segmentos = vista.editor.modosDeLaVistaPrevia.map((modo) => segmentoDelModo(modo, vista.modo)).join('');
  return (
    '<section class="bloque"><h2>Vista previa</h2>' +
    `<fieldset><legend>Modo de la vista previa</legend><div class="segmentos">${segmentos}</div></fieldset>` +
    `<div class="vista-previa" role="group" aria-label="Vista previa del tema" aria-hidden="true">${maquetaDeLaVistaPrevia()}</div>` +
    `<link rel="stylesheet" id="${ID_DE_LA_HOJA_DE_LA_VISTA_PREVIA}" href="${RUTA_DE_LA_VISTA_PREVIA}?${consultaEscapada(vista, vista.editor.borrador, false)}">` +
    '</section>'
  );
}

/** Revisar envía el formulario por `GET` al mismo editor; guardar lo envía por `POST`. Salir no pregunta (PANT-5.4). */
function botonesDelEditor(): string {
  return (
    '<div class="botones">' +
    '<button class="boton boton--secundario" type="submit">Revisar los colores</button>' +
    `<button class="boton" type="submit" formaction="${RUTA_DE_GUARDAR}" formmethod="post">Guardar el tema</button>` +
    `<a class="boton boton--secundario" href="${RUTA_DE_AJUSTES}">Salir sin guardar</a>` +
    '</div>'
  );
}

/**
 * El bloque de los avisos: `<section class="bloque" id="avisos" role="status">` con `<h2>Comprobación</h2>` y:
 * - sin avisos: `<p>El tema pasa la comprobación en claro y en oscuro: contraste de textos y bordes, y colores distinguibles
 *   con deuteranopia y protanopia.</p>`;
 * - con avisos: `<p>Mientras haya avisos, el tema no se guarda.</p>` y `<ul class="lista">` con un `<li>` por aviso, con
 *   `textoDelAviso` escapado, y detrás de cada texto que falla por contraste, si hay una propuesta de su campo
 *   (`revision.propuestas`), `<a class="enlace-de-propuesta" href="/temas/editar?…" aria-label="Usar #rrggbb en <etiquetaDelColor
 *   del bloque>">Usar&nbsp;#rrggbb</a>` donde el enlace lleva los parámetros del editor con ese campo cambiado al color
 *   propuesto y el modo de la vista (`parametrosDelEditor`), para que recargar el editor sin JavaScript no lo vuelva a claro.
 * El cliente sustituye su contenido al cambiar un color, así que no depende de nada fuera de él.
 */
export function cuerpoDeLosAvisos(vista: VistaDelEditor): string {
  const { avisos } = vista.revision;
  const contenido =
    avisos.length === 0
      ? `<p>${TEXTO_SIN_AVISOS}</p>`
      : `<p>${TEXTO_CON_AVISOS}</p><ul class="lista">${avisos.map((aviso) => elementoDelAviso(vista, aviso)).join('')}</ul>`;
  return `<section class="bloque" id="${ID_DE_LOS_AVISOS}" role="status"><h2>Comprobación</h2>${contenido}</section>`;
}

/**
 * El `<main class="pantalla">` del editor: `<h1>` «Tema personal nuevo» o, si hay `reemplaza`, «Editar «<nombre>»» (escapado), y
 * un solo `<form class="editor" method="get" action="/temas/editar" data-editor-de-tema>` con, en este orden:
 * 1. campos ocultos `base` y, si hay, `reemplaza`;
 * 2. `<section class="bloque">` con `<h2>Nombre</h2>` y un `div.campo` con `label for="nombre"` «Nombre del tema» e
 *    `input id="nombre" name="nombre" type="text" autocomplete="off" value=…` (con `campo--error`, `aria-invalid="true"`,
 *    `aria-describedby="error-nombre"` y un `<p class="campo__error" id="error-nombre" role="alert" tabindex="-1">` con el
 *    `rechazo` si lo hay: el guardado rechazado redirige a `#error-nombre` y el foco va al mensaje);
 * 3. `<section class="bloque">` con `<h2>Colores</h2>`, un `div.campo-de-color` por cada campo de `editor.camposEditables`, en
 *    su orden, con `label for="<campo>"` («Fondo», «Acento», «Bloque melocotón», «Bloque menta», «Bloque cielo», «Bloque
 *    limón») y `input id="<campo>" name="<campo>" type="color" autocomplete="off" value="<borrador>"` (el del acento va con una
 *    ayuda bajo su etiqueta: `div.campo-de-color__texto` con la `label` y `<p class="texto-suave" id="ayuda-acento">` «Es el
 *    color del botón principal y de la opción elegida.», y `aria-describedby="ayuda-acento"` en el `input`), y `<p class="texto-suave">` «El acierto y
 *    el fallo son los de «<base>»; el modo oscuro lo calcula la aplicación a partir de estos colores.»;
 * 4. `<section class="bloque">` con `<h2>Vista previa</h2>`, un `<fieldset>` con `<legend>` «Modo de la vista previa» y un
 *    `div.segmentos` con un `label.segmento` por cada `editor.modosDeLaVistaPrevia` («Claro», «Oscuro») con
 *    `input type="radio" name="modo-de-la-vista-previa" value="claro|oscuro" autocomplete="off"` (con `checked` el que es `vista.modo`), el
 *    `div.vista-previa` (`aria-label="Vista previa del tema"` y `aria-hidden="true"`, porque es una maqueta; dentro, solo con las clases del CSS común: un título, un texto y uno suave, los
 *    cuatro bloques, un botón principal «Botón principal» (`span`, no se pulsa), una opción elegida y otra sin elegir, un
 *    acierto y un fallo) y, detrás, `<link rel="stylesheet" id="ID_DE_LA_HOJA_DE_LA_VISTA_PREVIA"
 *    href="/temas/vista-previa.css?<parametrosDelEditor>">` (sin el modo, que la hoja no usa);
 * 5. `cuerpoDeLosAvisos(vista)`;
 * 6. `div.botones` con `<button class="boton boton--secundario" type="submit">Revisar los colores</button>` (sin JavaScript es
 *    la manera de ver la vista previa y los avisos nuevos), `<button class="boton" type="submit" formaction="/temas/guardar"
 *    formmethod="post">Guardar el tema</button>` y `<a class="boton boton--secundario" href="/ajustes">Salir sin guardar</a>`
 *    (no pregunta, PANT-5.4).
 * El nombre, la base y todo lo que escribe la persona va escapado (`escapar`).
 */
export function cuerpoDelEditor(vista: VistaDelEditor): string {
  const titulo = vista.reemplaza === undefined ? 'Tema personal nuevo' : `Editar «${escapar(vista.reemplaza)}»`;
  return (
    `<main class="pantalla"><h1>${titulo}</h1>` +
    `<form class="editor" method="get" action="${RUTA_DEL_EDITOR}" data-editor-de-tema>` +
    camposOcultos(vista) +
    bloqueDelNombre(vista) +
    bloqueDeLosColores(vista) +
    bloqueDeLaVistaPrevia(vista) +
    cuerpoDeLosAvisos(vista) +
    botonesDelEditor() +
    '</form></main>'
  );
}
