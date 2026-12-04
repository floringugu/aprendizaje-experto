import type { AperturaSesion, IntencionDelPlan, ResultadoBucle } from '../../../src/aplicacion/bucl/bucle.ts';

/** Lo que recuerdan los pasos de BUCL entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioBucle {
  /** Lo que devolvió el último bucle semanal. */
  resultado: ResultadoBucle | undefined;
  /** Lo que vio la persona al abrir la última sesión (BUCL-1). */
  apertura: AperturaSesion | undefined;
  /** Intención de implementación que la persona escribe en el paso 5 del bucle (BUCL-3.4). */
  intencion: IntencionDelPlan | undefined;
  /** Texto de la intención que dejó escrita la semana anterior (BUCL-3.2). */
  intencionAnterior: string | undefined;
  /** Lo que debe seguir igual tras terminar el bucle: el progreso antes de ello (BUCL-3.4). */
  foto: string | undefined;
}
