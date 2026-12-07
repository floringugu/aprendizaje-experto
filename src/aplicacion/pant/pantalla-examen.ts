import type {
  CodigoDeFalta,
  ExamenPresentado,
  ResultadoDelExamen,
} from '../tare/examen-final.ts';

// El modelo de las pantallas del examen final (TARE, ticket `tare-examen-pantallas`): lo que presentan los casos de
// `src/aplicacion/tare/examen-final.ts`, con las cuentas y los textos que no son HTML ya hechos. Datos, no HTML: el HTML
// lo arman `src/interfaz/pantallas/tare/`. Decisiones en «## Diseño» del ticket.

/** Una marca de color de la lista de preguntas: `hecho` (verde), `fallo` (rojo), `aviso` (amarillo) o `neutra`. */
export type ClaseDeMarca = 'hecho' | 'fallo' | 'aviso' | 'neutra';

/** El texto de una marca y su color. */
export interface MarcaDePregunta {
  readonly texto: string;
  readonly clase: ClaseDeMarca;
}

/** Una pregunta en la lista del resultado o de «corrigiendo». */
export interface FilaDePregunta {
  /** Su `id` en el examen. */
  readonly id: string;
  /** «P1», «P2»… (`etiquetaDePregunta` de su posición, de 1 a n). */
  readonly etiqueta: string;
  readonly objetivo: string;
  readonly tipo: 'cerrada' | 'abierta';
  readonly marca: MarcaDePregunta;
}

/** Un objetivo en el resultado de un examen suspendido. */
export interface FilaDeObjetivo {
  readonly objetivo: string;
  readonly acertadas: number;
  /** Las preguntas del objetivo que no son nota dudosa. */
  readonly cuentan: number;
  /** Las preguntas del objetivo con nota dudosa. */
  readonly dudosas: number;
  /** Entero de 0 a 100; 0 si no cuenta ninguna. */
  readonly porcentaje: number;
  /** `true` si el objetivo está en `objetivosFallados`: vuelve a la práctica. */
  readonly vuelveAPractica: boolean;
}

/** Las cuentas de la pantalla «Empezar el examen». */
export interface ResumenDelExamen {
  readonly preguntas: number;
  readonly cerradas: number;
  readonly abiertas: number;
  readonly minutos: number;
}

/** «P<posicion>»: `etiquetaDePregunta(3)` es «P3». La posición cuenta desde 1. */
export function etiquetaDePregunta(posicion: number): string {
  throw new Error(`sin implementar: ${String(posicion)}`);
}

/**
 * Los segundos que quedan de un examen: `minutos` por 60 menos lo transcurrido desde `empezadoEn` (ISO 8601) hasta
 * `ahora`, redondeado hacia arriba a segundos enteros y sin bajar de 0. Con un `empezadoEn` que no es una fecha, 0.
 */
export function segundosQueQuedan(empezadoEn: string, minutos: number, ahora: Date): number {
  throw new Error(`sin implementar: ${empezadoEn} ${String(minutos)} ${ahora.toISOString()}`);
}

/**
 * Los segundos como `H:MM:SS`, con las horas sin ceros a la izquierda: 4360 es «1:12:40»; 2885, «0:48:05»; 0, «0:00:00».
 * Un valor negativo o que no es finito se toma por 0.
 */
export function textoDelTiempo(segundos: number): string {
  throw new Error(`sin implementar: ${String(segundos)}`);
}

/** Cuántas preguntas hay, cuántas cerradas y abiertas, y los minutos (`duracion.minutos`). */
export function resumenDelExamen(examen: ExamenPresentado): ResumenDelExamen {
  throw new Error(`sin implementar: ${String(examen.preguntas.length)}`);
}

/**
 * La frase de la duración, sin el aviso del reloj:
 * - de un modelo con `documento`: «Dura 90 minutos porque es lo que dura parcial-2024.pdf.»;
 * - de un modelo sin `documento`: «Dura 90 minutos porque es lo que duran sus modelos.»;
 * - propuesta por la IA: «Dura 60 minutos: es la duración que propone la IA para 10 preguntas, porque sus modelos no
 *   dicen cuánto duran.» (con `preguntas`; sin él, «para este examen»).
 */
export function fraseDeLaDuracion(duracion: ExamenPresentado['duracion']): string {
  throw new Error(`sin implementar: ${String(duracion.minutos)}`);
}

/**
 * Una línea de «Lo que le falta» por cada falta de `empezarExamenFinal` (sin números ni fechas, que la falta no trae:
 * duda 4 del ticket). Con el `objetivo` o la `pregunta` de la falta si los tiene:
 * - `sin_pregunta_de_objetivo`: «No tiene ninguna pregunta de «<objetivo>».»;
 * - `abiertas_fuera_de_proporcion`: «Tiene un número de preguntas abiertas que no sigue la proporción de sus modelos.»;
 * - `sin_modelo_citado`: «No cita ningún examen de modelo.»;  `sin_duracion`: «No dice cuánto dura.»;
 * - `abierta_sin_respuesta_de_referencia`: «Tiene una pregunta abierta sin respuesta de referencia.»;
 * - `abierta_sin_ejemplo_de_nivel`: «Tiene una pregunta abierta sin el ejemplo de uno de sus niveles.»;
 * - `criterio_sin_nivel_que_basta`: «Tiene una pregunta abierta con un criterio que no dice qué nivel basta.»;
 * - `repite_enunciado_del_contenido`: «Una de sus preguntas tiene el mismo enunciado que una del contenido.»;
 * - `repite_enunciado_de_examen_anterior`: «Una de sus preguntas tiene el mismo enunciado que una pregunta de un examen
 *   anterior.»;
 * - `formato_no_valido`: «No tiene el formato que se espera.»;  `sin_modelos`: «No hay exámenes de modelo.».
 */
export function textoDeLaFalta(falta: {
  readonly codigo: CodigoDeFalta;
  readonly objetivo?: string;
  readonly pregunta?: string;
}): string {
  throw new Error(`sin implementar: ${falta.codigo}`);
}

/**
 * Una fila por pregunta del resultado, en su orden, con `etiquetaDePregunta` de su posición. La marca: `acertada` →
 * «Acertada» (`hecho`); `fallada` → «Fallada» (`fallo`); `dudosa` → «Nota dudosa: no cuenta para el aprobado» (`aviso`);
 * `corrigiendo` → «Corrigiendo…» (`aviso`).
 */
export function filasDeLasPreguntas(resultado: ResultadoDelExamen): readonly FilaDePregunta[] {
  throw new Error(`sin implementar: ${String(resultado.preguntas.length)}`);
}

/**
 * Una fila por objetivo, en el orden en que aparece por primera vez en `resultado.preguntas`, con sus preguntas
 * acertadas, las que cuentan (las que no son `dudosa` ni `corrigiendo`) y las dudosas.
 */
export function filasDeLosObjetivos(resultado: ResultadoDelExamen): readonly FilaDeObjetivo[] {
  throw new Error(`sin implementar: ${String(resultado.objetivosFallados.length)}`);
}

/** El número de la pregunta `id` (de 1 a n) en `resultado.preguntas`, o `undefined` si no es suya. */
export function posicionDeLaPregunta(resultado: ResultadoDelExamen, id: string): number | undefined {
  throw new Error(`sin implementar: ${id} ${String(resultado.preguntas.length)}`);
}
