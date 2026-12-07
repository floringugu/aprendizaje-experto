import type { PantallaWeb } from '../render/pantalla-web.ts';

// La corrección de una pregunta abierta del último examen final, un criterio por ficha (TARE, ticket `tare-examen-pantallas`):
// `GET /examen/correccion?dominio=<d>&pregunta=<id>&criterio=<k>`. Sin estado propio. La vista es
// `src/interfaz/pantallas/tare/correccion.ts`.

/**
 * La pantalla de la corrección, `ruta` `/examen/correccion`, sin acciones:
 * - `pagina`: sin `dominio` o sin `pregunta`, rechaza. Llama a `corregirExamenFinalPendiente({ dominio })` y rechaza con su motivo
 *   si rechaza; después a `consultarResultadoExamenFinal({ dominio })` y a `consultarCorreccionDePregunta({ dominio, pregunta })`,
 *   y rechaza con el motivo del primero que rechace. Si `pregunta` no está en las preguntas del resultado
 *   (`posicionDeLaPregunta`, `src/aplicacion/pant/pantalla-examen.ts`), rechaza con «Esa pregunta no es del examen.». `criterio` es
 *   el entero de la consulta (sin él o con algo que no es un entero, 1) y `cuerpoDeCorreccion` lo acota al rango. `titulo`
 *   `TITULO_DEL_EXAMEN`; sin pestaña.
 */
export const pantalla: PantallaWeb = {
  ruta: '/examen/correccion',
  pagina: () => {
    throw new Error('sin implementar: /examen/correccion');
  },
};
