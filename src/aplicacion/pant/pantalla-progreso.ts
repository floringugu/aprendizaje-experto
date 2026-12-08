import type { Entorno } from '../comun/estado.ts';
import type { Resultado } from '../comun/resultado.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';
import type { ModeloDeProgreso } from './pantallas.ts';

/**
 * El modelo de «Progreso» de un dominio (PANT-11): sus objetivos en el orden del contenido, sin cambiar nada del estado.
 * Rechaza un dominio que no existe o cuyo contenido no se puede leer, con el motivo de `consultarProgreso`. Para cada objetivo:
 * - `nombre` e `icono`: los de `nombresDeLosObjetivos(mesa, maximo)` (`src/aplicacion/mate/propuestas-de-nombre.ts`), con la mesa de
 *   `leerMesa` y `reglasDeNombre(leerParametros()).maximo`; el respaldo ya va dentro. Si `leerMesa` rechaza, se usa el nombre de
 *   respaldo con el icono `ICONO_DE_RESPALDO` de la instrucción del contenido;
 * - `color`, `candado`, `rango` e `insignia`: `paradaDeUnObjetivo(estado en la ruta, rangoDelObjetivo(...))`, con `rangoDelObjetivo` de
 *   `src/aplicacion/mast/rangos.ts` llamado dentro de `enDominio`;
 * - `barra`: solo en Bronce (en los tres niveles). `acierto` es el acierto sin ayuda de `consultarProgreso` (0 si aún no se mide),
 *   `umbral` es `umbral_dominio` y `texto` el acierto en porcentaje entero con «%» tras un espacio: «45 %» (PANT-11.4);
 * - `proximaPrueba`: solo en Plata y en Oro, `AAAA-MM-DD` (en UTC) de `fechasDeRetencion(dominadoDesde, semanas)[n]`, con `n` el
 *   número de pruebas de retención del objetivo que cuentan (las que `pruebaDeRetencionEnCurso` pone en una ventana, como en
 *   `src/dominio/mast/rangos.ts`): Plata, 0; Oro, 1 (PANT-11.5). Sin la fecha, la clave no sale.
 * El modelo lleva el tema elegido (`leerTemaElegido`) y ninguna clave de clasificación, comparación, comunidad, racha ni puntos (PANT-11.7).
 */
export function modeloDeProgreso(entorno: Entorno, dominio: string): Resultado<ModeloDeProgreso> {
  return sinImplementar(entorno, dominio);
}
