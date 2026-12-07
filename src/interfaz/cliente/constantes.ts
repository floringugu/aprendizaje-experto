// Las constantes del movimiento y la vibración del navegador (docs/plan.md §17.3 y §17.4). Salen del plan y
// no del informe, así que no van a config/parametros/, que además el navegador no puede leer. Junto con
// src/dominio/comun/unidades.ts, es el único fichero de src/ donde se permiten números sueltos.

/** El arrastre de una hoja empieza cuando el dedo se ha movido tanto (§17.3). */
export const UMBRAL_DE_ARRASTRE_PX = 10;

/** Hacia arriba la hoja resiste: se mueve este factor de lo que se mueve el dedo (§17.3). */
export const FACTOR_DE_RESISTENCIA_ELASTICA = 0.55;

/** Al soltar, la velocidad es la de los últimos milisegundos del arrastre (§17.3). */
export const VENTANA_DE_VELOCIDAD_MS = 100;

/** La deceleración con la que se proyecta dónde acabaría la hoja (§17.3). */
export const DECELERACION = 0.998;

/** Se cierra si lo proyectado pasa de esta fracción de la altura de la hoja: la mitad (§17.3). */
export const FRACCION_DE_CIERRE = 0.5;

/** El muelle de la hoja al soltarla, ya cierre o vuelva a su sitio (§17.3). */
export const AMORTIGUAMIENTO_AL_SOLTAR = 0.8;
export const RESPUESTA_AL_SOLTAR_S = 0.3;

/** El muelle al cerrar con el velo, «Cerrar» o Escape (§17.3). */
export const AMORTIGUAMIENTO_AL_CERRAR = 1;
export const RESPUESTA_AL_CERRAR_S = 0.35;

/** La duración del toque de `navigator.vibrate` (§17.4). */
export const DURACION_DE_VIBRACION_MS = 15;

/** El extremo alto de la escala de la confianza, en tanto por ciento (CALI-1.1, §17.7). El bajo es 0. */
export const CONFIANZA_MAXIMA = 100;

/** Cada cuánto se vuelve a pedir un aviso que cambia solo, como «Redactando el borrador…» (sondeo, decisión 6 de `pant-pantallas-material`). */
export const INTERVALO_DE_SONDEO_MS = 3000;

/** Tras tantas peticiones seguidas que fallan (el PC apagado, sin red), el sondeo se para hasta recargar la página. */
export const FALLOS_SEGUIDOS_QUE_PARAN_EL_SONDEO = 5;

/** Cuánto espera el editor de un tema, tras el último cambio de un color, para volver a pedir la vista previa y la comprobación (el selector de color manda un `input` por cada tono que cruza el dedo). */
export const PAUSA_DEL_EDITOR_MS = 300;

/** Lo que hay que desplazar el dedo en horizontal para pasar de ficha de estudio, como la maqueta de AYUD. Un desplazamiento menor no cuenta. */
export const UMBRAL_DEL_DESLIZAMIENTO_PX = 50;

/** Los milisegundos de un segundo: `Date.parse` y `Date.now` cuentan en milisegundos, el reloj del examen en segundos. */
export const MS_POR_SEGUNDO = 1000;

/** Los segundos de un minuto, para partir los segundos del contador del examen en horas, minutos y segundos. */
export const SEGUNDOS_POR_MINUTO = 60;

/** Cada cuánto se repinta el contador del examen en curso: un segundo, lo que cambia el reloj. */
export const INTERVALO_DEL_CONTADOR_MS = MS_POR_SEGUNDO;

/** Los minutos y los segundos del reloj del examen llevan siempre dos cifras («0:48:05»). */
export const CIFRAS_DEL_RELOJ = 2;
