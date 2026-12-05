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
export {};
