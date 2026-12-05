---
fase: impl
area: TARE
depende: [PANT, HORA, mast-pasos-fase-avanzada, tare-pasos]
toca: [src/aplicacion/tare/tareas.ts, src/aplicacion/mate/orden-de-las-tareas.ts, src/aplicacion/tare/nivel-experto.ts, src/aplicacion/comun/sesiones.ts, src/aplicacion/tare/casos-de-tareas.ts, src/dominio/tare/tareas.ts, src/interfaz/pantallas/tare-*.ts, tests/unidad/interfaz/pantallas/tare-*.test.ts, tests/unidad/aplicacion/tare/tareas*.test.ts, tests/unidad/dominio/tare/tareas*.test.ts, tests/unidad/aplicacion/mate/orden-de-las-tareas.test.ts, config/cerradas/TARE, config/en-rojo/TARE-*, docs/areas/TARE.md, docs/deuda-diseno.md]
estado: abierto
---
# TARE: tareas representativas

**Qué:** grueso: la primera conversación lo divide en tickets (plan §6, «Tickets») y este se estrecha o pasa a `descartado`. Implementa `pedirTarea`, `consultarTareas`, `registrarEvaluacionExterna` y `consultarEvaluacionTarea`, hoy `sinImplementar` (`src/aplicacion/tare/casos-de-tareas.ts:9-12`), y sus pantallas sobre las de PANT. Incluye el escenario que era MATE-6.3 (ticket `mate-tarea-a-tare`). Depende también de HORA, que la tabla de partida no ponía: TARE-3.4 (`features/tareas.feature:130`) usa «que la persona ha registrado 20000 horas de práctica focalizada», de `tests/aceptacion/pasos/horas.ts:130`, que llama a `registrarHoras`, de HORA. Al dividir el ticket, TARE-3.4 va en un ticket aparte, que es el único que depende de HORA: el resto de TARE no espera a HORA. Antes va `tare-pasos`, que deja con pasos los escenarios que specs añadió al área después de su etapa 3.

**Hecho cuando:** `make cerrar-area A=TARE` da verde y el área está cerrada (plan §16), con `make check` en verde.

**Leer primero:** `features/tareas.feature`; la fila «Evaluación externa» del plan §0 (`docs/plan.md:43`); `tests/aceptacion/pasos/tareas.ts`, `nivel-experto.ts` y `borradores-en-sesiones.ts`; `tests/aceptacion/soporte/evaluaciones.ts`; `src/aplicacion/tare/tareas.ts`; `docs/areas/PANT.md`.
