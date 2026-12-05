---
fase: impl
area: BUCL
depende: [PANT, bucl-pasos]
toca: [src/aplicacion/bucl/bucle.ts, src/dominio/bucl/bucle.ts, src/aplicacion/bucl/casos-de-bucle.ts, src/interfaz/pantallas/bucl-*.ts, tests/unidad/interfaz/pantallas/bucl-*.test.ts, tests/unidad/aplicacion/bucl/bucle*.test.ts, tests/unidad/dominio/bucl/bucle*.test.ts, config/cerradas/BUCL, config/en-rojo/BUCL-*, docs/areas/BUCL.md, docs/deuda-diseno.md]
estado: abierto
---
# BUCL: bucle semanal

**Qué:** grueso: la primera conversación lo divide en tickets (plan §6, «Tickets») y este se estrecha o pasa a `descartado`. Implementa `abrirSesion`, `ejecutarBucle` y `terminarBucle`, hoy `sinImplementar` (`src/aplicacion/bucl/casos-de-bucle.ts:7-9`), y sus pantallas sobre las de PANT. No depende de TARE (15-11-2026): la tabla de partida ponía TARE antes, pero `features/bucle.feature` no usa nada de las tareas (fila «Orden de la etapa 4», `docs/plan.md:49`). `bucl-pasos` aún no está escrito: si sus pasos usan algo de TARE, ese ticket lo vuelve a poner en `depende`. CALI depende de este ticket por `ejecutarBucle` (ver `docs/tickets/cali.md`). Antes va `bucl-pasos`, que deja con pasos los escenarios que specs añadió al área después de su etapa 3.

**Hecho cuando:** `make cerrar-area A=BUCL` da verde y el área está cerrada (plan §16), con `make check` en verde.

**Leer primero:** `features/bucle.feature`; las filas «Ayuda adaptativa» y «Reintroducir la ayuda» del plan §0 (`docs/plan.md:27` y `:38`); `tests/aceptacion/pasos/bucle.ts`; `tests/aceptacion/soporte/acciones.ts` (`ejecutarBucleSemanal` y `cerrarBucleSemanal`); `src/aplicacion/bucl/bucle.ts`; `docs/areas/PANT.md`.
