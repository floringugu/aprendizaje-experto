// La prueba de que la app usa la lógica de siempre y no una copia: un import de `src/dominio/` y otro de
// `src/aplicacion/`, por ruta relativa, que Metro empaqueta (metro.config.js) y tsc comprueba (tsconfig.json).
import { porcentajeDeAcierto } from '../../../src/dominio/comun/porcentaje.ts';
import { aceptar, rechazar, type Resultado } from '../../../src/aplicacion/comun/resultado.ts';

/** El acierto de `acertadas` de `cuentan` preguntas por la regla del dominio; se rechaza si acierta más de las que cuentan. */
export function aciertoCalculadoPorElDominio(acertadas: number, cuentan: number): Resultado<number> {
  if (acertadas > cuentan) return rechazar('No puede haber más aciertos que preguntas.');
  return aceptar(porcentajeDeAcierto({ acertadas, cuentan }));
}
