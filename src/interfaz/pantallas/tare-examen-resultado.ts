import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import type { Pagina, PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import { paginaDeCorrigiendo, resultadoTrasCorregir, TITULO_DEL_EXAMEN } from './tare/pagina-de-corrigiendo.ts';
import { cuerpoDeResultado } from './tare/resultado.ts';

// El resultado del examen final (TARE, ticket `tare-examen-pantallas`): `GET /examen/resultado?dominio=<d>`, sin estado
// propio: lo que ve es lo que guarda el dominio. Acierto, aprobado, preguntas y, si suspendió, objetivos. La corrección de cada
// pregunta abierta es otra pantalla, `tare-examen-correccion.ts`. La vista es `src/interfaz/pantallas/tare/resultado.ts`.

async function paginaDelResultado({ aplicacion, parametros }: PeticionDePantalla): Promise<Resultado<Pagina>> {
  const dominio = parametros.get('dominio');
  if (dominio === null) {
    return rechazar('Falta el dominio del examen.');
  }
  // Como `/examen`: un examen que se entregó por tiempo se corrige con la IA antes de enseñar nada (TARE-2.10).
  const resultado = await resultadoTrasCorregir(aplicacion, dominio);
  if (!resultado.ok) {
    return resultado;
  }
  if (resultado.valor.corrigiendo) {
    return paginaDeCorrigiendo(aplicacion, dominio);
  }
  return aceptar({ titulo: TITULO_DEL_EXAMEN, cuerpo: cuerpoDeResultado({ dominio, resultado: resultado.valor }) });
}

/**
 * La pantalla del resultado, `ruta` `/examen/resultado`, sin acciones:
 * - `pagina`: sin `dominio`, rechaza. Llama a `corregirExamenFinalPendiente({ dominio })` (como `/examen`) y rechaza con su
 *   motivo si rechaza; después a `consultarResultadoExamenFinal({ dominio })`, y rechaza con su motivo si rechaza. Con
 *   `corrigiendo`, `paginaDeCorrigiendo` (`./tare/pagina-de-corrigiendo.ts`); si no, `cuerpoDeResultado`. `titulo`
 *   `TITULO_DEL_EXAMEN`; sin pestaña.
 */
export const pantalla: PantallaWeb = {
  ruta: '/examen/resultado',
  pagina: paginaDelResultado,
};
