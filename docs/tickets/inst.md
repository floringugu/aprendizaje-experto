---
fase: impl
area: INST
depende: [AYUD, INTE, CALI, HORA, TARE, BUCL, inst-pasos]
toca: [src/aplicacion/inst/exportacion.ts, src/aplicacion/inst/csv.ts, src/aplicacion/inst/casos-de-exportacion.ts, src/interfaz/pantallas/inst-*.ts, tests/unidad/interfaz/pantallas/inst-*.test.ts, tests/unidad/aplicacion/inst/exportacion*.test.ts, tests/unidad/aplicacion/inst/csv*.test.ts, config/cerradas/INST, config/en-rojo/INST-*, docs/areas/INST.md, docs/deuda-diseno.md]
estado: abierto
---
# INST: instrumentación y exportación a CSV

**Qué:** grueso: la primera conversación lo divide en tickets (plan §6, «Tickets») y este se estrecha o pasa a `descartado`. Es el último: exporta los eventos de todas las áreas. Implementa `listarExportaciones`, hoy `sinImplementar` (`src/aplicacion/inst/casos-de-exportacion.ts:10`), y su pantalla sobre las de PANT. Depende también de INTE, que la tabla de partida no ponía: `features/instrumentacion.feature:51-54` exporta el contexto de los ítems de una sesión intercalada. Antes va `inst-pasos`, que deja con pasos los escenarios que specs añadió al área después de su etapa 3.

**Hecho cuando:** `make cerrar-area A=INST` da verde y el área está cerrada (plan §16), con `make check` en verde.

**Leer primero:** `features/instrumentacion.feature`; `tests/aceptacion/pasos/instrumentacion.ts`; `src/aplicacion/inst/exportacion.ts` y `csv.ts`; `docs/areas/PANT.md`.
