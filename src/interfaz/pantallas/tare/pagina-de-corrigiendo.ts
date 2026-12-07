import type { Aplicacion } from '../../../aplicacion/comun/aplicacion.ts';
import type { Resultado } from '../../../aplicacion/comun/resultado.ts';
import type { Pagina } from '../../render/pantalla-web.ts';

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
  throw new Error(`sin implementar: ${typeof aplicacion} ${dominio}`);
}
