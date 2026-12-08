import type { CorreccionDeTarea } from '../../../aplicacion/tare/tareas.ts';
import { escapar } from '../../render/documento.ts';
import { campoDelDominio, marcoDelExamen, rutaDelDominio } from './marco.ts';
import { rutaDeLaCorreccionDeTarea } from './tarea-correccion.ts';

// La vista de la entrega de un trabajo (`docs/areas/TARE/maquetas/practica/corrigiendo.html`, y la decisión 5 de
// `tare-practica-pantallas` para cuando la IA no pudo corregir). La elige `tare-tarea-corrigiendo.ts`.

const ENLACE_A_LAS_TAREAS = '/tareas';

/** En qué está la entrega: la IA la corrige, está corregida con criterios, o no hay criterios (la IA no pudo). */
export type EstadoDeLaEntrega = 'corrigiendo' | 'lista' | 'sin_correccion';

/** Lo que enseña la vista. */
export interface VistaDeLaEntrega {
  readonly dominio: string;
  /** El `id` de la tarea («T3»). */
  readonly tarea: string;
  readonly estado: EstadoDeLaEntrega;
  /** El trabajo entregado, tal como lo escribió la persona. */
  readonly trabajo: string;
}

/** El estado de una entrega: `corrigiendo` si la IA aún corrige; si no, `lista` si la corrección tiene algún criterio y `sin_correccion` si no. */
export function estadoDeLaEntrega(corrigiendo: boolean, correccion: CorreccionDeTarea | undefined): EstadoDeLaEntrega {
  if (corrigiendo) {
    return 'corrigiendo';
  }
  // Sin corrección o sin criterios, la IA no pudo corregir: la persona puede entregar otra vez.
  return correccion !== undefined && correccion.criterios.length > 0 ? 'lista' : 'sin_correccion';
}

/** El bloque mientras la IA corrige: con `data-sondear` el cliente vuelve a pedir la página hasta que acabe. */
function bloqueCorrigiendo(tarea: string): string {
  return (
    '<section class="bloque bloque--limon" id="estado-entrega" data-sondear role="status" aria-labelledby="titulo-entrega">' +
    '<h2 id="titulo-entrega">Corrigiendo tu trabajo</h2>' +
    `<p>Has entregado tu trabajo de la tarea ${tarea}. La IA lo está corrigiendo con la rúbrica, criterio a criterio.</p>` +
    '<progress class="bucle__barra" aria-label="Corrigiendo tu trabajo"></progress>' +
    '<p class="texto-suave">Cuando acabe verás la corrección. No tendrá una nota en conjunto: es una ayuda para mejorar, ' +
    'no cuenta para el dominio, la ayuda ni la fase.</p></section>'
  );
}

/** El bloque de la corrección lista: sin `data-sondear`, el sondeo se para. */
function bloqueLista(vista: VistaDeLaEntrega): string {
  const ruta = rutaDeLaCorreccionDeTarea(vista.dominio, vista.tarea, 1);
  return (
    '<section class="bloque bloque--menta" id="estado-entrega" role="status" aria-labelledby="titulo-entrega">' +
    '<h2 id="titulo-entrega">Tu corrección está lista</h2>' +
    `<p>La IA ha corregido tu trabajo de la tarea ${escapar(vista.tarea)}, criterio a criterio.</p>` +
    `<a class="boton boton--ancho" href="${escapar(ruta)}">Ver la corrección</a></section>`
  );
}

/** El bloque cuando la IA no pudo corregir: el formulario no lleva `trabajo`, la pantalla usa el guardado. */
function bloqueSinCorreccion(vista: VistaDeLaEntrega): string {
  return (
    '<section class="bloque bloque--melocoton" id="estado-entrega" role="status" aria-labelledby="titulo-entrega">' +
    '<h2 id="titulo-entrega">La IA no pudo corregir tu trabajo ahora.</h2>' +
    '<p>Tu trabajo sigue aquí. Puedes entregarlo otra vez.</p>' +
    '<form method="post" action="/tarea/entregar">' +
    `${campoDelDominio(vista.dominio)}<input type="hidden" name="tarea" value="${escapar(vista.tarea)}">` +
    '<button class="boton boton--ancho" type="submit">Entregar otra vez</button></form></section>'
  );
}

