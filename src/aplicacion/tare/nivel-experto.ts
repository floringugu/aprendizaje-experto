// El nivel experto lo dan los exámenes finales aprobados (TARE-3), no el criterio de dominio: dominar todos los
// objetivos, aun en la fase avanzado/experto, no lo da (@MAST-6.5). La regla es del dominio (`nivelSegunExamenes`);
// aquí se le dan los exámenes entregados del dominio y las cifras de la configuración.
import { enPorcentaje } from '../../dominio/comun/porcentaje.ts';
import { aciertoDelExamen } from '../../dominio/tare/examen-final.ts';
import { nivelSegunExamenes } from '../../dominio/tare/nivel-experto.ts';
import type { Entorno } from '../comun/estado.ts';
import { parametroNumerico } from '../comun/parametros.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { ParametrosJson } from '../comun/puertos.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar } from '../comun/resultado.ts';
import { alDia } from './entregar-examen.ts';
import type { ExamenEntregado } from './estado-examen.ts';
import { soloElDia } from './formato-de-datos.ts';
import type { CodigoAviso, ExamenAprobado, NivelExperto, ReglaDelNivel } from './tareas.ts';

/** Los tres avisos que acompañan siempre al nivel (TARE-3.1). */
const AVISOS: readonly CodigoAviso[] = [
  'nivel_experto_lo_dan_examenes_finales',
  'definicion_es_convencion_no_estandar',
  'no_da_titulos',
];

/** Las cifras de la regla que citan los textos, leídas de la configuración en cada llamada (TARE-3.5). */
function reglaDelNivel(parametros: ParametrosJson, aciertoMinimo: number): ReglaDelNivel {
  return {
    examenesRequeridos: parametroNumerico(parametros, 'examenes_finales_requeridos'),
    // El parámetro es una proporción (0,85); las pantallas citan el porcentaje entero (85 %).
    aciertoParaAprobar: enPorcentaje(aciertoMinimo),
    separacionMinimaMeses: parametroNumerico(parametros, 'separacion_minima_examenes_finales_meses'),
  };
}

/** Un examen entregado con su acierto y si aprueba con `aciertoMinimo`. */
function conAcierto(entregado: ExamenEntregado, aciertoMinimo: number) {
  const { aprobado, acierto } = aciertoDelExamen(entregado.preguntas, aciertoMinimo);
  return { entregadoEn: entregado.entregadoEn, aprobado, acierto };
}

/** Los exámenes aprobados tal como los lista el nivel: el orden de entrega, que es del más antiguo al más reciente. */
function listarAprobados(examenes: readonly ReturnType<typeof conAcierto>[]): readonly ExamenAprobado[] {
  return examenes
    .filter(({ aprobado }) => aprobado)
    .map(({ entregadoEn, acierto }) => ({
      fecha: soloElDia(entregadoEn),
      acierto,
      // Sin preguntas que cuenten (`cuentan` 0) el examen no se aprueba (TARE-4.4): aquí `cuentan` nunca es 0.
      porcentaje: enPorcentaje(acierto.acertadas / acierto.cuentan),
    }));
}

/**
 * `nivelSegunExamenes` con los exámenes entregados del dominio (aprobado = `aciertoDelExamen` con
 * `acierto_examen_final`), `examenes_finales_requeridos` y `separacion_minima_examenes_finales_meses`, que se leen en
 * cada evaluación (TARE-3.5). Lleva siempre los tres avisos: el nivel lo dan los exámenes finales, la definición es una
 * convención y no da títulos (TARE-3.1). `otroAprobadoDesde`, en AAAA-MM-DD (UTC). `examenesAprobados` son todos los
 * entregados que aprueban, del más antiguo al más reciente, aunque no cuenten para la separación mínima, cada uno con
 * su día (AAAA-MM-DD, UTC), su acierto y su porcentaje entero (TARE-3.7). `regla` da las cifras que citan los textos
 * (`examenesRequeridos`, `aciertoParaAprobar` en porcentaje entero y `separacionMinimaMeses`), de la configuración.
 * Como los casos del examen (`alDia`), antes entrega el examen en curso si se acabó su tiempo. Rechaza, como
 * `enDominio`, un dominio que no existe.
 */
export function evaluarNivelExperto(entorno: Entorno, peticion: PeticionDominio): Resultado<NivelExperto> {
  return alDia(entorno, peticion.dominio, ({ estado }) => {
    // Las cifras se leen en cada evaluación, no al arrancar: un cambio en la configuración cuenta enseguida (TARE-3.5).
    const parametros = entorno.dependencias.leerParametros();
    const aciertoMinimo = parametroNumerico(parametros, 'acierto_examen_final');
    const regla = reglaDelNivel(parametros, aciertoMinimo);
    const examenes = estado.examen.entregados.map((entregado) => conAcierto(entregado, aciertoMinimo));
    const nivel = nivelSegunExamenes(examenes, {
      requeridos: regla.examenesRequeridos,
      separacionMeses: regla.separacionMinimaMeses,
    });
    return aceptar({
      cumpleDefinicionOperativa: nivel.cumple,
      examenesAprobados: listarAprobados(examenes),
      regla,
      avisos: AVISOS,
      otroAprobadoDesde: nivel.otroAprobadoDesde === undefined ? undefined : soloElDia(nivel.otroAprobadoDesde),
    });
  });
}
