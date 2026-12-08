import type { InstruccionPresentada } from '../../../aplicacion/comun/sesiones.ts';
import { escapar } from '../../render/documento.ts';
import { fichas, origenDelDiagrama } from '../../render/fichas.ts';
import { tituloDelObjetivo } from '../../render/titulo-del-objetivo.ts';

// La autoexplicación de un objetivo en la Sesión de práctica (AYUD-6.2, AYUD-6.8): tras la instrucción, en las fases
// intermedia y avanzada, la persona la explica con sus palabras antes del ejemplo. Es lo que `pant-practica.ts` pone dentro
// del `<main>` en el paso `autoexplicacion` (`src/interfaz/pantallas/practica/<tipo>.ts`, `docs/areas/PANT.md`).

/** Lo que dice el aviso cuando el texto llega en blanco; no sugiere qué escribir ni corrige nada (§17.7). */
export const AVISO_DE_TEXTO_EN_BLANCO = 'Escribe algo con tus palabras para seguir.';

/**
 * El contenido de la Sesión de práctica en el paso `autoexplicacion`, sin la cabecera (la pone `pant-practica.ts`): las
 * `fichas` de `src/interfaz/render/fichas.ts` con:
 * - `nombre` «Autoexplicación» y `rotulo` «Idea»;
 * - `arriba`: `<p class="etiqueta texto-suave">Autoexplicación</p>` y `el título del objetivo (`tituloDelObjetivo`)`, escapado;
 * - una sola ficha, de solo lectura, con la instrucción entera (`instruccion.texto`, sin partir en frases), su diagrama
 *   como `diagramaEnImagen` con el origen `origenDelDiagrama(dominio, 'instruccion')` y la descripción «Diagrama de la
 *   instrucción de <objetivo>», si lo tiene, y su `instruccion.fuente` («Ver en tu documento»), si la tiene;
 * - `final`: el `<form class="bloque" method="post" action="/practica/autoexplicacion">` con los campos ocultos `dominio`
 *   y `objetivo`, un `<div class="campo">` con el `<label for="texto">` «Explica con tus palabras por qué es así», la
 *   ayuda «No se corrige: es para que lo pienses» (`id="ayuda-autoexplicacion"`), el `<textarea id="texto" name="texto"
 *   required>` enlazado a la ayuda con `aria-describedby`, y el botón `boton boton--ancho` «Seguir».
 * Con `enBlanco` (el texto llegó vacío o solo con espacios) el campo pasa a `campo campo--error`, el `textarea` lleva
 * `aria-invalid="true"` y detrás va `<p class="campo__error" id="error-autoexplicacion" role="alert" tabindex="-1">` con
 * `AVISO_DE_TEXTO_EN_BLANCO`, también en su `aria-describedby`. No se conserva lo escrito: en blanco, no hay nada que conservar.
 * Todo texto del contenido va escapado. Sin elogios, plazos ni fechas de fin (§17.7).
 */
export function cuerpoDeLaAutoexplicacion(
  dominio: string,
  instruccion: InstruccionPresentada,
  enBlanco = false,
): string {
  const { objetivo, nombre, icono, texto, descripcionDelDiagrama, diagrama, fuente } = instruccion;
  const dibujo =
    diagrama === undefined
      ? {}
      : {
          diagrama: {
            origen: origenDelDiagrama(dominio, 'instruccion'),
            descripcion: descripcionDelDiagrama,
          },
        };
  return fichas({
    nombre: 'Autoexplicación',
    rotulo: 'Idea',
    arriba: `<p class="etiqueta texto-suave">Autoexplicación</p>${tituloDelObjetivo(nombre, icono)}`,
    fichas: [{ texto, ...dibujo, ...(fuente === undefined ? {} : { fuente }) }],
    final: formularioDeLaAutoexplicacion(dominio, objetivo, enBlanco),
  });
}

/** El formulario que envía lo escrito a `POST /practica/autoexplicacion`; con `enBlanco`, el campo lleva el aviso. */
function formularioDeLaAutoexplicacion(dominio: string, objetivo: string, enBlanco: boolean): string {
  const descritoPor = enBlanco ? 'ayuda-autoexplicacion error-autoexplicacion' : 'ayuda-autoexplicacion';
  const invalido = enBlanco ? ' aria-invalid="true"' : '';
  const aviso = enBlanco
    ? `<p class="campo__error" id="error-autoexplicacion" role="alert" tabindex="-1">${AVISO_DE_TEXTO_EN_BLANCO}</p>`
    : '';
  return (
    '<form class="bloque" method="post" action="/practica/autoexplicacion">' +
    `<input type="hidden" name="dominio" value="${escapar(dominio)}">` +
    `<input type="hidden" name="objetivo" value="${escapar(objetivo)}">` +
    `<div class="${enBlanco ? 'campo campo--error' : 'campo'}">` +
    '<label for="texto">Explica con tus palabras por qué es así</label>' +
    '<p class="texto-suave" id="ayuda-autoexplicacion">No se corrige: es para que lo pienses.</p>' +
    `<textarea id="texto" name="texto" rows="5" required aria-describedby="${descritoPor}"${invalido}></textarea>` +
    `${aviso}</div>` +
    '<button class="boton boton--ancho" type="submit">Seguir</button></form>'
  );
}
