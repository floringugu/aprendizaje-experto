// La regla del intercalado (INTE): qué problemas entran en la mezcla de una sesión y en qué orden.
// Es pura: recibe los datos ya leídos y no sabe del estado ni de la configuración.

import { intercalarPorTurnos } from '../comun/turnos.ts';
import type { Fase } from '../mast/fases.ts';

/** Una categoría del dominio; sin `grupo`, no tiene parecidas y no se intercala (@INTE-2.2). */
interface CategoriaDeLaMezcla {
  readonly id: string;
  readonly grupo?: string;
}

/** Un objetivo y si la persona ya lo domina: uno nuevo se practica por bloques hasta dominarlo (@INTE-4.1). */
interface ObjetivoDeLaMezcla {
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
  // Fuera de la fase configurada no se intercala; quien llama monta la sesión por bloques (@INTE-1.1, @INTE-1.2).
  if (entrada.fase !== entrada.faseIntercalado) return [];
  const candidatos = candidatosDelGrupo(entrada);
  const noReservados = candidatos.filter((problema) => !problema.reservado);
  const reservados = candidatos.filter((problema) => problema.reservado);
  const mezclados = mezclarPorCategorias(noReservados);
  // Los reservados esperan a que la persona haya practicado la discriminación con todos los demás (@INTE-5.1).
  // Con una lista vacía de no reservados, `every` da verdadero y entran (no hay nada que esperar).
  if (!noReservados.every((problema) => problema.intentoIntercalado)) return mezclados;
  // Un reservado ya respondido dejó de ser un caso nuevo y no vuelve (@INTE-5.3).
  const nuevos = reservados.filter((problema) => !problema.respondido);
  return [...mezclados, ...nuevos.map((problema) => problema.id)];
}

/**
 * Los problemas que pueden entrar en la mezcla del grupo, en el orden del contenido: de categorías del
 * grupo (@INTE-2.1, @INTE-2.2), de objetivos dominados (@INTE-4.1) y que no son del borrador (@INTE-6.1).
 */
function candidatosDelGrupo(entrada: EntradaDeLaMezcla): ProblemaDeLaMezcla[] {
  const categoriasDelGrupo = new Set(
    entrada.categorias.filter((categoria) => categoria.grupo === entrada.grupo).map((categoria) => categoria.id),
  );
  // Un objetivo desconocido no está en este conjunto, así que no entra.
  const objetivosDominados = new Set(
    entrada.objetivos.filter((objetivo) => objetivo.dominado).map((objetivo) => objetivo.id),
  );
  return entrada.problemas.filter(
    (problema) =>
      categoriasDelGrupo.has(problema.categoria) && objetivosDominados.has(problema.objetivo) && !problema.borrador,
  );
}

/**
 * Agrupa por categoría (en el orden de su primera aparición, y con el orden del contenido dentro de cada una)
 * y las mezcla por turnos, de modo que dos seguidos casi nunca son de la misma categoría (@INTE-2.1).
 */
function mezclarPorCategorias(problemas: readonly ProblemaDeLaMezcla[]): string[] {
  const porCategoria = new Map<string, string[]>();
  for (const problema of problemas) {
    const ids = porCategoria.get(problema.categoria) ?? [];
    ids.push(problema.id);
    porCategoria.set(problema.categoria, ids);
  }
  return intercalarPorTurnos([...porCategoria.values()]);
}
