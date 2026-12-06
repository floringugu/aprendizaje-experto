import { escapar } from '../../render/documento.ts';

// Hora local: «lunes 14 de diciembre» es el día que ve la persona, no el del servidor en UTC.
const FORMATO_DE_LA_FECHA = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

// La ficha «Revisión hecha» (`aviso=hecha`): sale tras terminar el bucle y antes de la práctica del día
// (`docs/tickets/bucl-pantallas.md`, «## Diseño»). Maqueta: `docs/areas/BUCL/maquetas/Main.dc.html`.

/** Lo que cuenta la ficha. */
export interface CierreDeLaRevision {
  /** Cuándo toca el siguiente bucle (`AperturaSesion.proximoBucle`). */
  readonly proximoBucle: Date;
  /** La intención que acaba de dejar la persona, si la memoria del módulo la tiene (se pierde con un reinicio). */
  readonly intencion?: string;
}

/**
 * La ficha, `<article class="ficha">` con:
 * - `<p class="etiqueta texto-suave">Revisión hecha</p>` y `<h2 class="ficha__texto">Ahora, la práctica de hoy</h2>`;
 * - `<p>La próxima revisión toca el <día de la semana> <d> de <mes>, en tu primera sesión de ese día o de después.</p>`, con
 *   la fecha de `proximoBucle` en español con `Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month:
 *   'long' })` (hora local), sin año («lunes 14 de diciembre»);
 * - si hay `intencion`, `<p class="bucle__intencion">Tu intención: «<intención>»</p>`; sin ella no sale.
 */
export function cuerpoDeHecha(cierre: CierreDeLaRevision): string {
  // `es-ES` pone una coma tras el día de la semana («lunes, 14 de diciembre»); la maqueta no la lleva.
  const fecha = FORMATO_DE_LA_FECHA.format(cierre.proximoBucle).replace(',', '');
  const intencion =
    cierre.intencion === undefined
      ? ''
      : `<p class="bucle__intencion">Tu intención: «${escapar(cierre.intencion)}»</p>`;
  return (
    '<article class="ficha"><p class="etiqueta texto-suave">Revisión hecha</p>' +
    '<h2 class="ficha__texto">Ahora, la práctica de hoy</h2>' +
    `<p>La próxima revisión toca el ${fecha}, en tu primera sesión de ese día o de después.</p>` +
    `${intencion}</article>`
  );
}

/**
 * El pie: `<div class="fichas__pie">` con `<form method="post" action="/practica/empezar">`, el campo oculto `dominio` y
 * `<button type="submit" class="boton boton--ancho">Empezar la práctica</button>`.
 */
export function pieDeHecha(dominio: string): string {
  return (
    '<div class="fichas__pie"><form method="post" action="/practica/empezar">' +
    `<input type="hidden" name="dominio" value="${escapar(dominio)}">` +
    '<button type="submit" class="boton boton--ancho">Empezar la práctica</button></form></div>'
  );
}
