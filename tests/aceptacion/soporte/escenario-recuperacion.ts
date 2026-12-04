import type { ItemPresentado, Repaso } from '../../../src/aplicacion/comun/sesiones.ts';

/** Lo que recuerdan los pasos de RECU entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioRecuperacion {
  /** Las veces que se le presentó un mismo ítem en distintos contextos (RECU-4). */
  readonly presentaciones: ItemPresentado[] = [];
  /** Ítem que la persona falló en su primer intento de la sesión, el que vuelve (RECU-6). */
  itemFallado: string | undefined;
  /** Los repasos programados justo después de ese primer intento (RECU-6.7). */
  repasosTrasElFallo: readonly Repaso[] | undefined;
}
