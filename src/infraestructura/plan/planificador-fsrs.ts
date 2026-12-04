import { createEmptyCard, date_scheduler, fsrs, Rating, type Card, type CardInput, type FSRS } from 'ts-fsrs';
import type { EntradaFsrs, PlanificadorFsrs, RecalculoFsrs, SalidaFsrs } from '../../aplicacion/comun/puertos.ts';
import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';

// Adaptador de `ts-fsrs` 5.4.2 al puerto `PlanificadorFsrs` (PLAN, docs/areas/PLAN.md, «El adaptador de `ts-fsrs`»).
// Traducción fina a la librería: sin lógica de repasos propia.

/**
 * La tarjeta de FSRS lista para `JSON.stringify`: los campos de `Card` de `ts-fsrs`, con las fechas
 * (`due`, `last_review`) en texto ISO y `state` como número. El puerto la llama `unknown` porque la aplicación
 * la guarda sin interpretarla; solo este adaptador conoce su forma.
 */
export interface TarjetaFsrsJson {
  readonly due: string;
  readonly stability: number;
  readonly difficulty: number;
  readonly elapsed_days: number;
  readonly scheduled_days: number;
  readonly learning_steps: number;
  readonly reps: number;
  readonly lapses: number;
  readonly state: number;
  /** Ausente mientras la tarjeta no se ha repasado nunca. */
  readonly last_review?: string;
}

/**
 * El planificador de producción. Cada llamada crea su `fsrs({ request_retention, enable_short_term: false,
 * enable_fuzz: false })` con la retención que trae la entrada: sin pasos de aprendizaje de minutos (solo llega
 * el primer intento de cada sesión) y sin fuzz (la fecha es determinista).
 */
export function crearPlanificadorFsrs(): PlanificadorFsrs {
  return { programar: programarConFsrs, recalcular: recalcularConFsrs };
}

function crearFsrs(retencionObjetivo: number): FSRS {
  return fsrs({ request_retention: retencionObjetivo, enable_short_term: false, enable_fuzz: false });
}

// `last_review` solo se escribe si existe: una clave con `undefined` no sobrevive a JSON y distinguiría
// la tarjeta guardada de la recién calculada.
function aJson(tarjeta: Card): TarjetaFsrsJson {
  const { due, last_review: ultimoRepaso, ...resto } = tarjeta;
  const base = { ...resto, due: due.toISOString() };
  return { ...base, ...sinIndefinidos({ last_review: ultimoRepaso?.toISOString() }) };
}

/**
 * `programar`: parte de `createEmptyCard(ahora)` si `entrada.tarjeta` es `undefined` y, si no, de la tarjeta
 * guardada (`TarjetaFsrsJson`, con las fechas en texto). Llama a `next` con el `Rating` de la calificación
 * (`Again`, `Hard`, `Good` o `Easy`) y devuelve la tarjeta nueva como `TarjetaFsrsJson` y su `due` como fecha.
 * Lanza el error de la librería si la tarjeta guardada no es válida.
 */
export function programarConFsrs(entrada: EntradaFsrs): SalidaFsrs {
  const planificador = crearFsrs(entrada.retencionObjetivo);
  // La tarjeta guardada llega como `unknown`; la librería acepta fechas en texto y `state` numérico y,
  // si la tarjeta no es válida, lanza ella misma.
  const partida = entrada.tarjeta === undefined ? createEmptyCard(entrada.ahora) : (entrada.tarjeta as CardInput);
  const { card } = planificador.next(partida, entrada.ahora, Rating[entrada.calificacion]);
  return { tarjeta: aJson(card), proximoRepaso: card.due };
}

/**
 * `recalcular`: la fecha de un repaso ya programado con la retención nueva. `due` es `last_review` más
 * `next_interval(stability)` días; si la tarjeta no tiene `last_review`, cuenta desde `entrada.ahora`. La
 * tarjeta que devuelve es la misma con `due` y `scheduled_days` al día, y las demás cifras intactas.
 */
export function recalcularConFsrs(entrada: RecalculoFsrs): SalidaFsrs {
  const planificador = crearFsrs(entrada.retencionObjetivo);
  const tarjeta = entrada.tarjeta as TarjetaFsrsJson;
  const base = new Date(tarjeta.last_review ?? entrada.ahora);
  // Intervalo recién calculado desde el momento del repaso (0 días transcurridos): la librería lo redondea a días.
  const dias = planificador.next_interval(tarjeta.stability, 0);
  const due = date_scheduler(base, dias, true);
  return { tarjeta: { ...tarjeta, due: due.toISOString(), scheduled_days: dias }, proximoRepaso: due };
}