/** El bloque del estado, según en qué esté la entrega. */
function bloqueDelEstado(vista: VistaDeLaEntrega): string {
  switch (vista.estado) {
    case 'corrigiendo':
      return bloqueCorrigiendo(escapar(vista.tarea));
    case 'lista':
      return bloqueLista(vista);
    case 'sin_correccion':
      return bloqueSinCorreccion(vista);
  }
}

/** La sección con el trabajo tal como lo escribió la persona. */
function bloqueDelTrabajo(trabajo: string): string {
  return (
    '<section class="bloque" aria-labelledby="titulo-trabajo"><h2 id="titulo-trabajo">Tu trabajo</h2>' +
    `<blockquote class="cita cita--respuesta"><p>${escapar(trabajo)}</p></blockquote></section>`
  );
}

/**
 * La vista, dentro de `marcoDelExamen('Tarea <id>', { href: '/tareas?dominio=<d>', etiqueta: 'Volver a las tareas' }, …)`
 * (`./marco.ts`). Contenido:
 * 1. un `<section class="bloque bloque--limon" id="estado-entrega" role="status" aria-labelledby="titulo-entrega">` (el elemento que
 *    sondea `principal.ts`: lleva el atributo `data-sondear` solo con `estado` `corrigiendo`) con `<h2 id="titulo-entrega">`:
 *    - `corrigiendo` (como `corrigiendo.html`): «Corrigiendo tu trabajo», `<p>Has entregado tu trabajo de la tarea <id>. La IA lo
 *      está corrigiendo con la rúbrica, criterio a criterio.</p>`, `<progress class="bucle__barra" aria-label="Corrigiendo tu
 *      trabajo"></progress>` y `<p class="texto-suave">Cuando acabe verás la corrección. No tendrá una nota en conjunto: es una
 *      ayuda para mejorar, no cuenta para el dominio, la ayuda ni la fase.</p>`;
 *    - `lista`: `bloque--menta` en vez de `--limon`; «Tu corrección está lista», `<p>La IA ha corregido tu trabajo de la tarea
 *      <id>, criterio a criterio.</p>` y `<a class="boton boton--ancho" href="/tarea/correccion?dominio=<d>&tarea=<id>&criterio=1">Ver
 *      la corrección</a>` (`encodeURIComponent` en los dos valores, `href` escapado);
 *    - `sin_correccion` (decisión 5): `bloque--melocoton`; «La IA no pudo corregir tu trabajo ahora.», `<p>Tu trabajo sigue
 *      aquí. Puedes entregarlo otra vez.</p>` y `<form method="post" action="/tarea/entregar">` con los campos ocultos `dominio` y
 *      `tarea` (sin `trabajo`: la pantalla usa el guardado) y `<button class="boton boton--ancho" type="submit">Entregar otra vez</button>`;
 * 2. `<section class="bloque" aria-labelledby="titulo-trabajo"><h2 id="titulo-trabajo">Tu trabajo</h2><blockquote class="cita
 *    cita--respuesta"><p>` el trabajo `</p></blockquote></section>`.
 * Todo texto dinámico escapado con `escapar`.
 */
export function cuerpoDeLaEntrega(vista: VistaDeLaEntrega): string {
  const salida = { href: rutaDelDominio(ENLACE_A_LAS_TAREAS, vista.dominio), etiqueta: 'Volver a las tareas' };
  return marcoDelExamen(`Tarea ${vista.tarea}`, salida, `${bloqueDelEstado(vista)}${bloqueDelTrabajo(vista.trabajo)}`);
}
