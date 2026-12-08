import type { ClavePaso } from '../../dominio/bucl/pasos.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';

/** Los cinco pasos del bucle semanal, en el orden del informe (BUCL-2.1); su orden está en `dominio/bucl/pasos.ts`. */
export type { ClavePaso };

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

/** El cambio de pasos retirados de un objetivo en el paso 3: solo salen los objetivos cuyos pasos cambian (AYUD-2.5). */
export interface AjusteAyuda {
  readonly objetivo: string;
  readonly pasosRetiradosAntes: number;
  readonly pasosRetiradosDespues: number;
}

export interface ResultadoBucle {
  readonly pasos: readonly ClavePaso[];
  /** El paso en que va la persona: el primero al empezar el bucle y, si lo retoma, el que dejó guardado. */
  readonly pasoActual: ClavePaso;
  readonly resultados: {
    /** Fracción de 0 a 1 por objetivo con intentos sin ayuda en la semana. */
    readonly aciertoSinAyudaPorObjetivo: Readonly<Record<string, number>>;
    /**
     * Lo que dice el paso 1 junto al acierto de cada objetivo cuyo rango o nivel de Bronce cambió desde el bucle
     * anterior: «O1 empieza en Bronce I», «O2 sube a Oro», «O1 baja a Bronce II», «O1 vuelve a Bronce III»
     * (BUCL-4). Un objetivo sin cambio no sale. Compara el rango de entonces, calculado con los datos hasta la
     * fecha del bucle anterior (o hasta el final del diagnóstico, en el primero), con el de ahora; no guarda nada.
     * Solo el paso 1 lo dice: los demás pasos y el final de una sesión no hablan de rangos.
     * `ejecutarBucle` lo da siempre, vacío si no hay con qué comparar (ni bucle anterior ni diagnóstico terminado); es opcional solo
     * para los dobles de prueba de las pantallas.
     */
    readonly cambiosDeRangoPorObjetivo?: Readonly<Record<string, string>>;
    /**
     * El nombre con que se enseña cada objetivo del contenido (PANT-14.1): el de `nombreEIconoDeCadaObjetivo`, tenga o no
     * intentos en la semana. Las pantallas del bucle nombran por él los objetivos de sus frases y sus tarjetas, no por el id.
     */
    readonly nombresPorObjetivo: Readonly<Record<string, string>>;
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
  /** Cuándo toca el siguiente bucle: el inicio del último más la periodicidad (el instante de abrir, si aún no hay base). */
  readonly proximoBucle: Date;
  /**
   * Hay un bucle sin terminar, nuevo o de una sesión anterior: se presenta antes de la práctica con
   * `ejecutarBucle`, que lo retoma en `pasoActual`. `bucles` solo cuenta los que empieza esta apertura.
   */
  readonly bucleEnCurso: boolean;
}

export type IntencionDelPlan =
  { readonly accion: 'confirmar_anterior' } | { readonly accion: 'nueva'; readonly texto: string };

export interface CasosDeBucle {
  /** La persona abre la aplicación para estudiar; si toca, se ejecuta el bucle (BUCL-1). */
  abrirSesion(peticion: PeticionDominio): Resultado<AperturaSesion>;
  /**
   * Empieza un bucle si no hay uno en curso (aplica el paso 3 y guarda su semana) y, si lo hay, lo vuelve a
   * presentar sin repetir el ajuste. Cada vez recalcula los repasos con la configuración actual (BUCL-2.3).
   */
  ejecutarBucle(peticion: PeticionDominio): Resultado<ResultadoBucle>;
  /**
   * La persona acaba el paso en curso y pasa al siguiente, que queda guardado para retomarlo. Rechaza si no hay
   * bucle en curso o si va en el último paso, que se acaba con `terminarBucle`. Devuelve el paso nuevo.
   */
  avanzarPaso(peticion: PeticionDominio): Resultado<ClavePaso>;
  /** No se termina sin intención de implementación (BUCL-3.1). */
  terminarBucle(peticion: { readonly dominio: string; readonly intencion?: IntencionDelPlan }): Resultado<null>;
  /** Abre la tarjeta de un ítem de la última pantalla de calibración o del último resultado del experimento. */
  abrirTarjeta(peticion: { readonly dominio: string; readonly item: string }): Resultado<TarjetaAbierta>;
}
