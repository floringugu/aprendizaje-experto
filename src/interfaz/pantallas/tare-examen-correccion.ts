import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import { posicionDeLaPregunta } from '../../aplicacion/pant/pantalla-examen.ts';
import type { Pagina, PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import { cuerpoDeCorreccion } from './tare/correccion.ts';
import { resultadoTrasCorregir, TITULO_DEL_EXAMEN } from './tare/pagina-de-corrigiendo.ts';

const PRIMER_CRITERIO = 1;
/** Un entero con signo opcional: `Number('')` da 0 y `Number('1.5')` no es entero, así que se mira el texto antes. */
const ENTERO = /^-?\d+$/u;

/** El `criterio` de la consulta; sin él o con algo que no es un entero, el primero. `cuerpoDeCorreccion` lo acota al rango. */
function criterioDeLaConsulta(parametros: URLSearchParams): number {
  const texto = parametros.get('criterio');
  return texto !== null && ENTERO.test(texto) ? Number(texto) : PRIMER_CRITERIO;
}

async function paginaDeLaCorreccion({ aplicacion, parametros }: PeticionDePantalla): Promise<Resultado<Pagina>> {
  const dominio = parametros.get('dominio');
  const pregunta = parametros.get('pregunta');
  if (dominio === null || pregunta === null) {
    return rechazar('Falta el dominio o la pregunta de la corrección.');
  }
  // Como `/examen`: un examen que se entregó por tiempo se corrige con la IA antes de enseñar nada (TARE-2.10).
  const resultado = await resultadoTrasCorregir(aplicacion, dominio);
  if (!resultado.ok) {
    return resultado;
  }
  const correccion = aplicacion.consultarCorreccionDePregunta({ dominio, pregunta });
  if (!correccion.ok) {
    return correccion;
  }
  if (posicionDeLaPregunta(resultado.valor, pregunta) === undefined) {
    return rechazar('Esa pregunta no es del examen.');
  }
  const criterio = criterioDeLaConsulta(parametros);
  const cuerpo = cuerpoDeCorreccion({
    dominio,
    resultado: resultado.valor,
    pregunta,
    correccion: correccion.valor,
    criterio,
  });
  return aceptar({ titulo: TITULO_DEL_EXAMEN, cuerpo });
}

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
  pagina: paginaDeLaCorreccion,
};
