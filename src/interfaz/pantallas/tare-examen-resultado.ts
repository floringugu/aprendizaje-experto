import type { PantallaWeb } from '../render/pantalla-web.ts';

// El resultado del examen final (TARE, ticket `tare-examen-pantallas`): `GET /examen/resultado?dominio=<d>`, sin estado
// propio: lo que ve es lo que guarda el dominio. Acierto, aprobado, preguntas y, si suspendió, objetivos. La corrección de cada
// pregunta abierta es otra pantalla, `tare-examen-correccion.ts`. La vista es `src/interfaz/pantallas/tare/resultado.ts`.

/**
 * La pantalla del resultado, `ruta` `/examen/resultado`, sin acciones:
 * - `pagina`: sin `dominio`, rechaza. Llama a `corregirExamenFinalPendiente({ dominio })` (como `/examen`) y rechaza con su
 *   motivo si rechaza; después a `consultarResultadoExamenFinal({ dominio })`, y rechaza con su motivo si rechaza. Con
 *   `corrigiendo`, `paginaDeCorrigiendo` (`./tare/pagina-de-corrigiendo.ts`); si no, `cuerpoDeResultado`. `titulo`
 *   `TITULO_DEL_EXAMEN`; sin pestaña.
 */
export const pantalla: PantallaWeb = {
  ruta: '/examen/resultado',
  pagina: () => {
    throw new Error('sin implementar: /examen/resultado');
  },
};
