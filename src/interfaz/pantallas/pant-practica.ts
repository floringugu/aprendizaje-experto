import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import type { Feedback, ItemPresentado, Sesion } from '../../aplicacion/comun/sesiones.ts';
import type { ModeloDePractica, PasoDePractica } from '../../aplicacion/pant/pantallas.ts';
import { escapar } from '../render/documento.ts';
import { RUTA_DEL_DIAGRAMA } from '../render/fichas.ts';
import type { AccionDePantalla, Pagina, PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import { cuerpoDelEjemplo } from './practica/ejemplo.ts';
import { abrirLaPractica, diagramaDelPaso, estudiarElEjemplo } from './practica/estudio.ts';
import { cuerpoDeLaInstruccion } from './practica/instruccion.ts';

// La Sesión de práctica (§17.6), en `/practica?dominio=<dominio>`: presentar, responder, la confianza antes del
// feedback (CALI-1.1) y el feedback. Maquetas: `docs/areas/PANT/maquetas/practica-{pregunta,confianza,acierto,fallo}.html`.
// No lleva barra de pestañas. Con el diagnóstico pendiente es el diagnóstico (DIAG-1.1), con su propia cabecera.
//
// El feedback no está en el modelo: sale de la acción (`declararConfianza`, o `responderItem` en un reintento), y entre
// el `POST` y el `GET` al que redirige vive en la memoria de este módulo, por dispositivo y dominio (PANT, «Mecanismo»,
// «Dónde vive el feedback»). El `GET` con `paso=feedback` lo lee sin borrarlo, así que recargar enseña lo mismo; el
// siguiente feedback del mismo dispositivo y dominio lo sustituye. Un reinicio lo pierde, pero el intento ya está
// guardado (PANT-2.2), y la página enseña la pregunta siguiente.

/** El título de cada sesión: el de la cabecera y el `<title>` de la página. */
const TITULO_DE_LA_SESION: Readonly<Record<Sesion['tipo'], string>> = {
  diagnostico: 'Diagnóstico',
  practica: 'Sesión de práctica',
  repaso: 'Repaso',
  retencion: 'Prueba de retención',
};

/** La ruta de Hoy, adonde se vuelve al terminar o cuando una acción no sabe de qué dominio habla. */
const RUTA_DE_HOY = '/';

/** La escala de la confianza va de 0 a 100 (CALI-1.1); también es el 100 del tanto por ciento. ESLint no admite números sueltos. */
const CIEN = Number('100');

/** La ayuda que va bajo el campo de un ítem numérico, según lo que hay que escribir (RECU-4.2, RECU-5.8). */
const AYUDA_DE_LA_ENTRADA: Readonly<Record<NonNullable<ItemPresentado['entrada']>, string>> = {
  numero_con_unidad: 'Escribe el número y la unidad.',
  numero: 'Escribe el número.',
};

type UnidadQueFalla = NonNullable<NonNullable<Feedback['numerico']>['unidad']>;

/** Cuando el valor está dentro del margen o no se lee, la unidad se explica sola; si no, junto al valor. */
const FRASE_DE_LA_UNIDAD: Readonly<Record<UnidadQueFalla, string>> = {
  distinta: 'La unidad no es la esperada.',
  falta: 'Falta la unidad.',
  sobra: 'Sobra la unidad.',
};

const FRASE_DEL_VALOR_Y_LA_UNIDAD: Readonly<Record<UnidadQueFalla, string>> = {
  distinta: 'El valor y la unidad no son los esperados.',
  falta: 'El valor no es el esperado y falta la unidad.',
  sobra: 'El valor no es el esperado y sobra la unidad.',
};

/** El signo de la banda: la marca de «bien» o la equis, decorativos (`aria-hidden`), como en las maquetas. */
const SIGNO_DE_ACIERTO =
  '<span class="banda__signo" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
const SIGNO_DE_FALLO =
  '<span class="banda__signo" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke-width="3.5" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg></span>';

/** El último feedback de un dispositivo en un dominio, con lo que hace falta para pintarlo. */
export interface FeedbackGuardado {
  /** El ítem tal como se presentó: sus opciones, sin la respuesta correcta. */
  readonly item: ItemPresentado;
  /** Lo que respondió la persona, tal cual. */
  readonly respuesta: string;
  readonly feedback: Feedback;
  /** Para la cabecera: el feedback del diagnóstico sigue siendo del diagnóstico. */
  readonly sesion: Sesion['tipo'];
}

/** La frase de lo que falla, o `undefined` si ni el valor ni la unidad fallan. Un valor ilegible no mira la unidad. */
function fraseDeLoQueFalla(fallo: NonNullable<Feedback['numerico']>): string | undefined {
  const { valor, unidad } = fallo;
  if (valor === 'ilegible') {
    return 'No se entiende como un número.';
  }
  if (valor === 'distinto') {
    return unidad === undefined ? 'El valor no es el esperado.' : FRASE_DEL_VALOR_Y_LA_UNIDAD[unidad];
  }
  return unidad === undefined ? undefined : FRASE_DE_LA_UNIDAD[unidad];
}

/**
 * «Se acepta un margen del 1 % sobre «9,81 m/s²».», o `undefined` con margen 0 o negativo. El margen va en tanto por
 * ciento con dos decimales: se multiplica por cien dos veces y se divide una, y `Math.round` quita el error de
 * coma flotante de 0,07 × 100 = 7,000000000000001.
 */
function fraseDelMargen(margen: number, respuestaCorrecta: string): string | undefined {
  if (margen <= 0) {
    return undefined;
  }
  const porCiento = String(Math.round(margen * CIEN * CIEN) / CIEN).replace('.', ',');
  return `Se acepta un margen del ${porCiento} % sobre «${respuestaCorrecta}».`;
}

/**
 * Las frases que explican el fallo de un ítem numérico (RECU-5.9 a RECU-5.13), en este orden:
 * - lo que falla, en una frase: «El valor no es el esperado.», «La unidad no es la esperada.», «El valor y la
 *   unidad no son los esperados.», «Falta la unidad.», «Sobra la unidad.», «El valor no es el esperado y falta
 *   la unidad.», «El valor no es el esperado y sobra la unidad.»; con el valor `ilegible`, «No se entiende como
 *   un número.»;
 * - con `margen` mayor que 0: «Se acepta un margen del <margen> % sobre «<respuestaCorrecta>».», con el margen en
 *   tanto por ciento redondeado a dos decimales, coma decimal y sin ceros de sobra (0,01 → «1 %», 0,005 → «0,5 %»,
 *   0,07 → «7 %», aunque 0,07 × 100 no dé 7 exacto); con margen 0 no sale;
 * - con `formato`: el texto de `formato` tal cual.
 * Sin escapar: lo escapa quien las pone en el HTML.
 */
export function frasesDelFalloNumerico(
  fallo: NonNullable<Feedback['numerico']>,
  respuestaCorrecta: string,
): readonly string[] {
  return [
    fraseDeLoQueFalla(fallo),
    fallo.margen === undefined ? undefined : fraseDelMargen(fallo.margen, respuestaCorrecta),
    fallo.formato,
  ].filter((frase): frase is string => frase !== undefined);
}

/** La cabecera de las maquetas: «Terminar la sesión», un enlace a Hoy con el icono de la equis, y el nombre de la sesión. */
function cabecera(sesion: Sesion['tipo']): string {
  return (
    '<div class="cabecera"><a class="boton boton--secundario boton--icono" href="/" aria-label="Terminar la sesión">' +
    '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></a>' +
    `<h1 class="titulo-barra">${TITULO_DE_LA_SESION[sesion]}</h1></div>`
  );
}

/** Los campos ocultos que dicen de qué dominio, y de qué ítem si lo hay, es el formulario. */
function camposOcultos(dominio: string, item?: string): string {
  const delItem = item === undefined ? '' : `<input type="hidden" name="item" value="${escapar(item)}">`;
  return `<input type="hidden" name="dominio" value="${escapar(dominio)}">${delItem}`;
}

/**
 * El enunciado con su etiqueta, igual en la pregunta, en la confianza y en el feedback. Lleva `id="enunciado"`: solo
 * hay uno por página, y el `fieldset` de las opciones y el campo de texto lo usan en `aria-describedby`.
 */
function enunciadoDelItem(item: ItemPresentado): string {
  return `<p class="etiqueta texto-suave">Pregunta</p><h2 class="enunciado" id="enunciado">${escapar(item.enunciado)}</h2>`;
}

function opcionAbierta(opcion: string): string {
  const texto = escapar(opcion);
  return (
    `<li><label class="opcion"><input type="radio" name="respuesta" value="${texto}" required>` +
    `<span class="opcion__marca" aria-hidden="true"></span>${texto}</label></li>`
  );
}

/**
 * El campo de un ítem sin opciones. Enlaza con `aria-describedby` al enunciado y, con `entrada` (numérico), también a la
 * ayuda de qué escribir que lleva debajo; un ítem de respuesta escrita (sin `entrada`) no la lleva: la especificación
 * no dice qué ayuda darle. El `pattern` exige algún carácter que no sea un espacio (`required` solo no lo exige), y los
 * atributos de `spellcheck` a `autocorrect` evitan que el teclado corrija o ponga mayúsculas a una respuesta literal.
 */
function campoDeLaRespuesta(entrada: ItemPresentado['entrada']): string {
  const ayuda =
    entrada === undefined ? '' : `<p class="texto-suave" id="ayuda-respuesta">${AYUDA_DE_LA_ENTRADA[entrada]}</p>`;
  const descritoPor = entrada === undefined ? 'enunciado' : 'enunciado ayuda-respuesta';
  return (
    '<div class="campo"><label for="respuesta">Tu respuesta</label>' +
    '<input id="respuesta" name="respuesta" type="text" required pattern=".*\\S.*" autocomplete="off" inputmode="text" ' +
    `spellcheck="false" autocapitalize="off" autocorrect="off" aria-describedby="${descritoPor}">${ayuda}</div>`
  );
}

function respuestaDelFormulario(item: ItemPresentado): string {
  if (item.opciones === undefined) {
    return campoDeLaRespuesta(item.entrada);
  }
  return (
    '<fieldset aria-describedby="enunciado"><legend class="etiqueta">Elige una respuesta</legend>' +
    `<ul class="opciones">${item.opciones.map(opcionAbierta).join('')}</ul></fieldset>`
  );
}

/** El paso `pregunta`: el formulario que envía la respuesta. Nada que la delate (RECU-1.2). */
function formularioDeLaPregunta(dominio: string, item: ItemPresentado): string {
  return (
    '<form class="pregunta" method="post" action="/practica/responder">' +
    `${camposOcultos(dominio, item.id)}${enunciadoDelItem(item)}${respuestaDelFormulario(item)}` +
    '<button class="boton boton--ancho" type="submit">Enviar la respuesta</button></form>'
  );
}

/**
 * Una opción con las respuestas ya cerradas. Con `correcta` (el feedback) marca la correcta y, si la elegida es otra,
 * la elegida como fallada; sin ella (la confianza) solo marca la elegida.
 */
function opcionCerrada(opcion: string, respuesta: string, correcta: string | undefined): string {
  const elegida = opcion === respuesta;
  const esCorrecta = opcion === correcta;
  const fallada = elegida && correcta !== undefined && !esCorrecta;
  const clases = `opcion${esCorrecta ? ' opcion--correcta' : ''}${fallada ? ' opcion--fallada' : ''}${elegida ? ' opcion--elegida' : ''}`;
  const notas = [elegida ? 'Tu respuesta' : '', esCorrecta ? 'Correcta' : ''].filter((nota) => nota !== '');
  const nota = notas.length === 0 ? '' : `<span class="opcion__nota">${notas.join(' · ')}</span>`;
  return `<li><div class="${clases}"><span class="opcion__marca" aria-hidden="true"></span>${escapar(opcion)}${nota}</div></li>`;
}

/** La pregunta ya respondida, de `practica-confianza.html` y de las del feedback: las opciones cerradas, o la respuesta escrita. */
function preguntaRespondida(item: ItemPresentado, respuesta: string, correcta?: string): string {
  const respuestas =
    item.opciones === undefined
      ? `<p>Tu respuesta: ${escapar(respuesta)}</p>`
      : '<ul class="opciones opciones--cerradas" aria-label="Respuestas">' +
        `${item.opciones.map((opcion) => opcionCerrada(opcion, respuesta, correcta)).join('')}</ul>`;
  return `<div class="pregunta">${enunciadoDelItem(item)}${respuestas}</div>`;
}

/**
 * El formulario de la confianza. El deslizador no lleva `name`: el cliente llena el campo oculto `confianza` al
 * tocarlo (decisión 9), y sin JavaScript el campo va vacío y el servidor no acepta el envío.
 */
function formularioDeLaConfianza(dominio: string, item: ItemPresentado): string {
  const maxima = String(CIEN);
  return (
    '<form class="bloque" method="post" action="/practica/confianza" aria-labelledby="titulo-confianza">' +
    `${camposOcultos(dominio, item.id)}<h2 id="titulo-confianza">Tu confianza en esta respuesta</h2>` +
    '<div class="confianza"><p class="confianza__valor" id="valor-confianza">Sin declarar</p>' +
    `<div class="confianza__pista"><input class="confianza__control" type="range" min="0" max="${maxima}" step="1" ` +
    'aria-labelledby="titulo-confianza" aria-valuetext="Sin declarar" aria-describedby="pista-confianza"></div>' +
    `<input type="hidden" name="confianza" value=""><div class="confianza__escala" aria-hidden="true"><span>0&nbsp;%</span><span>${maxima}&nbsp;%</span></div>` +
    '<p class="texto-suave" id="pista-confianza">Toca la barra para declararla. La corrección sale después.</p></div>' +
    '<button class="boton boton--ancho" type="submit" aria-describedby="pista-confianza">Comprobar la respuesta</button></form>'
  );
}

/** El paso `sin_items`. En el diagnóstico hay que cerrarlo (DIAG-1.1); en las demás sesiones, volver a Hoy. */
function pasoSinItems(dominio: string, sesion: Sesion['tipo']): string {
  const aviso = '<p>No hay preguntas pendientes ahora.</p>';
  if (sesion === 'diagnostico') {
    const formulario = `<form method="post" action="/practica/terminar-diagnostico">${camposOcultos(dominio)}`;
    return `${aviso}${formulario}<button class="boton boton--ancho" type="submit">Terminar el diagnóstico</button></form>`;
  }
  return `${aviso}<a class="boton boton--ancho" href="${RUTA_DE_HOY}">Volver a Hoy</a>`;
}

function pasoDeLaPractica(dominio: string, sesion: Sesion['tipo'], paso: PasoDePractica): string {
  switch (paso.paso) {
    case 'pregunta':
      return formularioDeLaPregunta(dominio, paso.item);
    case 'confianza':
      return preguntaRespondida(paso.item, paso.respuesta) + formularioDeLaConfianza(dominio, paso.item);
    case 'instruccion':
      return cuerpoDeLaInstruccion(dominio, paso.instruccion);
    case 'ejemplo':
      return cuerpoDelEjemplo(dominio, paso.ejemplo);
    case 'sin_items':
      return pasoSinItems(dominio, sesion);
  }
}

/**
 * El `<main class="pantalla pantalla--sin-pestanas">` de la Sesión de práctica, con la `cabecera` de las maquetas:
 * el enlace a `/` «Terminar la sesión» (`boton boton--secundario boton--icono`, `aria-label`, el icono de la equis)
 * y el `<h1 class="titulo-barra">` con el nombre de la sesión: «Diagnóstico», «Sesión de práctica», «Repaso» o
 * «Prueba de retención». Debajo, según el paso:
 * - `pregunta`: el `<form class="pregunta" method="post" action="/practica/responder">` de `practica-pregunta.html`,
 *   con `dominio` e `item` ocultos. «Pregunta» y el enunciado en `<h2 class="enunciado" id="enunciado">`. Con
 *   `opciones`: el `fieldset` con «Elige una respuesta», `aria-describedby="enunciado"` (un lector de pantalla dice
 *   el enunciado al entrar en el grupo) y un radio `respuesta` (`required`) por opción, con su texto como `value`.
 *   Sin opciones: un `div.campo` con la etiqueta «Tu respuesta» y un `input` de texto `respuesta` (`required`,
 *   `pattern=".*\S.*"` para que solo espacios no valga, `autocomplete="off"`, `inputmode="text"`, `spellcheck="false"`,
 *   `autocapitalize="off"`, `autocorrect="off"`), enlazado con `aria-describedby` al enunciado y, con `entrada`
 *   (numérico), a la ayuda que va bajo él en `texto-suave` (`ayuda-respuesta`): «Escribe el número y la unidad.»
 *   (`numero_con_unidad`) o «Escribe el número.» (`numero`). El botón «Enviar la respuesta». Nunca la respuesta
 *   correcta ni nada que la delate (RECU-1.2).
 * - `confianza`: la pregunta de `practica-confianza.html` (`div.pregunta`, opciones cerradas con la elegida marcada
 *   `opcion--elegida` y su nota «Tu respuesta»; en un numérico, «Tu respuesta: <respuesta>» en un `<p>`), y el
 *   `<form class="bloque" method="post" action="/practica/confianza" aria-labelledby="titulo-confianza">` con
 *   `dominio` e `item` ocultos, «Tu confianza en esta respuesta», el `div.confianza` de la maqueta (con el `input
 *   type="range"` sin `name` y el `input type="hidden" name="confianza" value=""`, que llena el cliente: decisión 9;
 *   en la escala, «0&nbsp;%» y «100&nbsp;%», que no se parten) y el botón «Comprobar la respuesta», con
 *   `aria-describedby="pista-confianza"`, para que el lector de pantalla diga cómo se declara. El `aria-disabled` del
 *   botón lo pone el cliente, no el HTML.
 * - `instruccion` y `ejemplo`: las fichas de `practica/instruccion.ts` y `practica/ejemplo.ts` (AYUD), bajo la misma
 *   cabecera.
 * - `sin_items`: «No hay preguntas pendientes ahora.» (vale sin sesión en curso y con la sesión acabada) y, en el
 *   diagnóstico, un `<form method="post"
 *   action="/practica/terminar-diagnostico">` con `dominio` oculto y el botón «Terminar el diagnóstico»; en las
 *   demás, el enlace `boton boton--ancho` a `/` «Volver a Hoy».
 * Todo texto que viene del contenido o de la persona va escapado. Sin elogios, plazos ni fechas de fin (§17.7).
 */
export function cuerpoDePractica(modelo: ModeloDePractica): string {
  const { dominio, sesion, paso } = modelo;
  return `<main class="pantalla pantalla--sin-pestanas">${cabecera(sesion)}${pasoDeLaPractica(dominio, sesion, paso)}</main>`;
}

/** La práctica desde el principio: `/practica?dominio=<dominio>`, con el dominio codificado. Se detiene en la instrucción, si la hay. */
function enlaceDeInicio(dominio: string): string {
  return `/practica?dominio=${encodeURIComponent(dominio)}`;
}

/**
 * El enlace al siguiente paso de una sesión empezada: el de inicio con `&instruccion=vista`. Hasta que haya una acción
 * que guarde la instrucción como estudiada (D-AYUD-2), es lo que evita que vuelva delante de cada ítem.
 */
function enlaceDeLaPractica(dominio: string): string {
  return `${enlaceDeInicio(dominio)}&instruccion=vista`;
}

/**
 * La banda del feedback. Dice siempre la respuesta correcta, acierte o falle (RECU-2.1, §17.7); en un numérico
 * incorrecto, además, qué falla. El enlace lleva `data-precarga`: la regla de `Speculation-Rules` lo prerenderiza.
 */
function bandaDelFeedback(dominio: string, feedback: Feedback): string {
  const { correcta, respuestaCorrecta, explicacion } = feedback;
  const frasesDelFallo =
    !correcta && feedback.numerico !== undefined ? frasesDelFalloNumerico(feedback.numerico, respuestaCorrecta) : [];
  return (
    `<section class="banda banda--${correcta ? 'acierto' : 'fallo'}" role="status" aria-labelledby="titulo-banda" tabindex="-1">` +
    `<h2 class="banda__titulo" id="titulo-banda">${correcta ? SIGNO_DE_ACIERTO : SIGNO_DE_FALLO}` +
    `${correcta ? 'Tu respuesta es correcta' : 'Tu respuesta es incorrecta'}</h2><p>La respuesta correcta es «${escapar(respuestaCorrecta)}».</p>` +
    frasesDelFallo.map((frase) => `<p>${escapar(frase)}</p>`).join('') +
    `<p class="banda__feedback">${escapar(explicacion)}</p>` +
    `<div class="botones"><a class="boton" href="${escapar(enlaceDeLaPractica(dominio))}" data-precarga>Pasar al siguiente ítem</a></div></section>`
  );
}

/**
 * El feedback, como `practica-acierto.html` y `practica-fallo.html`: el `<main>` con `pantalla--con-banda`, la
 * misma cabecera que `cuerpoDePractica` y la pregunta con las opciones cerradas (la correcta, la que es igual a
 * `respuestaCorrecta`, con `opcion--correcta`; la elegida con `opcion--elegida`, y con `opcion--fallada` si falló;
 * notas «Tu respuesta · Correcta», «Tu respuesta» y «Correcta»; en un numérico, «Tu respuesta: <respuesta>»).
 * Detrás del `<main>`, la `section.banda.banda--acierto|banda--fallo` (`role="status"`, `aria-labelledby` y
 * `tabindex="-1"`, para que el cliente le dé el foco al cargar y el lector de pantalla lea el veredicto) con el
 * signo de la maqueta y «Tu respuesta es correcta» o «Tu respuesta es incorrecta»; siempre, acierte o falle, «La
 * respuesta correcta es «<respuestaCorrecta>».» (RECU-2.1, §17.7); si falló un numérico, las
 * `frasesDelFalloNumerico`, cada una en su `<p>`; el `p.banda__feedback`
 * con la explicación del autor, y en `div.botones` el enlace `boton` «Pasar al siguiente ítem» a
 * `/practica?dominio=<dominio>`, con `data-precarga` (la regla de `Speculation-Rules` lo prerenderiza).
 */
export function cuerpoDelFeedback(dominio: string, guardado: FeedbackGuardado): string {
  const { item, respuesta, feedback, sesion } = guardado;
  return (
    '<main class="pantalla pantalla--sin-pestanas pantalla--con-banda">' +
    `${cabecera(sesion)}${preguntaRespondida(item, respuesta, feedback.respuestaCorrecta)}</main>` +
    bandaDelFeedback(dominio, feedback)
  );
}

/**
 * El último feedback de cada dispositivo y dominio (§ «Dónde vive el feedback»). La clave es una lista en JSON: con un
 * separador suelto, `a|b` + `c` y `a` + `b|c` chocarían.
 */
const FEEDBACKS = new Map<string, FeedbackGuardado>();

function claveDelFeedback(dispositivo: string, dominio: string): string {
  return JSON.stringify([dispositivo, dominio]);
}

function paginaDeLaPractica({ aplicacion, dispositivo, parametros }: PeticionDePantalla): Resultado<Pagina> {
  const dominio = parametros.get('dominio');
  if (dominio === null) {
    return rechazar('Falta el dominio de la práctica.');
  }
  const modelo = abrirLaPractica({ aplicacion, dispositivo }, dominio, parametros.get('instruccion') === 'vista');
  if (!modelo.ok) {
    return modelo;
  }
  const clave = claveDelFeedback(dispositivo, dominio);
  const guardado = parametros.get('paso') === 'feedback' ? FEEDBACKS.get(clave) : undefined;
  if (guardado !== undefined) {
    return aceptar({
      titulo: TITULO_DE_LA_SESION[guardado.sesion],
      cuerpo: cuerpoDelFeedback(dominio, guardado),
      precarga: true,
    });
  }
  return aceptar({ titulo: TITULO_DE_LA_SESION[modelo.valor.sesion], cuerpo: cuerpoDePractica(modelo.valor) });
}

/** Una acción que lee el `dominio` del formulario; sin él, redirige a Hoy. */
function accionDelDominio(hacer: (peticion: PeticionDePantalla, dominio: string) => string): AccionDePantalla {
  return (peticion) => {
    const dominio = peticion.parametros.get('dominio');
    return dominio === null ? RUTA_DE_HOY : hacer(peticion, dominio);
  };
}

/** `/practica/empezar`: una sesión de práctica del objetivo actual. Si no hay objetivo o algo rechaza, no hace nada más. */
function empezarLaPractica({ aplicacion }: PeticionDePantalla, dominio: string): string {
  const progreso = aplicacion.consultarProgreso({ dominio });
  const objetivo = progreso.ok ? progreso.valor.objetivoActual : undefined;
  if (objetivo !== undefined) {
    aplicacion.iniciarSesion({ dominio, tipo: 'practica', objetivo });
  }
  return enlaceDeInicio(dominio);
}

/** Guarda el feedback del dispositivo en el dominio, en lugar del anterior, y da la ruta que lo enseña: la de la práctica con `paso=feedback`. */
function guardarElFeedback(peticion: PeticionDePantalla, dominio: string, guardado: FeedbackGuardado): string {
  FEEDBACKS.set(claveDelFeedback(peticion.dispositivo, dominio), guardado);
  return `${enlaceDeLaPractica(dominio)}&paso=feedback`;
}

/**
 * El modelo de la práctica, solo si el ítem de su paso es el del formulario: un formulario viejo (de otra pestaña,
 * o de antes de recargar) no responde a otro ítem. Si no, `undefined` y la acción no hace nada. El contexto y la
 * respuesta salen del modelo, no del formulario: el cliente no decide cómo cuenta una respuesta.
 */
function modeloDelFormulario(peticion: PeticionDePantalla, dominio: string): ModeloDePractica | undefined {
  const modelo = abrirLaPractica(peticion, dominio, true);
  if (!modelo.ok) {
    return undefined;
  }
  const { paso } = modelo.valor;
  const delItem = paso.paso === 'pregunta' || paso.paso === 'confianza';
  return delItem && paso.item.id === peticion.parametros.get('item') ? modelo.valor : undefined;
}

/** `/practica/responder`: solo con el modelo en el paso `pregunta` y una respuesta que, recortada, no esté vacía. */
function responderLaPregunta(peticion: PeticionDePantalla, dominio: string): string {
  const modelo = modeloDelFormulario(peticion, dominio);
  const respuesta = (peticion.parametros.get('respuesta') ?? '').trim();
  if (modelo?.paso.paso !== 'pregunta' || respuesta === '') {
    return enlaceDeLaPractica(dominio);
  }
  const { item, contexto } = modelo.paso;
  const recogida = peticion.aplicacion.responderItem({ dominio, item: item.id, contexto, respuesta });
  // Solo un reintento devuelve ya el feedback (RECU-6.3); en los demás falta la confianza.
  if (!recogida.ok || recogida.valor.esperandoConfianza) {
    return enlaceDeLaPractica(dominio);
  }
  const { feedback } = recogida.valor;
  return guardarElFeedback(peticion, dominio, { item, respuesta, feedback, sesion: modelo.sesion });
}

/** La confianza del formulario: un entero de 0 a 100, o `undefined`. Sin el patrón, `Number('')` daría 0. */
function confianzaDelFormulario(texto: string | null): number | undefined {
  return texto !== null && /^\d+$/.test(texto) && Number(texto) <= CIEN ? Number(texto) : undefined;
}

/**
 * `/practica/confianza`: solo con el modelo en el paso `confianza` y una confianza válida. Si no, vuelve al paso de la
 * confianza, que es donde sigue el modelo (decisión 9).
 */
function declararLaConfianza(peticion: PeticionDePantalla, dominio: string): string {
  const modelo = modeloDelFormulario(peticion, dominio);
  const confianza = confianzaDelFormulario(peticion.parametros.get('confianza'));
  if (modelo?.paso.paso !== 'confianza' || confianza === undefined) {
    return enlaceDeLaPractica(dominio);
  }
  const { item, respuesta } = modelo.paso;
  const declarada = peticion.aplicacion.declararConfianza({ dominio, item: item.id, confianza });
  if (!declarada.ok) {
    return enlaceDeLaPractica(dominio);
  }
  return guardarElFeedback(peticion, dominio, { item, respuesta, feedback: declarada.valor, sesion: modelo.sesion });
}

/** `/practica/terminar-diagnostico`: cierra el diagnóstico y vuelve a Hoy, que ya enseña el dominio abierto. */
function terminarElDiagnostico({ aplicacion }: PeticionDePantalla, dominio: string): string {
  aplicacion.terminarDiagnostico({ dominio });
  return RUTA_DE_HOY;
}

/**
 * La Sesión de práctica. Su página:
 * - sin `dominio` en la consulta, o si `abrirPantalla` rechaza, rechaza (el servidor da 404);
 * - con `paso=feedback` y un feedback guardado para el dispositivo y el dominio: `cuerpoDelFeedback`, con
 *   `precarga: true`. Antes llama a `abrirPantalla`, para que la puerta y el dominio se comprueben igual;
 * - si no: `cuerpoDePractica` con el modelo de `abrirPantalla({ dispositivo, pantalla: 'practica', dominio })`.
 * El título es el de la cabecera. Sin pestaña.
 *
 * Sus acciones leen `dominio` del formulario; sin él redirigen a `/`. Las demás redirigen a
 * `/practica?dominio=<dominio>&instruccion=vista` (con `&paso=feedback` cuando hay un feedback nuevo), salvo
 * `/practica/empezar`, que redirige a `/practica?dominio=<dominio>`, donde la sesión se detiene en la instrucción. Todas
 * abren el modelo con la instrucción por vista, porque sus formularios son de pasos posteriores a ella:
 * - `/practica/empezar`: `consultarProgreso` da el `objetivoActual` e `iniciarSesion` empieza una sesión de práctica
 *   de él (`tipo: 'practica'`). Si algo rechaza, no hace nada más.
 * - `/practica/responder`: vuelve a abrir el modelo; si su paso es `pregunta` y el ítem es el del formulario,
 *   `responderItem` con el contexto del modelo (no del formulario) y la `respuesta` recortada; una respuesta vacía
 *   no se envía. Si `responderItem` devuelve el feedback (un reintento), lo guarda y redirige con `paso=feedback`.
 * - `/practica/confianza`: vuelve a abrir el modelo; si su paso es `confianza`, el ítem es el del formulario y
 *   `confianza` es un entero de 0 a 100, `declararConfianza` y guarda el feedback con el ítem y la respuesta del
 *   modelo; redirige con `paso=feedback`. Si falta la confianza o no vale, vuelve al paso de la confianza (decisión 9).
 * - `/practica/ejemplo-estudiado`: vuelve a abrir el modelo; si su paso es `ejemplo` y el `ejemplo` del formulario es el
 *   suyo, `estudiarEjemplo` con su objetivo; redirige a la práctica, haya aceptado o no.
 * - `/practica/terminar-diagnostico`: `terminarDiagnostico` y redirige a `/`.
 *
 * Con `instruccion=vista` en la consulta, `abrirPantalla` se pide con `instruccionVista` y el modelo se salta la
 * instrucción (el enlace «Seguir con la práctica» de `practica/instruccion.ts`).
 *
 * El recurso `RUTA_DEL_DIAGRAMA` (`GET /practica/diagrama?dominio=&pieza=instruccion|ejemplo`) da el diagrama del paso en
 * curso como `{ tipo: 'image/svg+xml', cuerpo }`, solo si el paso es del tipo que dice `pieza`.
 */
export const pantalla: PantallaWeb = {
  ruta: '/practica',
  pagina: paginaDeLaPractica,
  acciones: {
    '/practica/empezar': accionDelDominio(empezarLaPractica),
    '/practica/responder': accionDelDominio(responderLaPregunta),
    '/practica/confianza': accionDelDominio(declararLaConfianza),
    '/practica/ejemplo-estudiado': accionDelDominio((peticion, dominio) => {
      estudiarElEjemplo(peticion, dominio);
      return enlaceDeLaPractica(dominio);
    }),
    '/practica/terminar-diagnostico': accionDelDominio(terminarElDiagnostico),
  },
  recursos: { [RUTA_DEL_DIAGRAMA]: diagramaDelPaso },
};
