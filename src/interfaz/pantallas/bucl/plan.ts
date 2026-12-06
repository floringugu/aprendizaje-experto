import type { ModeloDeBucle } from '../../../aplicacion/pant/pantalla-bucle.ts';
import { escapar } from '../../render/documento.ts';
import { etiquetaDelPaso } from './marco.ts';

// El paso 5 del bucle semanal, «Tu plan» (BUCL-3.1, BUCL-3.2): la intención de implementación «si X, entonces Y», que no deja
// terminar el bucle sin ella. El formulario es de HTML, sin JavaScript: `POST /bucle/terminar` (`bucl-bucle.ts`) lo exige.
// Maqueta: `docs/areas/BUCL/maquetas/Main.dc.html`, líneas 195-237.

// Los campos y los radios van fuera del `<form>` y se asocian a él por su `id` con el atributo `form=`.
const FORMULARIO = 'terminar-bucle';

const SUENO =
  '<p class="bucle__sueno">No recortes sueño para estudiar. Dormir lo de siempre ayuda a fijar lo que practicas.</p>';

const PISTA_CON_ANTERIOR = 'Para terminar, mantén tu intención o escribe otra con su «si» y su «entonces».';
const PISTA_SIN_ANTERIOR = 'Para terminar, escribe tu intención con su «si» y su «entonces».';

/** Un radio de la intención anterior: «mantener» o «otra». */
function radioDeLaIntencion(valor: string, etiqueta: string): string {
  return `<label><input type="radio" name="intencion" value="${valor}" form="${FORMULARIO}"> ${etiqueta}</label>`;
}

/** Lo que decide qué hacer con la intención de la semana pasada: mantenerla o escribir otra. */
function intencionAnterior(anterior: string): string {
  return (
    '<fieldset class="bucle__intencion"><legend>Tu intención de la semana pasada</legend>' +
    `<p>${escapar(anterior)}</p>${radioDeLaIntencion('mantener', 'Mantenerla')}${radioDeLaIntencion('otra', 'Escribir otra')}</fieldset>`
  );
}

/** Un campo de texto de la intención nueva, descrito por la pista de la ficha. */
function campoDeTexto(nombre: string, etiqueta: string): string {
  return (
    `<div class="campo"><label for="${nombre}">${etiqueta}</label>` +
    `<input type="text" id="${nombre}" name="${nombre}" form="${FORMULARIO}" autocomplete="off" aria-describedby="pista-intencion"></div>`
  );
}

/** Los campos «Si…» y «…entonces». Con intención anterior van en un contenedor que el CSS enseña solo con «Escribir otra». */
function camposDeLaIntencionNueva(conAnterior: boolean): string {
  const campos = campoDeTexto('si', 'Si…') + campoDeTexto('entonces', '…entonces');
  return conAnterior ? `<div class="bucle__intencion-nueva">${campos}</div>` : campos;
}

/**
 * La ficha, `<article class="ficha">` con la etiqueta (`etiquetaDelPaso(modelo.pasos, 'revision_plan')`),
 * `<h2 class="ficha__texto">Cuándo y dónde vas a estudiar esta semana</h2>` y, por este orden:
 * 1. Con `plan.puedeConfirmarAnterior` y `plan.intencionAnterior`: `<fieldset class="bucle__intencion">` con
 *    `<legend>Tu intención de la semana pasada</legend>`, `<p>` con la intención, y dos radios `name="intencion"` en
 *    `form="terminar-bucle"`: `value="mantener"` con la etiqueta «Mantenerla» y `value="otra"` con «Escribir otra». Sin
 *    intención anterior no hay radios: el campo oculto `<input type="hidden" name="intencion" value="otra"
 *    form="terminar-bucle">`.
 * 2. Los dos campos de la intención nueva, cada uno como `<div class="campo"><label for="<nombre>">…</label><input
 *    type="text" id="<nombre>" name="<nombre>" form="terminar-bucle" autocomplete="off" aria-describedby="pista-intencion"></div>`:
 *    `si` con la etiqueta «Si…» y `entonces` con «…entonces»; con anterior, van dentro de `<div
 *    class="bucle__intencion-nueva">` (el CSS los enseña solo con «Escribir otra» marcado, con `:has(:checked)`, sin JS).
 * 3. Con `plan.recordatorioSueno`, `<p class="bucle__sueno">No recortes sueño para estudiar. Dormir lo de siempre ayuda a
 *    fijar lo que practicas.</p>`.
 * 4. `<p class="bucle__pista texto-suave" id="pista-intencion">Para terminar, mantén tu intención o escribe otra con su «si»
 *    y su «entonces».</p>` (sin intención anterior: «Para terminar, escribe tu intención con su «si» y su «entonces».»).
 * 5. `<form id="terminar-bucle" method="post" action="/bucle/terminar" data-intencion>` con solo el campo oculto `dominio`
 *    (los demás campos van fuera, asociados por `form=`). El `dominio` no está en el modelo: sale de `dominio`.
 * Todo texto escapado con `escapar`.
 */
export function cuerpoDePlan(modelo: ModeloDeBucle, dominio: string): string {
  const { puedeConfirmarAnterior, intencionAnterior: anterior, recordatorioSueno } = modelo.plan;
  // Los radios solo tienen sentido si la persona puede confirmar y hay algo que confirmar.
  const anteriorAMostrar = puedeConfirmarAnterior ? anterior : undefined;
  const decision =
    anteriorAMostrar === undefined
      ? `<input type="hidden" name="intencion" value="otra" form="${FORMULARIO}">`
      : intencionAnterior(anteriorAMostrar);
  const pista = anteriorAMostrar === undefined ? PISTA_SIN_ANTERIOR : PISTA_CON_ANTERIOR;
  return (
    `<article class="ficha"><p class="etiqueta texto-suave">${etiquetaDelPaso(modelo.pasos, 'revision_plan')}</p>` +
    '<h2 class="ficha__texto">Cuándo y dónde vas a estudiar esta semana</h2>' +
    `${decision}${camposDeLaIntencionNueva(anteriorAMostrar !== undefined)}${recordatorioSueno ? SUENO : ''}` +
    `<p class="bucle__pista texto-suave" id="pista-intencion">${pista}</p>` +
    `<form id="${FORMULARIO}" method="post" action="/bucle/terminar" data-intencion>` +
    `<input type="hidden" name="dominio" value="${escapar(dominio)}"></form></article>`
  );
}
