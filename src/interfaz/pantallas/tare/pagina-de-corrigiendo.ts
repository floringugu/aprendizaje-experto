import type { Aplicacion } from '../../../aplicacion/comun/aplicacion.ts';
import { aceptar, rechazar } from '../../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../aplicacion/comun/resultado.ts';
import type { ResultadoDelExamen } from '../../../aplicacion/tare/examen-final.ts';
import type { Pagina } from '../../render/pantalla-web.ts';
import { cuerpoDeCorrigiendo } from './corrigiendo.ts';

// La página «Corrigiendo el examen», que sacan dos pantallas: `tare-examen.ts` (`GET /examen`) y `tare-examen-resultado.ts`
// (`GET /examen/resultado`, cuando el resultado aún está `corrigiendo`). Vive aquí para que ninguna importe a la otra.

/** El `<title>` de las páginas del examen final. */
export const TITULO_DEL_EXAMEN = 'Examen final';

/**
 * La página `cuerpoDeCorrigiendo` (`./corrigiendo.ts`) del examen de `dominio` que espera a la IA: `respuestas` y
 * `sinResponder` salen de `aplicacion.consultarExamenFinal({ dominio })` (si es un examen `entregado`), y las preguntas de
 * `aplicacion.consultarResultadoExamenFinal({ dominio })`. Si alguno rechaza, o `consultarExamenFinal` da un examen en curso
 * (`entregado: false`), rechaza con el motivo del primero (o «No hay un examen que se esté corrigiendo.» en el último caso).
 * `titulo` es `TITULO_DEL_EXAMEN`.
 */
export function paginaDeCorrigiendo(aplicacion: Aplicacion, dominio: string): Resultado<Pagina> {
  const estado = aplicacion.consultarExamenFinal({ dominio });
  if (!estado.ok) {
    return estado;
  }
  // Un examen en curso no se está corrigiendo: no tiene respuestas entregadas que enseñar.
  if (!estado.valor.entregado) {
    return rechazar('No hay un examen que se esté corrigiendo.');
  }
  const { respuestas, sinResponder } = estado.valor;
  const resultado = aplicacion.consultarResultadoExamenFinal({ dominio });
  if (!resultado.ok) {
    return resultado;
  }
  const cuerpo = cuerpoDeCorrigiendo({ dominio, respuestas, sinResponder, resultado: resultado.valor });
  return aceptar({ titulo: TITULO_DEL_EXAMEN, cuerpo });
}

/**
 * El resultado del último examen de `dominio`, tras corregir con la IA el que se entregó por tiempo y aún espera
 * (`corregirExamenFinalPendiente`, TARE-2.10). Rechaza con el motivo del primer caso de uso que rechace. Lo comparten
 * `/examen/resultado` y `/examen/correccion`, que empiezan igual.
 */
export async function resultadoTrasCorregir(
  aplicacion: Aplicacion,
  dominio: string,
): Promise<Resultado<ResultadoDelExamen>> {
  const corregido = await aplicacion.corregirExamenFinalPendiente({ dominio });
  if (!corregido.ok) {
    return corregido;
  }
  return aplicacion.consultarResultadoExamenFinal({ dominio });
}
