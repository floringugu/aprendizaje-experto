import type { EjemploPresentado } from '../../../aplicacion/comun/sesiones.ts';
import { escapar } from '../../render/documento.ts';
import { diagramaEnImagen, fichas, origenDelDiagrama } from '../../render/fichas.ts';
import type { FichaDeEstudio } from '../../render/fichas.ts';
import { tituloDelObjetivo } from '../../render/titulo-del-objetivo.ts';

// El ejemplo resuelto en la Sesión de práctica (AYUD-1, AYUD-7.2): su diagrama arriba y un paso por ficha, cada una con
// «Ver en tu documento». Maqueta: `docs/areas/AYUD/maquetas/Main.dc.html`. Es lo que `pant-practica.ts` pone dentro del
// `<main>` en el paso `ejemplo`.

/**
 * El contenido de la Sesión de práctica en el paso `ejemplo`, sin la cabecera: las `fichas` de
 * `src/interfaz/render/fichas.ts` con:
 * - `nombre` «Ejemplo resuelto» y `rotulo` «Paso»;
 * - `arriba`: `<p class="etiqueta texto-suave">Ejemplo resuelto</p>`, `el título del objetivo (`tituloDelObjetivo`)`, ambos
 *   escapados, y, si el ejemplo tiene `diagrama`, el `diagramaEnImagen` con el origen `origenDelDiagrama(dominio,
 *   'ejemplo')` y la descripción «Diagrama del ejemplo resuelto de <nombre>». Con pasos retirados el modelo no trae
 *   diagrama (AYUD-7.3) y no sale;
 * - una ficha por cada paso de `ejemplo.pasos` (los retirados ya no vienen), con la `ejemplo.fuente` si la tiene. Ninguna
 *   lleva el diagrama: va arriba, una vez;
 * - `final`: `<form method="post" action="/practica/ejemplo-estudiado">` con los campos ocultos `dominio` y `ejemplo` (el
 *   `id`), y `<button class="boton boton--ancho" type="submit">Seguir con la práctica</button>`.
 * Todo texto del contenido va escapado. Sin elogios, plazos ni fechas de fin (§17.7).
 */
export function cuerpoDelEjemplo(dominio: string, ejemplo: EjemploPresentado): string {
  const { id, nombre, icono, pasos, diagrama, fuente } = ejemplo;
  // El diagrama va arriba, una vez, y no en cada paso: por eso las fichas solo llevan el texto y la fuente.
  const dibujo =
    diagrama === undefined
      ? ''
      : diagramaEnImagen({
          origen: origenDelDiagrama(dominio, 'ejemplo'),
          descripcion: `Diagrama del ejemplo resuelto de ${nombre}`,
        });
  const lista: readonly FichaDeEstudio[] = pasos.map((paso) => ({
    texto: paso,
    ...(fuente === undefined ? {} : { fuente }),
  }));
  const campos = `<input type="hidden" name="dominio" value="${escapar(dominio)}"><input type="hidden" name="ejemplo" value="${escapar(id)}">`;
  const boton = '<button class="boton boton--ancho" type="submit">Seguir con la práctica</button>';
  return fichas({
    nombre: 'Ejemplo resuelto',
    rotulo: 'Paso',
    arriba: `<p class="etiqueta texto-suave">Ejemplo resuelto</p>${tituloDelObjetivo(nombre, icono)}${dibujo}`,
    fichas: lista,
    final: `<form method="post" action="/practica/ejemplo-estudiado">${campos}${boton}</form>`,
  });
}
