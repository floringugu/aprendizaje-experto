// La entrada del cliente: la nombra `documento` (`<script type="module" src="/cliente/principal.ts">`). Solo une el
// DOM con la lógica de los demás módulos de esta carpeta, que se prueban sin DOM; por eso Stryker no lo muta.
//
// Al cargar:
// - El deslizador de confianza (`.confianza`, si la página lo tiene): el botón de su formulario lleva
//   `aria-disabled="true"` hasta que se declara. Se declara con `input` y también con `pointerup`, porque un toque en
//   el valor de partida no dispara `input` (decisión 4). Al declarar: `data-declarada` en `.confianza`, el valor en
//   el `input` oculto `confianza`, `textoDeLaConfianza` en `.confianza__valor` y en el `aria-valuetext` del control,
//   y se quita `aria-disabled`. Mientras no se declare, el envío del formulario se cancela.
// - Al enviar ese formulario con la confianza declarada, vibra con `toqueDeVibracion`, con la vibración que dice
//   `data-vibracion` de `<html>` y si `navigator.vibrate` existe (§17.4).
// - Ajustes (`form[action="/ajustes"]`): al cambiar cualquier control, envía el formulario (`requestSubmit`).
import { SIN_DECLARAR, textoDeLaConfianza } from './confianza.ts';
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
 * El envío del formulario: sin confianza declarada se cancela (el botón solo avisa con `aria-disabled`, que no impide
 * el clic); con ella declarada, vibra y sigue.
 */
function alEnviar(evento: Event, deslizador: Deslizador): void {
  if (estaDeclarada(deslizador)) {
    vibrarAlComprobar();
  } else {
    evento.preventDefault();
  }
}

function prepararElDeslizador(deslizador: Deslizador): void {
  const { control, formulario, boton } = deslizador;
  boton.setAttribute('aria-disabled', 'true');
  // El HTML ya lo trae; esto cubre que un cambio del marcado lo pierda y el lector de pantalla diga «50» sin que nadie lo haya tocado.
  if (!control.hasAttribute('aria-valuetext')) control.setAttribute('aria-valuetext', SIN_DECLARAR);
  const declararElValor = (): void => {
    declarar(deslizador);
  };
  control.addEventListener('input', declararElValor);
  // Un toque justo en el valor de partida no cambia el valor y `input` no salta (decisión 4).
  control.addEventListener('pointerup', declararElValor);
  formulario.addEventListener('submit', (evento) => {
    alEnviar(evento, deslizador);
  });
}

/** Ajustes se guarda al cambiar cualquier control: no hay botón de guardar. */
function enviarAjustesAlCambiar(): void {
  const formulario = document.querySelector<HTMLFormElement>('form[action="/ajustes"]');
  if (!formulario) return;
  formulario.addEventListener('change', () => {
    formulario.requestSubmit();
  });
}

const deslizador = buscarElDeslizador();
if (deslizador) prepararElDeslizador(deslizador);
enviarAjustesAlCambiar();
