// La prueba de que la app usa la lógica de siempre y no una copia: un import de `src/dominio/` y otro de
// `src/aplicacion/`, por ruta relativa, que Metro empaqueta (metro.config.js) y tsc comprueba (tsconfig.json).
import { porcentajeDeAcierto } from '../../../src/dominio/comun/porcentaje.ts';
import { aceptar, type Resultado } from '../../../src/aplicacion/comun/resultado.ts';

/** El acierto de `acertadas` de `cuentan` preguntas, calculado por la regla del dominio, dentro de un `Resultado`. */
export function aciertoCalculadoPorElDominio(acertadas: number, cuentan: number): Resultado<number> {
  return aceptar(porcentajeDeAcierto({ acertadas, cuentan }));
}
