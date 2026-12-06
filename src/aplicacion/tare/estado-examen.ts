import type { ExamenComprobado, PreguntaCorregida } from '../../dominio/tare/examen-final.ts';

/** El examen que la persona está haciendo: lo que escribió la IA, cuándo empezó y lo que lleva respondido. */
export interface ExamenEnCurso {
  readonly examen: ExamenComprobado;
  /** Desde aquí cuenta el tiempo (TARE-2.10). */
  readonly empezadoEn: Date;
  /** Pregunta → respuesta; la última respuesta a una pregunta sustituye a la anterior. */
  readonly respuestas: ReadonlyMap<string, string>;
}

/** Un examen entregado: el que terminó la persona, el que se entregó solo al acabarse el tiempo o uno sembrado. */
export interface ExamenEntregado {
  readonly entregadoEn: Date;
  readonly preguntas: readonly PreguntaCorregida[];
}

/**
 * El «Examen final» del dominio (TARE-2): el examen en curso, si lo hay, y los entregados, en el orden en que se
 * entregaron. Solo guarda: cuándo se acaba el tiempo y cómo se corrige lo deciden los casos de `examen-final.ts`.
 */
export class ExamenDelDominio {
  /**
   * Los cambios que se guardan en `progreso.json` (PANT-2): uno por `empezar`, `responder`, `entregar` y
   * `registrar`. `restaurar` no cuenta.
   */
  get cambios(): number {
    throw new Error('sin cuerpo');
  }

  /** El examen en curso; `undefined` si no hay ninguno. */
  get enCurso(): ExamenEnCurso | undefined {
    throw new Error('sin cuerpo');
  }

  /** Los exámenes entregados, del más antiguo al más reciente. */
  get entregados(): readonly ExamenEntregado[] {
    throw new Error('sin cuerpo');
  }

  /** Empieza un examen sin respuestas, que sustituye al que hubiera en curso. */
  empezar(examen: ExamenComprobado, empezadoEn: Date): void {
    throw new Error('sin cuerpo');
  }

  /** Guarda la respuesta a la pregunta del examen en curso. Quien llama ya ha comprobado que hay uno y que la pregunta es suya. */
  responder(pregunta: string, respuesta: string): void {
    throw new Error('sin cuerpo');
  }

  /** El examen en curso deja de estarlo y `entregado` pasa al final de los entregados. Quien llama ya ha comprobado que hay uno en curso. */
  entregar(entregado: ExamenEntregado): void {
    throw new Error('sin cuerpo');
  }

  /** Añade un examen ya entregado al final, sin tocar el que esté en curso (lo siembran las pruebas). */
  registrar(entregado: ExamenEntregado): void {
    throw new Error('sin cuerpo');
  }

  /** Vuelve a poner lo que `progreso.json` tenía guardado, sin contar un cambio. */
  restaurar(enCurso: ExamenEnCurso | undefined, entregados: readonly ExamenEntregado[]): void {
    throw new Error('sin cuerpo');
  }
}
