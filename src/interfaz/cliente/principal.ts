// La entrada del cliente: la nombra `documento` (`<script type="module" src="/cliente/principal.ts">`). Solo une el
// DOM con la lógica de los demás módulos de esta carpeta, que se prueban sin DOM; por eso Stryker no lo muta.
//
// Al cargar:
// - El deslizador de confianza (`.confianza`, si la página lo tiene): el botón de su formulario lleva
//   `aria-disabled="true"` hasta que se declara. Se declara con `input` y también con `pointerup` del botón principal
//   (`button === 0`), porque un toque en el valor de partida no dispara `input` (decisión 4). Al declarar:
//   `data-declarada` en `.confianza`, el valor en el `input` oculto `confianza`, `textoDeLaConfianza` en
//   `.confianza__valor` y en el `aria-valuetext` del control, y se quita `aria-disabled`. Mientras no se declare, el
//   envío del formulario se cancela y el foco va al deslizador.
// - Al enviar ese formulario con la confianza declarada, vibra con `toqueDeVibracion`, con la vibración que dice
//   `data-vibracion` de `<html>` y si `navigator.vibrate` existe (§17.4).
// - Cualquier formulario `method="post"` que sí se envía se envía una vez: su botón pasa a `aria-disabled="true"` y
//   los envíos siguientes se cancelan (un doble toque en «Empezar la práctica» empezaría dos sesiones).
// - La banda del feedback (`.banda`, si la página la tiene) recibe el foco, sin desplazar la página, para que el
//   lector de pantalla lea el veredicto.
// - Ajustes (`form[action="/ajustes"]`, uno por bloque): al cambiar un control, envía su formulario con `fetch`
//   (`POST`, el cuerpo de `FormData` como `URLSearchParams`), sin recargar, así que el foco se queda en el control y
//   las flechas recorren los temas; si responde bien, pone en `<html>` el `data-tema` del tema marcado o el
//   `data-vibracion` (`si`/`no`) del interruptor. Si `fetch` falla, envía el formulario como siempre
//   (`requestSubmit`).
// - Editor de un tema (`form[data-editor-de-tema]`, solo en `/temas/editar`): al cambiar un campo (`input`), tras una
//   pausa de `PAUSA_DEL_EDITOR_MS`, pone en el `href` de `#hoja-de-la-vista-previa` la consulta del formulario
//   (`consultaDelEditor`, sin el modo) sobre `/temas/vista-previa.css`, y pide con `fetch` `/temas/editar?` con esa consulta y el
//   modo de la vista previa (`consultaDeLaRevision`, para que los enlaces «Usar» del aviso conserven el modo): del HTML
//   que llega (`DOMParser`) sustituye el contenido de `#avisos`, que dice si el tema se lee bien. Si `fetch` falla no hace
//   nada: «Revisar los colores» sigue enviando el formulario.
// - Sondeo: cada elemento con `data-sondear` y `id` (un aviso que cambia solo, como «Redactando el borrador…»)
//   se vuelve a pedir cada `INTERVALO_DE_SONDEO_MS`: `fetch` de la misma página, `DOMParser` y búsqueda del elemento
//   por su `id`. Si su HTML es distinto, se sustituye su contenido y su `data-sondear` (el elemento sigue siendo el
//   mismo, para que una región viva `role="status"` anuncie el cambio); si ya no existe, o el nuevo no lleva `data-sondear`, el sondeo
//   para; también para tras `FALLOS_SEGUIDOS_QUE_PARAN_EL_SONDEO` fallos seguidos (decide `pasoDelSondeo`).
// - Imprimir (`[data-imprimir]`, el botón «Guardar como PDF» del documento de descarga): al pulsarlo, `window.print()`;
//   el diálogo del navegador ofrece guardar como PDF.
// - Terminar el bucle (`form[data-intencion]`, el paso 5 del bucle semanal): lo prepara `intencion.ts`, que se importa
//   primero para que su `submit` cancele antes que el de aquí.
// - Fichas de estudio (`[data-fichas]`, la instrucción y el ejemplo resuelto de la Sesión de práctica): sin esto se ven
//   todas seguidas. Con esto, `vistaDeLasFichas` dice qué se ve: `hidden` en las fichas que no son la actual y en lo que
//   no toca (`data-fichas-anterior`, `data-fichas-siguiente`, `data-fichas-final`), y `fichas__segmento--lleno` en los
//   segmentos del progreso hasta la actual. «Anterior» y «Siguiente» mueven la ficha con `fichaTrasElBoton`; un
//   deslizamiento sobre `.fichas__pila` (`touchstart` y `touchend`), con `fichaTrasElDeslizamiento`. Si el botón con el
//   foco se oculta, el foco pasa al primer enlace o botón de `data-fichas-final`.
// - Contador del examen (`time[data-termina]`, dentro del `role="timer"` del examen en curso): el servidor pinta el
//   tiempo que queda y `data-termina` lleva el final en ISO 8601. `contar` lo repinta cada segundo y, al llegar a 0,
//   recarga la página (`location.reload()`), porque el servidor entrega el examen solo cuando se acaba el tiempo.
import './intencion.ts';
import { SIN_DECLARAR, textoDeLaConfianza } from './confianza.ts';
import { INTERVALO_DE_SONDEO_MS, PAUSA_DEL_EDITOR_MS } from './constantes.ts';
import { contar } from './contador.ts';
import {
  aplazar,
  consultaDeLaRevision,
  consultaDelEditor,
  direccionDeLaRevision,
  direccionDeLaVistaPrevia,
} from './editor-de-tema.ts';
import { fichaTrasElBoton, fichaTrasElDeslizamiento, vistaDeLasFichas } from './fichas.ts';
import { pasoDelSondeo, type RespuestaDelSondeo } from './sondeo.ts';
import { toqueDeVibracion } from './vibracion.ts';

