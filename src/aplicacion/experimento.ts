import type { Resultado } from './resultado.ts';

// El experimento de releer frente a recuperar (CALI-7 a CALI-13): la persona estudia 20 ítems de un objetivo
// aún no dominado, la mitad releyendo y la otra mitad recuperando, y a los días configurados hace una prueba
// de los 20. Sus intentos llevan los contextos `experimento_estudio` y `experimento_prueba` (INST-1.3) y no
// cuentan para ninguna otra pantalla (CALI-12). La mitad recuperada se estudia y se responde con
// `presentarItem`, `responderItem` y `declararConfianza` de `CasosDeSesiones`; la releída, con `verItemReleido`.

export type Mitad = 'releida' | 'recuperada';

/** Lo que dice la tarjeta de un ítem del resultado (CALI-11.1): «acertada» o «fallada en la prueba». */
export type EstadoDeTarjetaDelResultado = 'acertada' | 'fallada_en_la_prueba';

export interface ItemDelExperimento {
  readonly item: string;
  readonly mitad: Mitad;
}

/** Lo único que la persona puede hacer con el experimento en curso: nunca elegir ni cambiar ítems (CALI-8.5). */
export type AccionDeExperimento = 'estudiar' | 'hacer_la_prueba' | 'cancelar';

/** La opción de «Ajustes» para empezar un experimento (CALI-7.2). */
export interface OpcionDeExperimento {
  /** «Experimento: releer frente a recuperar». */
  readonly titulo: string;
  /** «Se estudian 10 ítems releyendo y 10 recuperando, y a los 7 días se hace una prueba de los 20.» */
  readonly texto: string;
  /** Los objetivos entre los que puede elegir: los que aún no están dominados (CALI-8.1). */
  readonly objetivos: readonly string[];
}

export interface ExperimentoEnCurso {
  readonly objetivo: string;
  /** «Prueba disponible el 2026-03-09» antes de la fecha, «Prueba en curso: 19 de 20 ítems» con la prueba a medias. */
  readonly aviso?: string;
  readonly acciones: readonly AccionDeExperimento[];
  /** Los ítems que tendrá la prueba, para decir «de 20 ítems» (CALI-10.4). */
  readonly itemsDeLaPrueba: number;
}

/** Lo que «Hoy» y «Ajustes» enseñan del experimento; con nada que enseñar, no trae ninguna propiedad (CALI-7.1). */
export interface SeccionDeExperimento {
  /** Solo en «Ajustes» y sin un experimento en curso (CALI-7.3). */
  readonly opcion?: OpcionDeExperimento;
  readonly enCurso?: ExperimentoEnCurso;
  /** Solo en «Ajustes»: el de la última prueba terminada (CALI-11.8). */
  readonly resultado?: ResultadoDelExperimento;
}

/** Una de las dos pilas del resultado: una tarjeta por ítem y el recuento como frecuencia (CALI-11.1). */
export interface PilaDelResultado {
  readonly mitad: Mitad;
  /** «releídas» o «recuperadas» (CALI-11.6). */
  readonly titulo: string;
  readonly aciertos: number;
  readonly total: number;
  /** «4 de 10». */
  readonly recuento: string;
  /** Entera, de 0 a 100: la que declaró en esos ítems en la prueba (CALI-11.2). */
  readonly confianzaMedia: number;
  /** Con la misma frase que la silueta: «La confianza supera al acierto en 30 puntos». */
  readonly frase: string;
  readonly tarjetas: readonly { readonly item: string; readonly estado: EstadoDeTarjetaDelResultado }[];
}

/** El resultado: datos y plantillas rellenas, ningún texto sobre cómo estudiar (CALI-11). */
export interface ResultadoDelExperimento {
  readonly objetivo: string;
  readonly pilas: readonly PilaDelResultado[];
  /** «Tiempo de estudio: releídas, 7 min; recuperadas, 6 min». */
  readonly tiempoDeEstudio: string;
  /** «Prueba a los 7 días del estudio». */
  readonly plazo: string;
  /** «Con 10 ítems por mitad, un acierto más cambia el resultado 10 puntos». */
  readonly aviso: string;
  /** «Resultado de estos 20 ítems de O2, en una sola prueba». */
  readonly alcance: string;
  /** Todos los textos del resultado, en el orden en que salen. */
  readonly textos: readonly string[];
}

