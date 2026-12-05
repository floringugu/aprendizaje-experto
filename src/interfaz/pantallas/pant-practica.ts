import type { Feedback, ItemPresentado, Sesion } from '../../aplicacion/comun/sesiones.ts';
import type { ModeloDePractica } from '../../aplicacion/pant/pantallas.ts';
import type { PantallaWeb } from '../render/pantalla-web.ts';

// La Sesión de práctica (§17.6), en `/practica?dominio=<dominio>`: presentar, responder, la confianza antes del
// feedback (CALI-1.1) y el feedback. Maquetas: `docs/areas/PANT/maquetas/practica-{pregunta,confianza,acierto,fallo}.html`.
// No lleva barra de pestañas. Con el diagnóstico pendiente es el diagnóstico (DIAG-1.1), con su propia cabecera.
//
// El feedback no está en el modelo: sale de la acción (`declararConfianza`, o `responderItem` en un reintento), y entre
// el `POST` y el `GET` al que redirige vive en la memoria de este módulo, por dispositivo y dominio (PANT, «Mecanismo»,
// «Dónde vive el feedback»). El `GET` con `paso=feedback` lo lee sin borrarlo, así que recargar enseña lo mismo; el
// siguiente feedback del mismo dispositivo y dominio lo sustituye. Un reinicio lo pierde, pero el intento ya está
// guardado (PANT-2.2), y la página enseña la pregunta siguiente.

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
  throw new Error(`Sin hacer: ${String(fallo.valor)} ${respuestaCorrecta}`);
}

/**
 * El `<main class="pantalla pantalla--sin-pestanas">` de la Sesión de práctica, con la `cabecera` de las maquetas:
 * el enlace a `/` «Terminar la sesión» (`boton boton--secundario boton--icono`, `aria-label`, el icono de la equis)
 * y el `<h1 class="titulo-barra">` con el nombre de la sesión: «Diagnóstico», «Sesión de práctica», «Repaso» o
 * «Prueba de retención». Debajo, según el paso:
 * - `pregunta`: el `<form class="pregunta" method="post" action="/practica/responder">` de `practica-pregunta.html`,
 *   con `dominio` e `item` ocultos. Con `opciones`: «Pregunta», el enunciado en `h2.enunciado`, el `fieldset` con
 *   «Elige una respuesta» y un radio `respuesta` (`required`) por opción, con su texto como `value`. Con `entrada`
 *   (numérico): un `div.campo` con la etiqueta «Tu respuesta» y un `input` de texto `respuesta` (`required`,
 *   `autocomplete="off"`, `inputmode="text"`), y bajo él, en `texto-suave` y enlazado con `aria-describedby`,
 *   «Escribe el número y la unidad.» (`numero_con_unidad`) o «Escribe el número.» (`numero`). El botón «Enviar la
 *   respuesta». Nunca la respuesta correcta ni nada que la delate (RECU-1.2).
 * - `confianza`: la pregunta de `practica-confianza.html` (`div.pregunta`, opciones cerradas con la elegida marcada
 *   `opcion--elegida` y su nota «Tu respuesta»; en un numérico, «Tu respuesta: <respuesta>» en un `<p>`), y el
 *   `<form class="bloque" method="post" action="/practica/confianza" aria-labelledby="titulo-confianza">` con
 *   `dominio` e `item` ocultos, «Tu confianza en esta respuesta», el `div.confianza` de la maqueta (con el `input
 *   type="range"` sin `name` y el `input type="hidden" name="confianza" value=""`, que llena el cliente: decisión 9)
 *   y el botón «Comprobar la respuesta». El `aria-disabled` del botón lo pone el cliente, no el HTML.
 * - `sin_items`: «No hay preguntas pendientes ahora.» (vale sin sesión en curso y con la sesión acabada) y, en el
 *   diagnóstico, un `<form method="post"
 *   action="/practica/terminar-diagnostico">` con `dominio` oculto y el botón «Terminar el diagnóstico»; en las
 *   demás, el enlace `boton boton--ancho` a `/` «Volver a Hoy».
 * Todo texto que viene del contenido o de la persona va escapado. Sin elogios, plazos ni fechas de fin (§17.7).
 */
export function cuerpoDePractica(modelo: ModeloDePractica): string {
  throw new Error(`Sin hacer: ${modelo.dominio}`);
}

/**
 * El feedback, como `practica-acierto.html` y `practica-fallo.html`: el `<main>` con `pantalla--con-banda`, la
 * misma cabecera que `cuerpoDePractica` y la pregunta con las opciones cerradas (la correcta, la que es igual a
 * `respuestaCorrecta`, con `opcion--correcta`; la elegida con `opcion--elegida`, y con `opcion--fallada` si falló;
 * notas «Tu respuesta · Correcta», «Tu respuesta» y «Correcta»; en un numérico, «Tu respuesta: <respuesta>»).
 * Detrás del `<main>`, la `section.banda.banda--acierto|banda--fallo` (`role="status"`, `aria-labelledby`) con el
 * signo de la maqueta y «Tu respuesta es correcta» o «Tu respuesta es incorrecta»; siempre, acierte o falle, «La
 * respuesta correcta es «<respuestaCorrecta>».» (RECU-2.1, §17.7); si falló un numérico, las
 * `frasesDelFalloNumerico`, cada una en su `<p>`; el `p.banda__feedback`
 * con la explicación del autor, y en `div.botones` el enlace `boton` «Pasar al siguiente ítem» a
 * `/practica?dominio=<dominio>`, con `data-precarga` (la regla de `Speculation-Rules` lo prerenderiza).
 */
export function cuerpoDelFeedback(dominio: string, guardado: FeedbackGuardado): string {
  throw new Error(`Sin hacer: ${dominio} ${guardado.item.id}`);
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
 * `/practica?dominio=<dominio>` (con `&paso=feedback` cuando hay un feedback nuevo):
 * - `/practica/empezar`: `consultarProgreso` da el `objetivoActual` e `iniciarSesion` empieza una sesión de práctica
 *   de él (`tipo: 'practica'`). Si algo rechaza, no hace nada más.
 * - `/practica/responder`: vuelve a abrir el modelo; si su paso es `pregunta` y el ítem es el del formulario,
 *   `responderItem` con el contexto del modelo (no del formulario) y la `respuesta` recortada; una respuesta vacía
 *   no se envía. Si `responderItem` devuelve el feedback (un reintento), lo guarda y redirige con `paso=feedback`.
 * - `/practica/confianza`: vuelve a abrir el modelo; si su paso es `confianza`, el ítem es el del formulario y
 *   `confianza` es un entero de 0 a 100, `declararConfianza` y guarda el feedback con el ítem y la respuesta del
 *   modelo; redirige con `paso=feedback`. Si falta la confianza o no vale, vuelve al paso de la confianza (decisión 9).
 * - `/practica/terminar-diagnostico`: `terminarDiagnostico` y redirige a `/`.
 */
export const pantalla: PantallaWeb = {
  ruta: '/practica',
  pagina: () => {
    throw new Error('Sin hacer');
  },
};
