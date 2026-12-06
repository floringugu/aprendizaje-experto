/** Un intento de la semana: de qué objetivo es y si lo acertó. */
export interface IntentoDeLaSemana {
  readonly objetivo: string;
  readonly correcta: boolean;
}

/**
 * Acierto sin ayuda de cada objetivo con intentos esta semana: la fracción de intentos acertados, de 0 a 1
 * (18 de 20 es 0,9, BUCL-2.2). Cuenta todos los intentos, no solo el último de cada ítem. Un objetivo sin
 * intentos no sale. Las claves van en el orden en que aparece cada objetivo por primera vez.
 */
export function aciertoPorObjetivo(intentos: readonly IntentoDeLaSemana[]): Record<string, number> {
  throw new Error('sin implementar');
}
