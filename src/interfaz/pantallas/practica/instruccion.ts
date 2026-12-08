import type { InstruccionPresentada } from '../../../aplicacion/comun/sesiones.ts';
import { escapar } from '../../render/documento.ts';
import { fichas, origenDelDiagrama, partirEnFrases } from '../../render/fichas.ts';
import type { FichaDeEstudio } from '../../render/fichas.ts';
import { tituloDelObjetivo } from '../../render/titulo-del-objetivo.ts';

// La instrucción de un objetivo en la Sesión de práctica (AYUD-4, AYUD-7.1): una ficha por frase, con su diagrama al lado
// y «Ver en tu documento». Maqueta: `docs/areas/AYUD/maquetas/Main.dc.html`. Es lo que `pant-practica.ts` pone dentro del
// `<main>` en el paso `instruccion` (`src/interfaz/pantallas/practica/<tipo>.ts`, `docs/areas/PANT.md`).

/**
 * El contenido de la Sesión de práctica en el paso `instruccion`, sin la cabecera (la pone `pant-practica.ts`): las
 * `fichas` de `src/interfaz/render/fichas.ts` con:
 * - `nombre` «Instrucción» y `rotulo` «Idea»;
 * - `arriba`: `<p class="etiqueta texto-suave">Instrucción</p>` y el título del objetivo con su icono y su nombre, escapado (`tituloDelObjetivo`);
 * - una ficha por cada frase de `partirEnFrases(instruccion.texto)`; si el texto no tiene ninguna frase, una sola ficha
 *   con el texto tal cual. Cada ficha lleva el diagrama de la instrucción, si lo tiene (`instruccion.diagrama`), como
 *   `diagramaEnImagen` con el origen `origenDelDiagrama(dominio, 'instruccion')` y la descripción «Diagrama de la
 *   instrucción de <objetivo>», y la `instruccion.fuente`, si la tiene; sin ella no hay «Ver en tu documento»;
 * - `final`: `<form method="post" action="/practica/instruccion-estudiada">` con los campos ocultos `dominio` y `objetivo`
 *   (el de la instrucción), y `<button class="boton boton--ancho" type="submit">Seguir con la práctica</button>`.
 * Todo texto del contenido va escapado. Sin elogios, plazos ni fechas de fin (§17.7).
 */
export function cuerpoDeLaInstruccion(dominio: string, instruccion: InstruccionPresentada): string {
  const { objetivo, nombre, icono, texto, descripcionDelDiagrama, diagrama, fuente } = instruccion;
  const frases = partirEnFrases(texto);
  // Un texto sin ninguna frase (vacío o solo espacios) se enseña igualmente, en una sola ficha: la pantalla no se queda sin
  // contenido por cómo esté escrito.
  const textos = frases.length === 0 ? [texto] : frases;
  const dibujo =
    diagrama === undefined
      ? undefined
      : {
          origen: origenDelDiagrama(dominio, 'instruccion'),
          descripcion: descripcionDelDiagrama,
        };
  const lista: readonly FichaDeEstudio[] = textos.map((frase) => ({
    texto: frase,
    ...(dibujo === undefined ? {} : { diagrama: dibujo }),
    ...(fuente === undefined ? {} : { fuente }),
  }));
  const campos = `<input type="hidden" name="dominio" value="${escapar(dominio)}"><input type="hidden" name="objetivo" value="${escapar(objetivo)}">`;
  const boton = '<button class="boton boton--ancho" type="submit">Seguir con la práctica</button>';
  return fichas({
    nombre: 'Instrucción',
    rotulo: 'Idea',
    arriba: `<p class="etiqueta texto-suave">Instrucción</p>${tituloDelObjetivo(nombre, icono)}`,
    fichas: lista,
    final: `<form method="post" action="/practica/instruccion-estudiada">${campos}${boton}</form>`,
  });
}
