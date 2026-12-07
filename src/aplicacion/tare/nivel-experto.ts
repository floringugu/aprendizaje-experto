// El nivel experto lo dan los exámenes finales aprobados (TARE-3), no el criterio de dominio: dominar todos los
// objetivos, aun en la fase avanzado/experto, no lo da (@MAST-6.5). La regla es del dominio (`nivelSegunExamenes`);
// aquí se le dan los exámenes entregados del dominio y las cifras de la configuración.
import { aciertoDelExamen } from '../../dominio/tare/examen-final.ts';
import { nivelSegunExamenes } from '../../dominio/tare/nivel-experto.ts';
import type { Entorno } from '../comun/estado.ts';
import { parametroNumerico } from '../comun/parametros.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar } from '../comun/resultado.ts';
import { alDia } from './entregar-examen.ts';
import type { CodigoAviso, NivelExperto } from './tareas.ts';

/** Los tres avisos que acompañan siempre al nivel (TARE-3.1). */
const AVISOS: readonly CodigoAviso[] = [
  'nivel_experto_lo_dan_examenes_finales',
  'definicion_es_convencion_no_estandar',
  'no_da_titulos',
];

/** El día de una fecha en AAAA-MM-DD, en UTC (`toISOString` siempre da UTC): se quita la hora, desde la «T». */
function soloElDia(fecha: Date): string {
  return fecha.toISOString().replace(/T.*$/, '');
}

/**
 * `nivelSegunExamenes` con los exámenes entregados del dominio (aprobado = `aciertoDelExamen` con
 * `acierto_examen_final`), `examenes_finales_requeridos` y `separacion_minima_examenes_finales_meses`, que se leen en
 * cada evaluación (TARE-3.5). Lleva siempre los tres avisos: el nivel lo dan los exámenes finales, la definición es una
 * convención y no da títulos (TARE-3.1). `otroAprobadoDesde`, en AAAA-MM-DD (UTC). Como los casos del examen
 * (`alDia`), antes entrega el examen en curso si se acabó su tiempo. Rechaza, como `enDominio`, un dominio que no existe.
 */
export function evaluarNivelExperto(entorno: Entorno, peticion: PeticionDominio): Resultado<NivelExperto> {
  return alDia(entorno, peticion.dominio, ({ estado }) => {
    // Las cifras se leen en cada evaluación, no al arrancar: un cambio en la configuración cuenta enseguida (TARE-3.5).
    const parametros = entorno.dependencias.leerParametros();
    const aciertoMinimo = parametroNumerico(parametros, 'acierto_examen_final');
    const examenes = estado.examen.entregados.map(({ entregadoEn, preguntas }) => ({
      entregadoEn,
      aprobado: aciertoDelExamen(preguntas, aciertoMinimo).aprobado,
    }));
    const nivel = nivelSegunExamenes(examenes, {
      requeridos: parametroNumerico(parametros, 'examenes_finales_requeridos'),
      separacionMeses: parametroNumerico(parametros, 'separacion_minima_examenes_finales_meses'),
    });
    return aceptar({
      cumpleDefinicionOperativa: nivel.cumple,
      avisos: AVISOS,
      otroAprobadoDesde: nivel.otroAprobadoDesde === undefined ? undefined : soloElDia(nivel.otroAprobadoDesde),
    });
  });
}
