import {
  AMORTIGUAMIENTO_AL_CERRAR,
  AMORTIGUAMIENTO_AL_SOLTAR,
  DECELERACION,
  FACTOR_DE_RESISTENCIA_ELASTICA,
  FRACCION_DE_CIERRE,
  RESPUESTA_AL_CERRAR_S,
  RESPUESTA_AL_SOLTAR_S,
  UMBRAL_DE_ARRASTRE_PX,
  VENTANA_DE_VELOCIDAD_MS,
} from './constantes.ts';

// El gesto de las hojas, como las describe docs/plan.md §17.3: cuentas puras, sin DOM. Las posiciones son
// píxeles medidos desde donde está la hoja abierta, y crecen hacia abajo; el tiempo, en milisegundos.

/** Un punto del arrastre: dónde estaba el dedo (`posicionPx`) y cuándo (`instanteMs`). */
export interface MuestraDeArrastre {
  readonly instanteMs: number;
  readonly posicionPx: number;
}

/** El muelle de una animación: `amortiguamiento` 1 no rebota; `respuestaS` es lo que tarda en llegar. */
export interface Muelle {
  readonly amortiguamiento: number;
  readonly respuestaS: number;
}

/** Qué hace la hoja al soltarla: adónde va y con qué muelle. */
export interface DestinoDeLaHoja {
  readonly cierra: boolean;
  readonly muelle: Muelle;
}

/** Lo que hay cuando no hay muestras: el mismo punto como primera y última, sin tiempo entre ellas. */
const SIN_MUESTRA: MuestraDeArrastre = { instanteMs: 0, posicionPx: 0 };

/** El arrastre empieza cuando el dedo se ha movido el umbral, hacia donde sea. */
export function empiezaElArrastre(desplazamientoPx: number): boolean {
  return Math.abs(desplazamientoPx) >= UMBRAL_DE_ARRASTRE_PX;
}

/** Dónde se dibuja la hoja con el dedo a `desplazamientoPx`: hacia arriba (negativo) resiste. */
export function posicionDeLaHoja(desplazamientoPx: number): number {
  return Math.max(desplazamientoPx, 0) + Math.min(desplazamientoPx, 0) * FACTOR_DE_RESISTENCIA_ELASTICA;
}

/**
 * La velocidad del dedo en píxeles por milisegundo, con las muestras de los últimos 100 ms antes de
 * `ahoraMs`. Con menos de dos muestras en esa ventana (o sin tiempo entre ellas) vale 0.
 */
export function velocidadAlSoltar(muestras: readonly MuestraDeArrastre[], ahoraMs: number): number {
  const recientes = muestras.filter((muestra) => ahoraMs - muestra.instanteMs <= VENTANA_DE_VELOCIDAD_MS);
  const [primera = SIN_MUESTRA, ...siguientes] = recientes;
  const ultima = siguientes.at(-1) ?? primera;
  const duracionMs = ultima.instanteMs - primera.instanteMs;
  return duracionMs === 0 ? 0 : (ultima.posicionPx - primera.posicionPx) / duracionMs;
}

/** Dónde acabaría la hoja si siguiera con la velocidad y se frenara con la deceleración (§17.3). */
export function posicionProyectada(posicionPx: number, velocidadPxPorMs: number): number {
  return posicionPx + (velocidadPxPorMs * DECELERACION) / (1 - DECELERACION);
}

/** Qué hace la hoja al soltarla: se cierra si lo proyectado pasa de la mitad de su altura. */
export function destinoAlSoltar(proyeccionPx: number, alturaDeLaHojaPx: number): DestinoDeLaHoja {
  return {
    cierra: proyeccionPx > alturaDeLaHojaPx * FRACCION_DE_CIERRE,
    muelle: { amortiguamiento: AMORTIGUAMIENTO_AL_SOLTAR, respuestaS: RESPUESTA_AL_SOLTAR_S },
  };
}

/** El muelle al cerrar tocando el velo, «Cerrar» o Escape: sin rebote. */
export function muelleAlCerrar(): Muelle {
  return { amortiguamiento: AMORTIGUAMIENTO_AL_CERRAR, respuestaS: RESPUESTA_AL_CERRAR_S };
}
