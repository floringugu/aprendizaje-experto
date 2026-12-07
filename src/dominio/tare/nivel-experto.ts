// El nivel experto según los exámenes finales (TARE-3): la definición operativa de la sección 4, con la
// aplicación como evaluadora. Sin el estado ni la configuración: quien llama le da los exámenes y las cifras.

/** Un examen final entregado: cuándo y si se aprobó (`aciertoDelExamen`). */
export interface ExamenParaElNivel {
  readonly entregadoEn: Date;
  readonly aprobado: boolean;
}

export interface CifrasDelNivel {
  /** `examenes_finales_requeridos`. */
  readonly requeridos: number;
  /** `separacion_minima_examenes_finales_meses`. */
  readonly separacionMeses: number;
}

export interface NivelSegunExamenes {
  readonly cumple: boolean;
  /**
   * Si no `cumple` y basta un aprobado más: desde qué instante ese aprobado da el nivel (TARE-3.7). Si cumple, o si
   * hacen falta dos o más aprobados, o si no hay ningún aprobado del que contar, `undefined`.
   */
  readonly otroAprobadoDesde: Date | undefined;
}

// --- Lo que necesita `nivelSegunExamenes` ---

/** `fecha` más `meses` meses de calendario en UTC, con la misma hora; si el mes de llegada no tiene ese día, su último día. */
function sumarMeses(fecha: Date, meses: number): Date {
  const llegada = new Date(fecha);
  // Primero el día 1: cambiar el mes estando en el 31 haría que JavaScript se pasara al mes siguiente.
  llegada.setUTCDate(1);
  llegada.setUTCMonth(llegada.getUTCMonth() + meses);
  // El día 0 del mes siguiente es el último de este mes.
  const ultimoDia = new Date(Date.UTC(llegada.getUTCFullYear(), llegada.getUTCMonth() + 1, 0)).getUTCDate();
  llegada.setUTCDate(Math.min(fecha.getUTCDate(), ultimoDia));
  return llegada;
}

/**
 * La cadena de `aprobados` (del más antiguo al más reciente): el primero y, tras cada eslabón, el primero que llega
 * a la separación. Tomar siempre el primero que llega deja la cadena más larga y que acaba lo antes posible.
 */
function encadenar(aprobados: readonly Date[], separacionMeses: number): readonly Date[] {
  const cadena: Date[] = [];
  for (const aprobado of aprobados) {
    const ultimo = cadena.at(-1);
    if (ultimo === undefined || aprobado.getTime() >= sumarMeses(ultimo, separacionMeses).getTime()) {
      cadena.push(aprobado);
    }
  }
  return cadena;
}

/**
 * Cumple si hay `requeridos` exámenes aprobados, cada uno al menos `separacionMeses` meses después del anterior
 * (TARE-3.1, TARE-3.2). Los suspendidos no cuentan, tampoco para la separación (TARE-3.6). Los aprobados se
 * encadenan del más antiguo al más reciente, tomando cada vez el primero que llega a la separación: así la cadena
 * es la más larga posible y acaba lo antes posible. Si le falta uno, `otroAprobadoDesde` es su último eslabón más
 * `separacionMeses` meses.
 *
 * Los meses son de calendario, en UTC: del 15 de enero, el 15 de abril (TARE-3.2, TARE-3.7). Si el mes de llegada
 * no tiene ese día, cuenta su último día (del 31 de agosto, 3 meses después es el 30 de noviembre).
 */
export function nivelSegunExamenes(examenes: readonly ExamenParaElNivel[], cifras: CifrasDelNivel): NivelSegunExamenes {
  // Sin orden de entrada: el encadenado lo necesita del más antiguo al más reciente. `toSorted` no toca `examenes`.
  const aprobados = examenes
    .filter(({ aprobado }) => aprobado)
    .map(({ entregadoEn }) => entregadoEn)
    .toSorted((uno, otro) => uno.getTime() - otro.getTime());
  const cadena = encadenar(aprobados, cifras.separacionMeses);
  if (cadena.length >= cifras.requeridos) {
    return { cumple: true, otroAprobadoDesde: undefined };
  }
  // Un aprobado más da el nivel solo si ya hay una cadena de la que contar y le falta exactamente un eslabón.
  const ultimoEslabon = cadena.at(-1);
  const faltaUno = cadena.length + 1 === cifras.requeridos;
  return {
    cumple: false,
    otroAprobadoDesde:
      ultimoEslabon !== undefined && faltaUno ? sumarMeses(ultimoEslabon, cifras.separacionMeses) : undefined,
  };
}
