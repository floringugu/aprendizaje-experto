import type {
  EvaluacionFase,
  EvaluacionObjetivo,
  ObjetivoConsultado,
  RangoDeDominio,
  RangoDeObjetivo,
} from '../../../src/aplicacion/mast/dominio.ts';

/** Lo que recuerdan los pasos de MAST entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioMaestria {
  /** Lo último que vio la persona al consultar un objetivo. */
  consultado: ObjetivoConsultado | undefined;
  evaluacionObjetivo: EvaluacionObjetivo | undefined;
  evaluacionFase: EvaluacionFase | undefined;
  /** El último rango de un objetivo que calculó la aplicación (MAST-9 a MAST-11). */
  rangoDeObjetivo: RangoDeObjetivo | undefined;
  /** El último rango del dominio que calculó la aplicación (MAST-12). */
  rangoDeDominio: RangoDeDominio | undefined;
  /** Las fechas de las pruebas de retención que la persona hizo en la preparación del escenario. */
  readonly pruebasHechas: string[] = [];
  /** Cómo estaban los ficheros de datos justo antes de calcular un rango (MAST-9.7). */
  ficherosAntes: string | undefined;
}