/** Las piezas de la página que hay que tocar al declarar la confianza. */
interface Deslizador {
  readonly contenedor: HTMLElement;
  readonly formulario: HTMLFormElement;
  readonly control: HTMLInputElement;
  readonly campoOculto: HTMLInputElement;
  readonly valorVisible: HTMLElement;
  readonly boton: HTMLElement;
}

/** Busca el deslizador y todo lo que lo rodea; si la página no lo tiene (o le falta algo), no hay nada que preparar. */
function buscarElDeslizador(): Deslizador | undefined {
  const contenedor = document.querySelector<HTMLElement>('.confianza');
  const formulario = contenedor?.closest('form');
  if (!contenedor || !formulario) return undefined;
  const control = contenedor.querySelector<HTMLInputElement>('.confianza__control');
  const valorVisible = contenedor.querySelector<HTMLElement>('.confianza__valor');
  const campoOculto = formulario.querySelector<HTMLInputElement>('input[name="confianza"]');
  const boton = formulario.querySelector<HTMLElement>('button[type="submit"]');
  if (!control || !valorVisible || !campoOculto || !boton) return undefined;
  return { contenedor, formulario, control, valorVisible, campoOculto, boton };
}

/** La confianza está declarada cuando `.confianza` lleva `data-declarada`: el propio DOM guarda el estado. */
function estaDeclarada(deslizador: Deslizador): boolean {
  return deslizador.contenedor.hasAttribute('data-declarada');
}

/**
 * Declara el valor que marca el control. Se puede llamar varias veces (`input` y `pointerup` coinciden al arrastrar):
 * escribe siempre lo mismo.
 */
function declarar(deslizador: Deslizador): void {
  const { contenedor, control, campoOculto, valorVisible, boton } = deslizador;
  const texto = textoDeLaConfianza(Number(control.value));
  contenedor.setAttribute('data-declarada', '');
  campoOculto.value = control.value;
  valorVisible.textContent = texto;
  control.setAttribute('aria-valuetext', texto);
  boton.removeAttribute('aria-disabled');
}

