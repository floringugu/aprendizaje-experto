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
  // Un Map conserva el orden de inserción aunque las claves parezcan números.
  const cuentas = new Map<string, { acertados: number; total: number }>();
  for (const intento of intentos) {
    const cuenta = cuentas.get(intento.objetivo) ?? { acertados: 0, total: 0 };
    cuenta.total += 1;
    if (intento.correcta) cuenta.acertados += 1;
    cuentas.set(intento.objetivo, cuenta);
  }
  const acierto: Record<string, number> = {};
  for (const [objetivo, { acertados, total }] of cuentas) acierto[objetivo] = acertados / total;
  return acierto;
}
