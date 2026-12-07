// Lo que comparten los tests del nivel experto (TARE-3): las cifras de los antecedentes, exámenes entregados con un
// acierto dado y un dominio con ellos. No es un fichero de tests: vitest solo recoge los *.test.ts.
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import type { ExamenEntregado } from '../../../../src/aplicacion/tare/estado-examen.ts';
import { evaluarNivelExperto } from '../../../../src/aplicacion/tare/nivel-experto.ts';
import { DOMINIO, INICIO, prepararExamen, type Preparado } from './preparacion-examen.ts';

export const PETICION = { dominio: DOMINIO };

/** Las cifras de los antecedentes de TARE-3: el 85 %, dos exámenes y 3 meses de separación. */
export const CONFIGURACION: Record<string, { valor: unknown }> = {
  acierto_examen_final: { valor: 0.85 },
  examenes_finales_requeridos: { valor: 2 },
  separacion_minima_examenes_finales_meses: { valor: 3 },
};

/** Un examen entregado ese día (a mediodía, en UTC) con `acertadas` cerradas acertadas de `total`, las primeras. */
export function examenConAciertos(dia: string, acertadas: number, total: number): ExamenEntregado {
  return {
    entregadoEn: new Date(`${dia}T12:00:00Z`),
    preguntas: Array.from({ length: total }, (_, posicion) => ({
      id: `P${String(posicion + 1)}`,
      objetivo: 'O1',
      tipo: 'cerrada',
      enunciado: `Enunciado de P${String(posicion + 1)}`,
      respuesta: 'b',
      resultado: posicion < acertadas ? 'acertada' : 'fallada',
    })),
  };
}

/** Un examen entregado ese día (a mediodía, en UTC) con ese porcentaje de acierto: 100 cerradas, las primeras acertadas. */
export const examenDel = (dia: string, acierto: number): ExamenEntregado => examenConAciertos(dia, acierto, 100);

/** Un dominio con esos exámenes entregados, en ese orden, y `CONFIGURACION` con los cambios de `cifras`. */
export function conExamenesYCifras(examenes: readonly ExamenEntregado[], cifras: ParametrosJson): Preparado {
  const preparado = prepararExamen(INICIO, { ...CONFIGURACION, ...cifras });
  examenes.forEach((examen) => {
    preparado.estado.examen.registrar(examen);
  });
  return preparado;
}

/** Un dominio con esos exámenes entregados y la configuración de los antecedentes. */
export const conExamenes = (...examenes: readonly ExamenEntregado[]): Preparado => conExamenesYCifras(examenes, {});

export const evaluar = ({ entorno }: Preparado) => evaluarNivelExperto(entorno, PETICION);
