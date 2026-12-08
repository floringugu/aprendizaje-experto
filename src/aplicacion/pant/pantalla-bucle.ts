import type { AjusteAyuda, Calibracion, ResultadoBucle } from '../bucl/bucle.ts';
import type { ClavePaso } from '../../dominio/bucl/pasos.ts';
import type { ModeloDeProgreso, ObjetivoDeProgreso } from './pantallas.ts';

// El modelo de las fichas del bucle semanal (BUCL, ticket `bucl-pantallas`): lo que `ejecutarBucle` presenta, con las
// cuentas de lo que se ve ya hechas. Datos, no HTML: el HTML lo arman `src/interfaz/pantallas/bucl/`. Decisiones en
// «## Diseño» de `docs/tickets/bucl-pantallas.md`.

/** El porcentaje de acierto sin ayuda de un objetivo en el paso 1, entero, de 0 a 100. */
export interface ResultadoDeObjetivo {
  readonly objetivo: string;
  readonly porcentaje: number;
  /**
   * Cómo se enseña el objetivo: su nombre y su icono, y el color, la insignia y el candado de su parada (PANT-11, PANT-14), los de su
   * fila en «Progreso». Sin ella (no hay modelo de «Progreso», o el objetivo no está en él), la ficha enseña el id como nombre y no
   * pinta parada.
   */
  readonly parada?: Pick<ObjetivoDeProgreso, 'nombre' | 'icono' | 'color' | 'insignia' | 'candado'> | undefined;
  /** Lo que cambió su rango desde el bucle anterior («Series y sucesiones vuelve a Bronce II»), de `cambiosDeRangoPorObjetivo` (BUCL-4). */
  readonly cambioDeRango?: string | undefined;
}

/** Lo que cambia la ayuda de un objetivo en el paso 3: «menos» (retira más pasos) o «más» (devuelve alguno). */
export interface CambioDeAyuda {
  readonly objetivo: string;
  readonly cambio: 'menos' | 'mas';
}

/** El paso 3, «Ajuste de la ayuda»: solo lo que cambia (decisión 3 del dueño), y los que siguen igual en una línea. */
interface AjusteDeLaAyuda {
  /**
   * Si es el primer bucle: la persona no ha terminado ninguno todavía (`revisionPlan.puedeConfirmarAnterior` falso).
   * Solo entonces la ficha enseña la explicación; después queda plegada (decisión 2 del dueño).
   */
  readonly primerBucle: boolean;
  /** En el orden de `ResultadoBucle.ajustes`, que es el del contenido. */
  readonly cambios: readonly CambioDeAyuda[];
  /**
   * Los objetivos con intentos sin ayuda esta semana (las claves de `resultados.aciertoSinAyudaPorObjetivo`, en su orden)
   * que no están en `cambios`. Un objetivo sin intentos de la semana no sale, aunque su ayuda tampoco cambie.
   */
  readonly siguenIgual: readonly string[];
}

/** Una ficha por paso: el paso en curso, y los datos de los cinco para poder mirar los anteriores. */
export interface ModeloDeBucle {
  /** El paso en que va la persona (`ResultadoBucle.pasoActual`). */
  readonly paso: ClavePaso;
  /** Los cinco pasos, en orden (`ResultadoBucle.pasos`). */
  readonly pasos: readonly ClavePaso[];
  /**
   * El nombre con que se enseña cada objetivo (`ResultadoBucle.resultados.nombresPorObjetivo`, PANT-14.1): lo usan las frases
   * y las tarjetas de los pasos 1 a 3 en vez del id. Un id que no está aquí se escribe tal cual.
   */
  readonly nombres: Readonly<Record<string, string>>;
  /** Un objetivo por clave de `aciertoSinAyudaPorObjetivo`, en su orden. */
  readonly resultados: readonly ResultadoDeObjetivo[];
  /** Tal como lo da `ejecutarBucle`: la ficha enseña lo que traiga. */
  readonly calibracion: Calibracion;
  readonly ajuste: AjusteDeLaAyuda;
  readonly repasos: ResultadoBucle['repasos'];
  /** Tal como lo da `ejecutarBucle`: `intencionAnterior` y `puedeConfirmarAnterior` deciden el paso 5. */
  readonly plan: ResultadoBucle['revisionPlan'];
}

