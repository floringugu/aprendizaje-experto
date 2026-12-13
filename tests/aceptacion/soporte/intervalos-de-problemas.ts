import assert from 'node:assert/strict';
import { siguienteRepaso } from './acciones.ts';
import type { Mundo } from './mundo.ts';
import { MS_POR_DIA } from './reloj.ts';

// El intervalo de repaso de un problema es una fracción del horizonte de la persona (PLAN-3): los pasos de PLAN-5 y PLAN-6
// comprueban cuánto tarda en volver a tocar el problema, en un dominio o en otro.

/** Un milisegundo de diferencia es el redondeo de una fracción de día; un segundo ya es otro intervalo. */
const TOLERANCIA_EN_MS = 1000;

/** El intervalo que da esa fracción de ese horizonte, en milisegundos. */
function intervaloDe(peticion: { fraccion: number; dias: number }): number {
  return peticion.fraccion * peticion.dias * MS_POR_DIA;
}

/** Falla el paso si el siguiente repaso del ítem no cae a esa fracción de esos días de `desde`. */
export function esperarIntervalo(
  mundo: Mundo,
  peticion: { dominio: string; item: string; desde: Date; fraccion: number; dias: number },
): void {
  const { dominio, item, desde, fraccion, dias } = peticion;
  mundo.listo();
  const real = siguienteRepaso(mundo, item, { dominio }).getTime() - desde.getTime();
  const esperado = intervaloDe({ fraccion, dias });
  assert.ok(
    Math.abs(real - esperado) <= TOLERANCIA_EN_MS,
    `El repaso de ${item} en ${dominio} cae a los ${String(real / MS_POR_DIA)} días y tendría que caer a los ${String(esperado / MS_POR_DIA)}`,
  );
}
