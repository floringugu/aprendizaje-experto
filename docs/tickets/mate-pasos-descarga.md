---
fase: aceptacion
area: MATE
depende: [specs-descarga]
toca: [tests/aceptacion/pasos/descarga.ts, tests/aceptacion/pasos/descarga-comprobaciones.ts, tests/aceptacion/pasos/instrumentacion.ts, tests/aceptacion/soporte/descarga.ts, tests/aceptacion/soporte/descarga-en-curso.ts, tests/aceptacion/soporte/tipos-de-descarga.ts, src/aplicacion/mate/descarga.ts, src/aplicacion/mate/casos-de-descarga.ts, tests/aceptacion/soporte/escenario-material.ts, tests/aceptacion/soporte/contenido.ts, tests/aceptacion/soporte/mundo.ts, src/aplicacion/comun/aplicacion.ts, config/en-rojo/MATE-*, docs/tickets/mate-pasos-descarga.md]
estado: hecho
---
# Los escenarios de la descarga de lo aprobado tienen pasos y fallan en rojo

**Qué:** escribe los pasos de la regla de la descarga que añade `specs-descarga` a `features/material.feature`: un dominio con contenido aprobado (con ítems reservados, tareas, diagramas y su fuente), con y sin el diagnóstico hecho, y lo que sale para leer y para Anki. Si los pasos necesitan un caso de uso nuevo, añade su firma a `Aplicacion` (`src/aplicacion/comun/aplicacion.ts`) con `sinImplementar` (`src/aplicacion/comun/sin-implementar.ts`) y adapta `mundo.ts`. Reutiliza el soporte de `escenario-material.ts` y `contenido.ts`.

**Hecho cuando:** los escenarios nuevos fallan por una comprobación y no por un paso sin definir; los demás escenarios de MATE siguen en verde; cada uno tiene su fichero en `config/en-rojo/`; y `make check-aceptacion` da verde.

**Leer primero:** la regla nueva de `features/material.feature` y las «Decisiones del dueño (05-12-2026)» de `docs/tickets/specs-descarga.md`; `tests/aceptacion/soporte/escenario-material.ts` y `contenido.ts`; el ticket `mate-pasos-num-borrador` como modelo; el plan §6, «Pendientes de un área cerrada».

## Por qué

Es el paso de aceptación de los pendientes de MATE que abre `specs-descarga` (plan §6, 02-11-2026).