/**
 * El modelo de las fichas a partir de lo que presenta `ejecutarBucle`, sin cambiar nada:
 * - `resultados`: cada objetivo de `aciertoSinAyudaPorObjetivo`, en su orden, con `porcentaje` el acierto por cien
 *   redondeado al entero más cercano (0,9 es 90; 0,745 es 75); con `progreso` (el «Progreso» del dominio), la `parada` de su fila
 *   (`nombre`, `icono`, `color`, `insignia` y `candado` del objetivo con ese id; sin fila, sin `parada`); y con
 *   `resultado.resultados.cambiosDeRangoPorObjetivo[objetivo]`, el `cambioDeRango`;
 * - `ajuste.cambios`: cada `AjusteAyuda` de `ajustes`, en su orden: `menos` si `pasosRetiradosDespues` es mayor que
 *   `pasosRetiradosAntes` (retira más pasos, o sea, menos ayuda) y `mas` si es menor;
 * - `ajuste.siguenIgual` y `ajuste.primerBucle`, como dicen sus comentarios;
 * - `paso`, `pasos`, `nombres`, `calibracion`, `repasos` y `plan`, tal cual.
 */
export function modeloDelBucle(resultado: ResultadoBucle, progreso?: ModeloDeProgreso): ModeloDeBucle {
  const cambios = resultado.ajustes.map(cambioDeAyuda);
  return {
    paso: resultado.pasoActual,
    pasos: resultado.pasos,
    nombres: resultado.resultados.nombresPorObjetivo,
    resultados: resultadosPorObjetivo(resultado, progreso),
    calibracion: resultado.calibracion,
    ajuste: {
      primerBucle: !resultado.revisionPlan.puedeConfirmarAnterior,
      cambios,
      siguenIgual: objetivosQueSiguenIgual(resultado.resultados.aciertoSinAyudaPorObjetivo, cambios),
    },
    repasos: resultado.repasos,
    plan: resultado.revisionPlan,
  };
}

// Para redondear a entero un porcentaje; como en `pant-practica.ts`, el 100 no se escribe suelto.
const CIEN = Number('100');

/** Un objetivo por clave, en su orden, con el acierto (fracción de 0 a 1) pasado a entero de 0 a 100, su parada y su cambio de rango. */
function resultadosPorObjetivo(
  resultado: ResultadoBucle,
  progreso: ModeloDeProgreso | undefined,
): ResultadoDeObjetivo[] {
  const cambios = resultado.resultados.cambiosDeRangoPorObjetivo;
  return Object.entries(resultado.resultados.aciertoSinAyudaPorObjetivo).map(([objetivo, fraccion]) => {
    const fila = progreso?.objetivos.find((candidato) => candidato.objetivo === objetivo);
    return {
      objetivo,
      porcentaje: Math.round(fraccion * CIEN),
      parada:
        fila === undefined
          ? undefined
          : {
              nombre: fila.nombre,
              icono: fila.icono,
              color: fila.color,
              insignia: fila.insignia,
              candado: fila.candado,
            },
      cambioDeRango: cambios?.[objetivo],
    };
  });
}

/**
 * Si los pasos retirados suben, la persona recibe menos ayuda («menos»); si bajan, recibe más («mas»).
 * `ajustes` solo trae objetivos que cambian (AYUD-2.5), así que nunca hay empate.
 */
function cambioDeAyuda(ajuste: AjusteAyuda): CambioDeAyuda {
  const retiraMas = ajuste.pasosRetiradosDespues > ajuste.pasosRetiradosAntes;
  return { objetivo: ajuste.objetivo, cambio: retiraMas ? 'menos' : 'mas' };
}

/** Los objetivos con intentos esta semana (las claves de `aciertos`, en su orden) cuya ayuda no cambia. */
function objetivosQueSiguenIgual(
  aciertos: Readonly<Record<string, number>>,
  cambios: readonly CambioDeAyuda[],
): string[] {
  const cambiados = new Set(cambios.map((cambio) => cambio.objetivo));
  return Object.keys(aciertos).filter((objetivo) => !cambiados.has(objetivo));
}

/** El número del paso (de 1 a 5): su posición en `pasos` más uno. Con un paso que no está en `pasos`, 0. */
export function numeroDePaso(pasos: readonly ClavePaso[], paso: ClavePaso): number {
  return pasos.indexOf(paso) + 1;
}
