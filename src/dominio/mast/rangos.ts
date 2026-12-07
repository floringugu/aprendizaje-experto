// El rango de un objetivo y el de un dominio (MAST-9 a MAST-12). Funciones puras: sin estado, sin reloj y sin
// ficheros. El rango se calcula cada vez con lo que ya se registra y no se guarda (MAST-9.7); quien llama le da
// lo registrado y las cifras de la configuración.

import { fechasDeRetencion, pruebaDeRetencionEnCurso } from './criterio-dominio.ts';
import type { Fase } from './fases.ts';

/** Los cuatro rangos de un objetivo, de menor a mayor. Los nombres son genéricos (MAST-9). */
type NombreDeRango = 'Bronce' | 'Plata' | 'Oro' | 'Diamante';

/** Los tres niveles de Bronce, de menor a mayor acierto sin ayuda (MAST-10). */
type NivelDeBronce = 'I' | 'II' | 'III';

/** El rango de un objetivo; sin `rango`, el objetivo no tiene ninguno. */
export interface RangoCalculado {
  readonly rango?: NombreDeRango;
  /** Solo Bronce tiene niveles; Plata, Oro y Diamante no (MAST-10.3). */
  readonly nivel?: NivelDeBronce;
}

export interface EntradaDeRango {
  /** Desde cuándo está dominado el objetivo; `undefined` si ahora no lo está (`AvanceDelDominio.dominadoDesde`). */
  readonly dominadoDesde: Date | undefined;
  /** Algún ítem no reservado tiene un intento que cuenta como en MAST-1 (no la exploración, las prepreguntas ni los reintentos). */
  readonly hayIntentos: boolean;
  /** El acierto sin ayuda de MAST-1; `undefined` mientras falte algún ítem por responder. */
  readonly aciertoSinAyuda: number | undefined;
  /** Desde qué acierto, de 0 a 1, un objetivo no dominado es Bronce II y Bronce III (`corte_bronce_ii`, `corte_bronce_iii`). */
  readonly cortes: { readonly bronceII: number; readonly bronceIII: number };
  /** `retencion_diferida_semanas`. */
  readonly semanasDeRetencion: readonly number[];
  /** Fecha de cada intento de contexto `retencion` del objetivo; los de antes de `dominadoDesde` no cuentan (MAST-7.1, MAST-11.3). */
  readonly pruebasDeRetencion: readonly Date[];
}

/**
 * El rango del objetivo hoy:
 * - Dominado: Plata; Oro si hay alguna prueba de retención hecha tras dominarlo, y Diamante si la hay en la
 *   ventana de la semana mayor (MAST-9.4, 9.5, 9.6). Una prueba pertenece a la ventana que da
 *   `pruebaDeRetencionEnCurso` sobre `fechasDeRetencion(dominadoDesde, semanasDeRetencion)`; con una sola
 *   semana, su prueba ya da Diamante. Pasar las semanas sin hacer la prueba no sube nada.
 * - No dominado y con intentos: Bronce, con nivel I por debajo de `cortes.bronceII`, II desde él y III desde
 *   `cortes.bronceIII`; sin acierto medido, I (MAST-10, MAST-11).
 * - Sin intentos: sin rango (MAST-9.1, 9.2).
 */
export function rangoDeObjetivo(entrada: EntradaDeRango): RangoCalculado {
  if (entrada.dominadoDesde !== undefined) {
    return { rango: rangoDeUnDominado(entrada.dominadoDesde, entrada) };
  }
  if (entrada.hayIntentos) {
    return { rango: 'Bronce', nivel: nivelDeBronce(entrada.aciertoSinAyuda, entrada.cortes) };
  }
  return {};
}

/**
 * El nivel de Bronce por el acierto sin ayuda (MAST-10.1). El corte es de «desde»: un acierto igual al corte ya
 * sube de nivel. Sin acierto medido (faltan ítems por responder), el nivel más bajo.
 */
function nivelDeBronce(acierto: number | undefined, cortes: EntradaDeRango['cortes']): NivelDeBronce {
  if (acierto === undefined) {
    return 'I';
  }
  if (acierto >= cortes.bronceIII) {
    return 'III';
  }
  return acierto >= cortes.bronceII ? 'II' : 'I';
}

/**
 * Plata, Oro o Diamante de un objetivo dominado (MAST-9.4, 9.5, 9.6). Cada prueba se asigna a la ventana que
 * le toca con las mismas funciones que MAST-7 y MAST-8; una anterior a la primera fecha no tiene ventana, así
 * que no cuenta (MAST-7.1, MAST-11.3).
 */
function rangoDeUnDominado(dominadoDesde: Date, entrada: EntradaDeRango): NombreDeRango {
  const fechas = fechasDeRetencion(dominadoDesde, entrada.semanasDeRetencion);
  const ventanas = entrada.pruebasDeRetencion
    .map((prueba) => pruebaDeRetencionEnCurso(fechas, prueba))
    .filter((ventana): ventana is number => ventana !== undefined);
  if (ventanas.length === 0) {
    return 'Plata';
  }
  // La semana mayor, no la última de la lista: la configuración puede venir sin ordenar.
  const semanaMayor = Math.max(...entrada.semanasDeRetencion);
  return ventanas.some((ventana) => entrada.semanasDeRetencion[ventana] === semanaMayor) ? 'Diamante' : 'Oro';
}

/** Los cuatro rangos de un dominio, de menor a mayor: son sus fases (MAST-12). */
export type NombreDeRangoDeDominio = 'Novato' | 'Intermedio' | 'Avanzado' | 'Experto';

/**
 * El rango del dominio es su fase: Novato, Intermedio, Avanzado (`avanzado_experto` sin nivel experto) o Experto
 * (`avanzado_experto` con él, TARE-3). `undefined` en el diagnóstico (MAST-12.2). El nivel experto solo cuenta en
 * `avanzado_experto`.
 */
export function rangoDeDominio(fase: Fase, nivelExperto: boolean): NombreDeRangoDeDominio | undefined {
  switch (fase) {
    case 'diagnostico':
      return undefined;
    case 'novato':
      return 'Novato';
    case 'intermedio':
      return 'Intermedio';
    case 'avanzado_experto':
      return nivelExperto ? 'Experto' : 'Avanzado';
  }
}