/** Una presentación del estudio: de la mitad releída se ve el ítem con su respuesta, de la recuperada se responde. */
export interface PresentacionDelEstudio extends ItemDelExperimento {
  /** Desde 1. */
  readonly pasada: number;
}

export interface EstudioDelExperimento {
  /** Todas las presentaciones, en el orden en que se hacen y de una sola sesión (CALI-9.1, CALI-9.2). */
  readonly presentaciones: readonly PresentacionDelEstudio[];
  readonly sesion: string;
}

/** Un ítem de la mitad releída, con su respuesta y sin pedir nada a la persona (CALI-13.1). */
export interface ItemReleido {
  readonly id: string;
  readonly enunciado: string;
  readonly opciones?: readonly string[];
  readonly respuestaCorrecta: string;
  readonly explicacion: string;
  /** Segundos que tienen que pasar antes de `pasarAlSiguiente`: lo que tardó el ítem recuperado anterior (CALI-9.5). */
  readonly esperaMinima: number;
}

export interface PruebaDelExperimento {
  /** Los ítems de las dos mitades, cada uno una vez y sin decir de qué mitad es (CALI-10.6). */
  readonly items: readonly string[];
}

export interface CasosDeExperimento {
  /** Lo que «Hoy» o «Ajustes» enseñan del experimento (CALI-7, CALI-10.3, CALI-10.4, CALI-11.7, CALI-11.8). */
  consultarExperimento(peticion: {
    readonly dominio: string;
    readonly pantalla: 'hoy' | 'ajustes';
  }): Resultado<SeccionDeExperimento>;
  /**
   * Reparte los ítems entre las dos mitades al azar, con `semilla`, y cada tipo a partes iguales, con
   * diferencia de uno como máximo (CALI-8.4, CALI-8.6).
   */
  repartirItems(peticion: {
    readonly items: readonly { readonly item: string; readonly tipo: string }[];
    readonly semilla: number;
  }): Resultado<readonly ItemDelExperimento[]>;
  /**
   * Empieza el experimento en un objetivo no dominado, con los ítems que elige la aplicación (CALI-8.1 a CALI-8.3,
   * CALI-8.7); sin ítems suficientes lo rechaza diciendo cuántos faltan. `semilla` fija el azar.
   */
  empezarExperimento(peticion: {
    readonly dominio: string;
    readonly objetivo: string;
    readonly semilla?: number;
  }): Resultado<readonly ItemDelExperimento[]>;
  /** Las presentaciones del estudio del experimento en curso (CALI-9.1, CALI-9.2). */
  consultarEstudio(peticion: { readonly dominio: string }): Resultado<EstudioDelExperimento>;
  /** La persona ve un ítem de la mitad releída: no es un intento y no se registra ninguna respuesta (CALI-9.4, CALI-13.1). */
  verItemReleido(peticion: { readonly dominio: string; readonly item: string }): Resultado<ItemReleido>;
  /** Pasa al siguiente ítem; se rechaza si no ha pasado la `esperaMinima` del ítem releído (CALI-9.5). */
  pasarAlSiguiente(peticion: { readonly dominio: string }): Resultado<null>;
  /** Cancela el experimento hasta terminar la prueba; conserva las filas de los CSV (CALI-7.4, CALI-13.5). */
  cancelarExperimento(peticion: { readonly dominio: string }): Resultado<null>;
  /** Empieza la prueba, desde la fecha en que está disponible (CALI-10.3, CALI-10.6). */
  iniciarPrueba(peticion: { readonly dominio: string }): Resultado<PruebaDelExperimento>;
}
