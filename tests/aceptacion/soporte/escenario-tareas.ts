import type {
  EvaluacionTarea,
  NivelExperto,
  PeticionEvaluacionExterna,
  TareaPresentada,
} from '../../../src/aplicacion/tare/tareas.ts';

/** Lo que recuerdan los pasos de TARE entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioTareas {
  nivel: NivelExperto | undefined;
  /** Última tarea que la aplicación presentó a la persona (TARE-1). */
  tareaPresentada: TareaPresentada | undefined;
  /** Lo que ve la persona al consultar la evaluación de una tarea (TARE-1.3). */
  evaluacionTarea: EvaluacionTarea | undefined;
  /** Última evaluación externa que se intentó registrar, aceptada o rechazada (TARE-2). */
  evaluacionRegistrada: PeticionEvaluacionExterna | undefined;
  /** Propiedad que el escenario estropeó a propósito al registrar una evaluación (TARE-2.2). */
  problemaRegistrado: string | undefined;
}
