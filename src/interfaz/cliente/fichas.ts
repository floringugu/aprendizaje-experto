import { UMBRAL_DEL_DESLIZAMIENTO_PX } from './constantes.ts';

// La lógica de las fichas de estudio (AYUD): qué ficha se ve y qué se enseña con ella. Sin DOM, para probarla sin él;
// `principal.ts` solo la une al HTML de `src/interfaz/render/fichas.ts` (los atributos `data-fichas*`).

/** Qué se ve con una ficha dada. Todo con tantos elementos como fichas, salvo los botones. */
export interface VistaDeLasFichas {
  /** Una marca por ficha: solo la actual es `true`. */
  readonly visibles: readonly boolean[];
  /** Cuántos segmentos del progreso están llenos: los de las fichas hasta la actual, ella incluida. */
  readonly segmentosLlenos: number;
  /** «Anterior» se ve salvo en la primera ficha. */
  readonly anterior: boolean;
  /** «Siguiente» se ve salvo en la última ficha. */
  readonly siguiente: boolean;
  /** Lo que sigue tras la última ficha (`fichas__final`) se ve solo en ella. */
  readonly final: boolean;
}

/** Lo que se ve con la ficha `actual` (desde 0) de `total` (al menos 1). */
export function vistaDeLasFichas(actual: number, total: number): VistaDeLasFichas {
  const ultima = total - 1;
  return {
    visibles: Array.from({ length: total }, (_, indice) => indice === actual),
    // El progreso cuenta fichas, no posiciones: con la ficha 0 ya hay un segmento lleno.
    segmentosLlenos: actual + 1,
    anterior: actual > 0,
    siguiente: actual < ultima,
    final: actual === ultima,
  };
}

/** Deja `indice` dentro de las fichas que existen: de la primera (0) a la última (`total - 1`). */
function dentroDeLosExtremos(indice: number, total: number): number {
  return Math.min(Math.max(indice, 0), total - 1);
}

/** La ficha a la que lleva un botón: `siguiente` o `anterior`, sin pasarse de la primera ni de la última. */
export function fichaTrasElBoton(actual: number, total: number, boton: 'anterior' | 'siguiente'): number {
  const destino = boton === 'siguiente' ? actual + 1 : actual - 1;
  return dentroDeLosExtremos(destino, total);
}

/**
 * La ficha a la que lleva un deslizamiento horizontal de `desplazamientoX` px (`clientX` final menos inicial): hacia la
 * izquierda más de `UMBRAL_DEL_DESLIZAMIENTO_PX`, la siguiente; hacia la derecha más del umbral, la anterior (sin pasarse
 * de la primera ni de la última); con el umbral justo o menos, la misma.
 */
export function fichaTrasElDeslizamiento(actual: number, total: number, desplazamientoX: number): number {
  // `clientX` crece hacia la derecha: un desplazamiento negativo es un dedo que va a la izquierda, o sea, «siguiente».
  if (desplazamientoX < -UMBRAL_DEL_DESLIZAMIENTO_PX) return fichaTrasElBoton(actual, total, 'siguiente');
  if (desplazamientoX > UMBRAL_DEL_DESLIZAMIENTO_PX) return fichaTrasElBoton(actual, total, 'anterior');
  return actual;
}
