import type { PantallaWeb } from '../render/pantalla-web.ts';

// El nivel experto de un dominio (TARE-3, ticket `tare-examen-pantallas`): `GET /nivel-experto?dominio=<d>`, sin estado propio.
// La vista es `src/interfaz/pantallas/tare/nivel-experto.ts`.

/**
 * La pantalla del nivel experto, `ruta` `/nivel-experto`, sin acciones:
 * - `pagina`: sin `dominio`, rechaza. Llama a `evaluarNivelExperto({ dominio })` y rechaza con su motivo si rechaza; si no,
 *   `cuerpoDelNivelExperto` (`./tare/nivel-experto.ts`). `titulo` «Nivel experto»; sin pestaña.
 */
export const pantalla: PantallaWeb = {
  ruta: '/nivel-experto',
  pagina: () => {
    throw new Error('sin implementar: /nivel-experto');
  },
};
