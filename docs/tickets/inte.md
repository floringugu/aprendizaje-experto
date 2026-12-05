---
fase: impl
area: INTE
depende: [PANT, mast-pasos-fase-avanzada, inte-pasos]
toca: [src/aplicacion/comun/sesiones.ts, src/aplicacion/recu/respuestas.ts, src/aplicacion/recu/practica.ts, src/aplicacion/inte/intercalado.ts, src/dominio/inte/intercalado.ts, src/interfaz/pantallas/inte-*.ts, tests/unidad/interfaz/pantallas/inte-*.test.ts, tests/unidad/aplicacion/inte/intercalado*.test.ts, tests/unidad/dominio/inte/intercalado*.test.ts, config/cerradas/INTE, config/en-rojo/INTE-*, docs/areas/INTE.md, docs/deuda-diseno.md]
estado: abierto
---
# INTE: intercalado

**Qué:** grueso: la primera conversación lo divide en tickets (plan §6, «Tickets») y este se estrecha o pasa a `descartado`. El intercalado de las sesiones, y sus pantallas sobre las de PANT. Sus pantallas van en sus propios ficheros de `src/interfaz/pantallas/` (PANT, «Una pantalla por fichero»), así que ya no comparte `src/interfaz/`; comparte `sesiones.ts` o `respuestas.ts` con algunas: el solape de `toca` pone esas áreas en serie. Antes va `inte-pasos`, que deja con pasos los escenarios que specs añadió al área después de su etapa 3.

**Hecho cuando:** `make cerrar-area A=INTE` da verde y el área está cerrada (plan §16), con `make check` en verde.

**Leer primero:** `features/intercalado.feature`; la fila «Lo que entra del informe» del plan §0 (`docs/plan.md:70`, «Intercalado de un objetivo nuevo»); `tests/aceptacion/pasos/intercalado.ts`; `src/dominio/comun/turnos.ts`; `docs/areas/PANT.md`.