/** Vibra al comprobar la respuesta si Ajustes lo permite (`data-vibracion` de `<html>`) y el navegador sabe (§17.4). */
function vibrarAlComprobar(): void {
  const encendida = document.documentElement.getAttribute('data-vibracion') === 'si';
  const toque = toqueDeVibracion(encendida, 'vibrate' in navigator);
  if (toque !== undefined) navigator.vibrate(toque);
}

/**
 * El envío sin la confianza declarada se cancela (el botón solo avisa con `aria-disabled`, que no impide el clic) y
 * el foco va al deslizador, que es lo que falta por tocar.
 */
function cancelarPorFaltaDeConfianza(evento: SubmitEvent, deslizador: Deslizador): void {
  evento.preventDefault();
  deslizador.control.focus();
}

/** Los formularios `post` que ya se han enviado una vez; el propio DOM no basta, porque `aria-disabled` ya vale en la confianza. */
const enviados = new WeakSet<HTMLFormElement>();

/**
 * Un formulario `post` se envía una vez: el primer envío marca el formulario y pone `aria-disabled="true"` a su botón (si
 * lo tiene: los de Ajustes no lo tienen con JavaScript); los siguientes se cancelan. Devuelve si este envío sigue adelante.
 */
function dejarPasarElEnvio(evento: SubmitEvent, formulario: HTMLFormElement): boolean {
  if (formulario.method !== 'post') return true;
  if (enviados.has(formulario)) {
    evento.preventDefault();
    return false;
  }
  enviados.add(formulario);
  formulario.querySelector('button[type="submit"]')?.setAttribute('aria-disabled', 'true');
  return true;
}

/**
 * Todos los envíos pasan por aquí, en un solo `submit` de `document` en fase de captura. Un solo oyente fija el orden:
 * primero se mira si la confianza lo cancela, y solo si sigue adelante se cuenta como enviado (un envío cancelado por
 * falta de confianza no debe gastar el único que le queda al formulario) y, si es el de la confianza, se vibra.
 */
function alEnviar(evento: SubmitEvent, deslizador: Deslizador | undefined): void {
  const formulario = evento.target;
  if (!(formulario instanceof HTMLFormElement)) return;
  const deLaConfianza = deslizador?.formulario === formulario ? deslizador : undefined;
  if (deLaConfianza && !estaDeclarada(deLaConfianza)) {
    cancelarPorFaltaDeConfianza(evento, deLaConfianza);
    return;
  }
  if (dejarPasarElEnvio(evento, formulario) && deLaConfianza) vibrarAlComprobar();
}

function prepararElDeslizador(deslizador: Deslizador): void {
  const { control, boton } = deslizador;
  boton.setAttribute('aria-disabled', 'true');
  // El HTML ya lo trae; esto cubre que un cambio del marcado lo pierda y el lector de pantalla diga «50» sin que nadie lo haya tocado.
  if (!control.hasAttribute('aria-valuetext')) control.setAttribute('aria-valuetext', SIN_DECLARAR);
  const declararElValor = (): void => {
    declarar(deslizador);
  };
  control.addEventListener('input', declararElValor);
  // Un toque justo en el valor de partida no cambia el valor y `input` no salta (decisión 4). Solo el botón principal
  // (`button === 0`: el dedo, el lápiz o el clic izquierdo): un clic derecho o del medio no es tocar la barra.
  control.addEventListener('pointerup', (evento) => {
    if (evento.button === 0) declararElValor();
  });
}

/** La banda del feedback recibe el foco, sin desplazar la página, para que el lector de pantalla lea el veredicto. */
function enfocarLaBanda(): void {
  document.querySelector<HTMLElement>('.banda')?.focus({ preventScroll: true });
}

/**
 * El cuerpo del formulario como `URLSearchParams`, que `fetch` manda como `application/x-www-form-urlencoded`, lo que
 * lee el servidor; con el `FormData` tal cual iría como `multipart/form-data`.
 */
