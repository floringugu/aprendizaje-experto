---
fase: impl
area: INST
depende: [AYUD, INTE, CALI, TARE, BUCL, inst-pasos, inst-acept-exportacion-app]
toca: [src/aplicacion/inst/exportacion.ts, src/aplicacion/inst/csv.ts, src/aplicacion/inst/casos-de-exportacion.ts, src/interfaz/pantallas/inst-*.ts, tests/unidad/interfaz/pantallas/inst-*.test.ts, tests/unidad/aplicacion/inst/exportacion*.test.ts, tests/unidad/aplicacion/inst/csv*.test.ts, config/cerradas/INST, config/en-rojo/INST-*, docs/areas/INST.md, docs/deuda-diseno.md]
estado: abierto
---
# INST: instrumentación y exportación a CSV

**Qué:** grueso: la primera conversación lo divide en tickets (plan §6, «Tickets») y este se estrecha o pasa a `descartado`. Es el último: exporta los eventos de todas las áreas. Implementa `listarExportaciones`, hoy `sinImplementar` (`src/aplicacion/inst/casos-de-exportacion.ts:10`), y su pantalla sobre las de PANT. Depende también de INTE, que la tabla de partida no ponía: `features/instrumentacion.feature:51-54` exporta el contexto de los ítems de una sesión intercalada. Antes va `inst-pasos`, que deja con pasos los escenarios que specs añadió al área después de su etapa 3.

**Hecho cuando:** `make cerrar-area A=INST` da verde y el área está cerrada (plan §16), con `make check` en verde.

**Leer primero:** `features/instrumentacion.feature`; `tests/aceptacion/pasos/instrumentacion.ts`; `src/aplicacion/inst/exportacion.ts` y `csv.ts`; `docs/areas/PANT.md`; `docs/tickets/inst-acept-exportacion-app.md`, sección «Para el impl de INST».

## Decisiones del dueño (11-12-2026)

1. **Los CSV se exportan desde la app del móvil, no desde la web del PC.** La web del PC ya no deja practicar y el progreso vive en el móvil (`docs/tickets/specs-web-sin-practica.md`). La pantalla de exportación de este ticket es, por tanto, del móvil, y la división de INST en tickets debe tenerlo en cuenta: la regla de MOVI y la pantalla del móvil las añade el ticket `specs-racha-constancia`.
