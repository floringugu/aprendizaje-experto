// La regla del intercalado (INTE): qué problemas entran en la mezcla de una sesión y en qué orden.
// Es pura: recibe los datos ya leídos y no sabe del estado ni de la configuración.

import type { Fase } from '../mast/fases.ts';

/** Una categoría del dominio; sin `grupo`, no tiene parecidas y no se intercala (@INTE-2.2). */
export interface CategoriaDeLaMezcla {
  readonly id: string;
  readonly grupo?: string;
}

/** Un objetivo y si la persona ya lo domina: uno nuevo se practica por bloques hasta dominarlo (@INTE-4.1). */
export interface ObjetivoDeLaMezcla {
  readonly id: string;
  readonly dominado: boolean;
}

/** Un problema (no un hecho) con lo que la regla necesita saber de él. */
export interface ProblemaDeLaMezcla {
  readonly id: string;
  readonly categoria: string;
  readonly objetivo: string;
  /** Un reservado entra tras los demás del grupo y una sola vez (@INTE-5.1, @INTE-5.3). */
  readonly reservado: boolean;
  /** Un problema del borrador no entra nunca (@INTE-6.1). */
  readonly borrador: boolean;
  /** Tiene al menos un intento en una sesión intercalada. */
  readonly intentoIntercalado: boolean;
  /** Tiene algún intento, de cualquier contexto: un reservado respondido ya no es un caso nuevo (@INTE-5.3). */
  readonly respondido: boolean;
}

export interface EntradaDeLaMezcla {
  /** La fase de la persona. */
  readonly fase: Fase;
  /** `fase_intercalado`, ya leído por quien llama: solo en esa fase se intercala (@INTE-1.1, @INTE-1.2). */
  readonly faseIntercalado: string;
  /** El grupo de parecidas de la sesión. */
  readonly grupo: string;
  readonly categorias: readonly CategoriaDeLaMezcla[];
  readonly objetivos: readonly ObjetivoDeLaMezcla[];
  /** En el orden del contenido. */
  readonly problemas: readonly ProblemaDeLaMezcla[];
}

/**
 * Los ids de los problemas de una sesión intercalada del grupo, en el orden en que se presentan.
 * Una lista vacía quiere decir que la sesión no se intercala: la fase no es `faseIntercalado`, o no hay
 * nada que mezclar; quien llama la monta por bloques.
 *
 * Entran los problemas de categorías del grupo (@INTE-2.1), de objetivos dominados (@INTE-4.1) y que no
 * son del borrador (@INTE-6.1). Los no reservados se mezclan por turnos entre categorías, de modo que dos
 * seguidos casi nunca son de la misma. Los reservados van al final, solo si todos los demás que entran
 * ya tienen un intento intercalado, y los respondidos no vuelven (@INTE-5.1, @INTE-5.3).
 */
export function problemasDeLaMezcla(entrada: EntradaDeLaMezcla): readonly string[] {
  void entrada;
  throw new Error('pendiente');
}