function cuerpoDelFormulario(formulario: HTMLFormElement): URLSearchParams {
  const cuerpo = new URLSearchParams();
  new FormData(formulario).forEach((valor, nombre) => {
    if (typeof valor === 'string') cuerpo.append(nombre, valor);
  });
  return cuerpo;
}

/** Manda el formulario con `fetch`, sin recargar. Sin red, o con una respuesta que no es `ok`, devuelve `false`. */
async function seGuardo(formulario: HTMLFormElement): Promise<boolean> {
  try {
    const respuesta = await fetch(formulario.action, { method: 'POST', body: cuerpoDelFormulario(formulario) });
    return respuesta.ok;
  } catch {
    // `fetch` solo rechaza si no llega a hablar con el servidor; el envío de siempre lo vuelve a intentar y enseña el fallo.
    return false;
  }
}

/** Pone en `<html>` lo que se acaba de guardar: el tema marcado, o si el interruptor de vibración está encendido. */
function reflejarEnLaPagina(formulario: HTMLFormElement): void {
  const raiz = document.documentElement;
  const tema = formulario.querySelector<HTMLInputElement>('input[name="tema"]:checked');
  if (tema) raiz.setAttribute('data-tema', tema.value);
  const interruptor = formulario.querySelector<HTMLInputElement>('input[type="checkbox"][name="vibracion"]');
  if (interruptor) raiz.setAttribute('data-vibracion', interruptor.checked ? 'si' : 'no');
}

/** Guarda el bloque de Ajustes sin recargar (el foco se queda en el control); si no se guarda, envía el formulario como siempre. */
async function guardarAjustes(formulario: HTMLFormElement): Promise<void> {
  if (await seGuardo(formulario)) {
    reflejarEnLaPagina(formulario);
  } else {
    formulario.requestSubmit();
  }
}

/** Ajustes se guarda al cambiar cualquier control de cualquiera de sus formularios: con JavaScript no hay botón de guardar. */
function prepararAjustes(): void {
  document.querySelectorAll<HTMLFormElement>('form[action="/ajustes"]').forEach((formulario) => {
    formulario.addEventListener('change', () => {
      void guardarAjustes(formulario);
    });
  });
}

/** Los filtros de la revisión se aplican al elegir uno: con JavaScript sobra su botón (el `<noscript>` de la página). */
function prepararLosFiltros(): void {
  document.querySelectorAll<HTMLFormElement>('form[data-filtros]').forEach((formulario) => {
    formulario.addEventListener('change', () => {
      formulario.requestSubmit();
    });
  });
}

/** Pide otra vez la página y la lee como HTML; si `fetch` rechaza o la respuesta no es `ok`, devuelve `undefined`. */
async function traerLaPagina(): Promise<Document | undefined> {
  try {
    const respuesta = await fetch(location.href);
    if (!respuesta.ok) return undefined;
    return new DOMParser().parseFromString(await respuesta.text(), 'text/html');
  } catch {
    // Sin red o con el PC apagado: es un fallo más del sondeo, que decide si sigue.
    return undefined;
  }
}

/** Compara el elemento de la página que se acaba de pedir con el que hay, y dice qué respuesta del sondeo es. */
function compararConLaPagina(
  actual: HTMLElement,
  pagina: Document | undefined,
): { readonly respuesta: RespuestaDelSondeo; readonly nuevo?: HTMLElement } {
  if (!pagina) return { respuesta: { tipo: 'fallo' } };
  const nuevo = pagina.getElementById(actual.id);
  if (!nuevo) return { respuesta: { tipo: 'sin_elemento' } };
  const llevaMarca = nuevo.hasAttribute('data-sondear');
  const tipo = nuevo.outerHTML === actual.outerHTML ? 'igual' : 'cambia';
  return { respuesta: { tipo, llevaMarca }, nuevo };
}

