import assert from 'node:assert/strict';
import type { ContextoRespuesta } from '../../../src/aplicacion/comun/sesiones.ts';
import { responder, responderItems } from './acciones.ts';
import { presente } from './comprobar.ts';
import type { Mundo } from './mundo.ts';

// Soporte de los pasos del paso 1 del bucle semanal con exploración y prepreguntas (BUCL-2.4, BUCL-2.7):
// la semana de la persona tiene intentos que el acierto sin ayuda no cuenta y otros que sí.

/**
 * Los contextos de la exploración y de la prepregunta. `ContextoRespuesta` aún no los tiene (los añade la
 * etapa 4): están en «Transferencia y exploración (etapa 3)» de docs/areas/MAST.md.
 */
const EXPLORACION = 'exploracion' as unknown as ContextoRespuesta;
const PREPREGUNTA = 'prepregunta' as unknown as ContextoRespuesta;

/** Problemas de un objetivo nuevo en BUCL-2.4: el de exploración y los 4 que se responden después. */
export const PROBLEMAS_CON_EXPLORACION = 5;

/** La persona falla el problema de exploración de un objetivo: el primer problema que tiene (AYUD-5). */
export function fallarExploracion(mundo: Mundo, objetivo: string): void {
  const problema = mundo
    .contenido()
    .itemsDe(objetivo)
    .find((item) => item.tipo === 'problema');
  responder(mundo, {
    item: presente(problema, `un problema de ${objetivo}`).id,
    correcta: false,
    contexto: EXPLORACION,
  });
}

/** La persona falla las prepreguntas indicadas de un objetivo (AYUD-8). */
export function fallarPrepreguntas(mundo: Mundo, objetivo: string, items: readonly string[]): void {
  for (const item of items) {
    assert.equal(mundo.contenido().item(item).objetivo, objetivo, `${item} no es de ${objetivo}`);
    responder(mundo, { item, correcta: false, contexto: PREPREGUNTA });
  }
}

/**
 * La persona responde en práctica, sin ayuda, `total` ítems del objetivo que todavía no ha respondido (no los
 * de la exploración ni las prepreguntas, que ya tienen un intento) y acierta `aciertos` de ellos.
 */
export function responderIntentosNuevos(
  mundo: Mundo,
  objetivo: string,
  intentos: { readonly aciertos: number; readonly total: number },
): void {
  const nuevos = mundo
    .contenido()
    .itemsDe(objetivo)
    .filter((item) => !mundo.intentos.has(item.id))
    .slice(0, intentos.total);
  assert.equal(
    nuevos.length,
    intentos.total,
    `A ${objetivo} le faltan ítems sin responder para ${String(intentos.total)} intentos`,
  );
  responderItems(mundo, { items: nuevos, aciertos: intentos.aciertos });
}
