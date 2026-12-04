import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';

/** Los cinco pasos del bucle semanal, en el orden del informe (BUCL-2.1). */
export type ClavePaso = 'resultados' | 'calibracion' | 'ajuste_ayuda' | 'repasos' | 'revision_plan';

/** Los dos grupos de ítems de un objetivo que tienen cada uno su silueta: practicados y reservados (CALI-4.4). */
export type GrupoDeItems = 'practicados' | 'reservados';

/** Lo que dibuja la silueta: el hueco entre el relleno y el contorno, el ajuste justo o el relleno que sobresale. */
export type FormaDeSilueta = 'contorno_sobresale' | 'ajustada' | 'relleno_sobresale';

/**
 * Silueta de un grupo de ítems de un objetivo (pantalla 1, CALI-4). Con menos ítems que el mínimo no hay dibujo
 * y solo queda el `texto` «Aún no hay datos suficientes: 4 de 5 ítems»; un grupo sin ningún ítem respondido no tiene silueta.
 */
export interface Silueta {
  readonly objetivo: string;
  readonly grupo: GrupoDeItems;
  readonly dibujo?: {
    /** Confianza media del último intento de cada ítem, entera, de 0 a 100: el contorno discontinuo. */
    readonly contorno: number;
    /** Acierto sin ayuda del último intento de cada ítem, entero, de 0 a 100: el relleno. */
    readonly relleno: number;
    /** «6 de 10». */
    readonly frecuencia: string;
    readonly forma: FormaDeSilueta;
    /** «La confianza supera al acierto en 30 puntos», calculada con los enteros mostrados. */
    readonly frase: string;
  };
  /** Lo que encabeza la silueta: empieza por el objetivo y el grupo de ítems, «O1, ítems practicados» (CALI-6.4). */
  readonly titulo: string;
  /** El texto que ve la persona bajo el título; con datos insuficientes, el aviso y nada más. */
  readonly texto: string;
}

export type EstadoDeTarjeta = 'sigue_en_pie' | 'fallada_en_la_prueba';

/** Una tarjeta de la prueba de retención (pantalla 2, CALI-5): un ítem dado por seguro. */
export interface Tarjeta {
  readonly objetivo: string;
  readonly item: string;
  readonly estado: EstadoDeTarjeta;
}

/** Lo que ve la persona al abrir una tarjeta (CALI-5.6, CALI-11.9): el ítem, no un intento. */
interface TarjetaAbierta {
  readonly item: string;
  readonly enunciado: string;
  readonly respuestaCorrecta: string;
  /** La que declaró en su último intento antes de la prueba (o en la prueba del experimento). */
  readonly confianza: number;
}

/**
 * Confianza y acierto en puntos de 0 a 100, igual que la escala de confianza (CALI-2.1), y las pantallas
 * de calibración (CALI-4 a CALI-6): cada bucle enseña como mucho una, las tarjetas antes que las siluetas.
 */
export interface Calibracion {
  readonly hayRespuestas: boolean;
  readonly confianzaMedia?: number;
  readonly acierto?: number;
  readonly diferencia?: number;
  readonly siluetas: readonly Silueta[];
  readonly tarjetas: readonly Tarjeta[];
  /** «Siguen en pie 6 de 12»; solo si hay tarjetas. */
  readonly recuento?: string;
  /**
   * Todos los textos de la pantalla enseñada, en el orden en que salen: los títulos, los textos y las frases de
   * las siluetas, o el recuento y las etiquetas de las tarjetas (CALI-6.2 a CALI-6.4).
   */
  readonly textos: readonly string[];
}

interface AjusteAyuda {
  readonly objetivo: string;
  readonly pasosRetiradosAntes: number;
  readonly pasosRetiradosDespues: number;
}

export interface ResultadoBucle {
  readonly pasos: readonly ClavePaso[];
  readonly resultados: {
    /** Fracción de 0 a 1 por objetivo con intentos sin ayuda en la semana. */
    readonly aciertoSinAyudaPorObjetivo: Readonly<Record<string, number>>;
    readonly pideAutoevaluacion: boolean;
  };
  readonly calibracion: Calibracion;
  readonly ajustes: readonly AjusteAyuda[];
  readonly repasos: { readonly ventanaDias: number; readonly cantidad: number };
  readonly revisionPlan: {
    readonly pideIntencion: boolean;
    readonly formatoIntencion: 'si X, entonces Y';
    readonly intencionAnterior?: string;
    readonly puedeConfirmarAnterior: boolean;
    readonly recordatorioSueno: boolean;
  };
}

export interface AperturaSesion {
  /** Cuántos bucles se han ejecutado al abrir la sesión: nunca más de uno (BUCL-1.2). */
  readonly bucles: number;
  readonly proximoBucle: Date;
}

export type IntencionDelPlan =
  { readonly accion: 'confirmar_anterior' } | { readonly accion: 'nueva'; readonly texto: string };

export interface CasosDeBucle {
  /** La persona abre la aplicación para estudiar; si toca, se ejecuta el bucle (BUCL-1). */
  abrirSesion(peticion: PeticionDominio): Resultado<AperturaSesion>;
  ejecutarBucle(peticion: PeticionDominio): Resultado<ResultadoBucle>;
  /** No se termina sin intención de implementación (BUCL-3.1). */
  terminarBucle(peticion: { readonly dominio: string; readonly intencion?: IntencionDelPlan }): Resultado<null>;
  /** Abre la tarjeta de un ítem de la última pantalla de calibración o del último resultado del experimento. */
  abrirTarjeta(peticion: { readonly dominio: string; readonly item: string }): Resultado<TarjetaAbierta>;
}