/**
 * Pone en `actual` el contenido y la marca `data-sondear` de `nuevo`, sin cambiar el elemento: una región viva
 * (`role="status"`) sustituida por otra nueva no se anuncia, y una que cambia por dentro sí.
 */
function sustituirElContenido(actual: HTMLElement, nuevo: HTMLElement): void {
  actual.replaceChildren(...document.importNode(nuevo, true).childNodes);
  actual.toggleAttribute('data-sondear', nuevo.hasAttribute('data-sondear'));
}

/** Los campos de texto del formulario, en su orden (los de fichero no los hay en el editor). */
function camposDelFormulario(formulario: HTMLFormElement): [string, string][] {
  return [...new FormData(formulario)].flatMap(([nombre, valor]) =>
    typeof valor === 'string' ? [[nombre, valor]] : [],
  );
}

/** Pide la página del editor con esa consulta y, si responde, pone en `#avisos` el contenido de su comprobación. */
async function actualizarLosAvisos(consulta: string): Promise<void> {
  try {
    const respuesta = await fetch(direccionDeLaRevision(consulta));
    if (!respuesta.ok) return;
    const pagina = new DOMParser().parseFromString(await respuesta.text(), 'text/html');
    const actual = document.getElementById('avisos');
    const nuevo = pagina.getElementById('avisos');
    if (actual && nuevo) sustituirElContenido(actual, nuevo);
  } catch {
    // Sin red o con el PC apagado no hay nada que hacer: «Revisar los colores» sigue enviando el formulario.
  }
}

/** Con un cambio del editor: la hoja de la vista previa lee el borrador nuevo y la comprobación se vuelve a pedir. */
async function revisarElEditor(formulario: HTMLFormElement): Promise<void> {
  const campos = camposDelFormulario(formulario);
  document
    .getElementById('hoja-de-la-vista-previa')
    ?.setAttribute('href', direccionDeLaVistaPrevia(consultaDelEditor(campos)));
  await actualizarLosAvisos(consultaDeLaRevision(campos));
}

/** El editor de un tema revisa el borrador tras una pausa desde el último cambio de cualquiera de sus campos. */
function prepararElEditorDeTema(): void {
  const formulario = document.querySelector<HTMLFormElement>('form[data-editor-de-tema]');
  if (!formulario) return;
  const revisar = aplazar(() => {
    void revisarElEditor(formulario);
  }, PAUSA_DEL_EDITOR_MS);
  formulario.addEventListener('input', revisar);
}

/** Una vuelta del sondeo: pide, decide con `pasoDelSondeo`, sustituye si toca y, si hay que seguir, programa la siguiente. */
async function vueltaDelSondeo(id: string, fallosSeguidos: number): Promise<void> {
  const pagina = await traerLaPagina();
  // Se busca de nuevo por `id` tras la espera: la persona pudo cambiar de pantalla mientras `fetch` tardaba.
  const actual = document.getElementById(id);
  if (!actual) return;
  const { respuesta, nuevo } = compararConLaPagina(actual, pagina);
  const paso = pasoDelSondeo(respuesta, fallosSeguidos);
  if (paso.sustituir && nuevo) sustituirElContenido(actual, nuevo);
  if (paso.seguir) programarElSondeo(id, paso.fallosSeguidos);
}

/** Encadena un `setTimeout` por vuelta, en vez de `setInterval`, para que dos peticiones nunca se solapen. */
function programarElSondeo(id: string, fallosSeguidos: number): void {
  setTimeout(() => {
    void vueltaDelSondeo(id, fallosSeguidos);
  }, INTERVALO_DE_SONDEO_MS);
}

/** Empieza a sondear cada elemento de la página que lleve `data-sondear` y `id`. */
function prepararElSondeo(): void {
  document.querySelectorAll<HTMLElement>('[data-sondear][id]').forEach((elemento) => {
    programarElSondeo(elemento.id, 0);
  });
}

