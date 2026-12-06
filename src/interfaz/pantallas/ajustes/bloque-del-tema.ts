import type { OpcionDeTema, SelectorDeTema } from '../../../aplicacion/pant/temas.ts';
import { escapar } from '../../render/documento.ts';

// El bloque «Tema» de Ajustes (PANT-4): el selector de los cuatro temas base y los personales. El modo (Automático, Claro,
// Oscuro) es otro bloque, «Modo», en `pant-ajustes.ts`. La maqueta `docs/areas/PANT/maquetas/ajustes.html` no tiene este
// selector: va con las clases de `.opciones` y `.opcion` de las opciones de una pregunta.

/** A donde envía el formulario del selector; la acción de Ajustes llama a `elegirTema`. */
export const RUTA_DE_ELEGIR_TEMA = '/ajustes/elegir-tema';

/** El nombre del campo con el tema elegido (un radio por tema, con su nombre como `value`). */
export const CAMPO_DEL_TEMA_ELEGIDO = 'tema-elegido';

/** Un radio del selector. El nombre lo escribe la persona en un tema personal: se escapa en el `value` y en el texto. */
function opcionDelSelector(opcion: OpcionDeTema, elegida: boolean): string {
  const nombre = escapar(opcion.nombre);
  const marcado = elegida ? ' checked' : '';
  const personal = opcion.personal ? ' <span class="texto-suave">Personal</span>' : '';
  return (
    `<li><label class="opcion"><input type="radio" name="${CAMPO_DEL_TEMA_ELEGIDO}" value="${nombre}"${marcado}>` +
    `<span class="opcion__marca" aria-hidden="true"></span>${nombre}${personal}</label></li>`
  );
}

/**
 * El bloque, como `<form class="bloque" method="post" action="RUTA_DE_ELEGIR_TEMA" aria-labelledby="titulo-tema-elegido">` con:
 * - `<fieldset aria-describedby="ayuda-tema-elegido">` con `<legend><h2 id="titulo-tema-elegido">Tema</h2></legend>` y un
 *   `<ul class="opciones">`; por cada opción de `selector.opciones`, en su orden, un `<li><label class="opcion"><input
 *   type="radio" name="CAMPO_DEL_TEMA_ELEGIDO" value="NOMBRE">` (con `checked` el de `selector.elegido`) `<span
 *   class="opcion__marca" aria-hidden="true"></span>` con el nombre y, si es personal, detrás, tras un espacio (para
 *   que el nombre accesible sea «Bosque Personal»), `<span class="texto-suave">Personal</span></label></li>`. El nombre, que lo escribe la persona, va escapado (`escapar`), en
 *   el `value` y en el texto;
 * - `<p class="texto-suave" id="ayuda-tema-elegido">Cambia los colores. El modo, claro u oscuro, se elige aparte.</p>`;
 * - el botón `<button class="boton boton--ancho" type="submit">Usar este tema</button>`, siempre visible: elegir un tema
 *   recarga la página (la paleta y, si es personal, `/tema.css` cambian), así que no lo guarda el cliente al cambiar.
 */
export function cuerpoDelBloqueDelTema(selector: SelectorDeTema): string {
  const opciones = selector.opciones.map((opcion) => opcionDelSelector(opcion, opcion.nombre === selector.elegido));
  return (
    `<form class="bloque" method="post" action="${RUTA_DE_ELEGIR_TEMA}" aria-labelledby="titulo-tema-elegido">` +
    '<fieldset aria-describedby="ayuda-tema-elegido"><legend><h2 id="titulo-tema-elegido">Tema</h2></legend>' +
    `<ul class="opciones">${opciones.join('')}</ul></fieldset>` +
    '<p class="texto-suave" id="ayuda-tema-elegido">Cambia los colores. El modo, claro u oscuro, se elige aparte.</p>' +
    '<button class="boton boton--ancho" type="submit">Usar este tema</button></form>'
  );
}
