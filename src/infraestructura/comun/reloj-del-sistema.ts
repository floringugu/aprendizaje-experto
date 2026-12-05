import type { Reloj } from '../../aplicacion/comun/puertos.ts';

/** El reloj de producción: `ahora()` es `new Date()`, la única llamada que hay en `src/` (plan §0). */
export function crearRelojDelSistema(): Reloj {
  return { ahora: () => new Date() };
}