/** Conecta cada botón `[data-imprimir]` con el diálogo de impresión del navegador. */
function prepararLaImpresion(): void {
  document.querySelectorAll<HTMLElement>('[data-imprimir]').forEach((boton) => {
    boton.addEventListener('click', () => {
      window.print();
    });
  });
}

/** Las piezas de un conjunto de fichas; si le falta alguna, no hay nada que preparar. */
function piezasDeLasFichas(conjunto: HTMLElement) {
  const botones = {
    anterior: conjunto.querySelector<HTMLElement>('[data-fichas-anterior]'),
    siguiente: conjunto.querySelector<HTMLElement>('[data-fichas-siguiente]'),
    final: conjunto.querySelector<HTMLElement>('[data-fichas-final]'),
    pila: conjunto.querySelector<HTMLElement>('.fichas__pila'),
  };
  const { anterior, siguiente, final, pila } = botones;
  if (!anterior || !siguiente || !final || !pila) return undefined;
  const fichas = [...pila.querySelectorAll<HTMLElement>('.ficha')];
  const segmentos = [...conjunto.querySelectorAll<HTMLElement>('.fichas__segmento')];
  return { anterior, siguiente, final, pila, fichas, segmentos };
}

/** Llama a `alSoltar` con lo que se ha desplazado el dedo en horizontal (`clientX` final menos inicial) al soltar sobre `elemento`. */
function alDeslizar(elemento: HTMLElement, alSoltar: (desplazamientoX: number) => void): void {
  let inicioX = 0;
  elemento.addEventListener(
    'touchstart',
    (evento) => {
      inicioX = evento.touches[0]?.clientX ?? 0;
    },
    { passive: true },
  );
  elemento.addEventListener('touchend', (evento) => {
    alSoltar((evento.changedTouches[0]?.clientX ?? inicioX) - inicioX);
  });
}

function prepararLasFichas(): void {
  document.querySelectorAll<HTMLElement>('[data-fichas]').forEach((conjunto) => {
    const piezas = piezasDeLasFichas(conjunto);
    if (!piezas) return;
    const { anterior, siguiente, final, pila, fichas, segmentos } = piezas;
    let actual = 0;
    const pintar = (): void => {
      const vista = vistaDeLasFichas(actual, fichas.length);
      const enfocado = document.activeElement;
      fichas.forEach((ficha, indice) => {
        ficha.hidden = vista.visibles[indice] !== true;
      });
      segmentos.forEach((segmento, indice) => {
        segmento.classList.toggle('fichas__segmento--lleno', indice < vista.segmentosLlenos);
      });
      anterior.hidden = !vista.anterior;
      siguiente.hidden = !vista.siguiente;
      final.hidden = !vista.final;
      if (enfocado instanceof HTMLElement && enfocado.hidden) {
        final.querySelector<HTMLElement>('a, button')?.focus();
      }
    };
    const ir = (nueva: number): void => {
      actual = nueva;
      pintar();
    };
    anterior.addEventListener('click', () => {
      ir(fichaTrasElBoton(actual, fichas.length, 'anterior'));
    });
    siguiente.addEventListener('click', () => {
      ir(fichaTrasElBoton(actual, fichas.length, 'siguiente'));
    });
    alDeslizar(pila, (desplazamientoX) => {
      ir(fichaTrasElDeslizamiento(actual, fichas.length, desplazamientoX));
    });
    pintar();
  });
}

const deslizador = buscarElDeslizador();
if (deslizador) prepararElDeslizador(deslizador);
document.addEventListener(
  'submit',
  (evento) => {
    alEnviar(evento, deslizador);
  },
  true,
);
enfocarLaBanda();
prepararAjustes();
prepararLosFiltros();
prepararElEditorDeTema();
prepararElSondeo();
prepararLaImpresion();
prepararLasFichas();
contar(document.querySelectorAll<HTMLElement>('time[data-termina]'), () => {
  location.reload();
});
