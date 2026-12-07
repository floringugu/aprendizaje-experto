import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import type { Pagina, PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import { cuerpoDelNivelExperto } from './tare/nivel-experto.ts';

const TITULO = 'Nivel experto';

function paginaDelNivelExperto({ aplicacion, parametros }: PeticionDePantalla): Resultado<Pagina> {
  const dominio = parametros.get('dominio');
  if (dominio === null) {
    return rechazar('Falta el dominio del nivel experto.');
  }
  const nivel = aplicacion.evaluarNivelExperto({ dominio });
  if (!nivel.ok) {
    return nivel;
  }
  return aceptar({ titulo: TITULO, cuerpo: cuerpoDelNivelExperto({ dominio, nivel: nivel.valor }) });
}

// El nivel experto de un dominio (TARE-3, ticket `tare-examen-pantallas`): `GET /nivel-experto?dominio=<d>`, sin estado propio.
// La vista es `src/interfaz/pantallas/tare/nivel-experto.ts`.

/**
 * La pantalla del nivel experto, `ruta` `/nivel-experto`, sin acciones:
 * - `pagina`: sin `dominio`, rechaza. Llama a `evaluarNivelExperto({ dominio })` y rechaza con su motivo si rechaza; si no,
 *   `cuerpoDelNivelExperto` (`./tare/nivel-experto.ts`). `titulo` «Nivel experto»; sin pestaña.
 */
export const pantalla: PantallaWeb = {
  ruta: '/nivel-experto',
  pagina: paginaDelNivelExperto,
};
