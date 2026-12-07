import type { PantallaWeb } from '../render/pantalla-web.ts';
import type { VistaDeNoCumple } from './tare/empezar.ts';

// El examen final: empezarlo, hacerlo y entregarlo (TARE, ticket `tare-examen-pantallas`; decisiones en su «## Diseño»). El
// estado está en el servidor (el dominio guarda el examen y cada respuesta); las rutas:
//
//   GET  /examen?dominio=<d>[&n=<k>]   la vista que toca (abajo)
//   POST /examen/empezar     { dominio }                                 pide el examen otra vez; 303 a /examen?dominio=<d>
//   POST /examen/responder   { dominio, pregunta, n, respuesta, va }     guarda la respuesta; 303 a la pregunta anterior o siguiente
//   POST /examen/entregar    { dominio, pregunta?, respuesta? }          guarda la respuesta de la vista y entrega; 303 al resultado
//
// Cada vista es una función de `src/interfaz/pantallas/tare/`; este fichero solo elige la vista, llama a la aplicación y
// recuerda las faltas del último examen que no cumplió.

/** Las faltas del último examen que no se presentó, por dispositivo y dominio. Se pierde con un reinicio. La clave es JSON. */
export const FALTAS = new Map<string, Omit<VistaDeNoCumple, 'dominio'>>();

/**
 * La pantalla del examen final, `ruta` `/examen`:
 * - `pagina`: sin `dominio`, rechaza. Antes de nada llama a `aplicacion.corregirExamenFinalPendiente({ dominio })` (corrige con
 *   la IA un examen que se entregó solo al acabarse el tiempo, TARE-2.10); si rechaza (dominio que no existe), rechaza con su
 *   motivo. Luego `consultarExamenFinal({ dominio })`:
 *   - examen en curso (`entregado: false`): con `n` un entero de 1 al total de preguntas, `cuerpoEnCurso` (`./tare/en-curso.ts`)
 *     con `ahora` `new Date()`; sin `n` o fuera de rango, `cuerpoDeEmpezar` (`./tare/empezar.ts`), el resumen que lleva a `n=1`;
 *   - entregado y `corrigiendo`: `paginaDeCorrigiendo` (`./tare/pagina-de-corrigiendo.ts`);
 *   - entregado y corregido, o sin ningún examen (rechaza): no hay examen en curso. Si hay faltas recordadas del dispositivo
 *     y el dominio, `cuerpoDeNoCumple` con ellas; si no, y `consultarOfertaExamenFinal` dice `ofrecido`, pide el examen con
 *     `empezarExamenFinal({ dominio })` —el botón «Examen final» de Hoy es un enlace a esta ruta—: presentado, el resumen
 *     (`cuerpoDeEmpezar`); no presentado, recuerda las faltas y `cuerpoDeNoCumple`; si `empezarExamenFinal` rechaza, rechaza
 *     con su motivo. Si no se ofrece, rechaza con «El examen final aparece al dominar todos los objetivos.».
 *   Las faltas se guardan ya redactadas con `textoDeLaFalta` (`src/aplicacion/pant/pantalla-examen.ts`). Las páginas llevan
 *   `titulo` `TITULO_DEL_EXAMEN` (`./tare/pagina-de-corrigiendo.ts`) y ninguna pestaña.
 *   PENDIENTE(tare-datos-pantallas): sin las respuestas guardadas en `ExamenPresentado`, no se elige «la primera sin responder»
 *   (sin `n` sale el resumen) ni se rellena el campo al volver a una pregunta.
 * - `acciones['/examen/empezar']`: sin `dominio`, redirige a `/`. Borra las faltas recordadas, pide el examen con
 *   `empezarExamenFinal` y, si no se presenta, las recuerda; redirige a `/examen?dominio=<d>` (con `encodeURIComponent`).
 * - `acciones['/examen/responder']`: sin `dominio` o sin `pregunta`, redirige a `/`. Con `respuesta` no vacía, llama a
 *   `responderPreguntaDelExamen({ dominio, pregunta, respuesta })` (si rechaza, sigue); una `respuesta` vacía no se envía, para
 *   no borrar la guardada que la vista aún no enseña. Redirige a `/examen?dominio=<d>&n=<n-1>` con `va=anterior`, `n+1` con
 *   `va=siguiente`, o a `n` si no hay `va` o `n` no es un entero; sin `n`, a `/examen?dominio=<d>`.
 * - `acciones['/examen/entregar']`: sin `dominio`, redirige a `/`. Con `pregunta` y `respuesta` no vacía, la guarda como
 *   `/examen/responder` (la vista que se ve es la última que escribió la persona). Llama a `entregarExamenFinal`; si acepta,
 *   redirige a `/examen/resultado?dominio=<d>`; si rechaza (no había examen en curso), a `/examen?dominio=<d>`.
 */
export const pantalla: PantallaWeb = {
  ruta: '/examen',
  pagina: () => {
    throw new Error('sin implementar: /examen');
  },
  acciones: {
    '/examen/empezar': () => {
      throw new Error('sin implementar: /examen/empezar');
    },
    '/examen/responder': () => {
      throw new Error('sin implementar: /examen/responder');
    },
    '/examen/entregar': () => {
      throw new Error('sin implementar: /examen/entregar');
    },
  },
};
