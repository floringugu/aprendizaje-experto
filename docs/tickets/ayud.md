---
fase: impl
area: AYUD
depende: [PANT, mast-pasos-fase-avanzada, ayud-pasos]
toca: [src/aplicacion/comun/sesiones.ts, src/aplicacion/recu/respuestas.ts, src/aplicacion/recu/practica.ts, src/aplicacion/recu/casos-de-sesiones.ts, src/aplicacion/ayud/ayuda.ts, src/dominio/ayud/ayuda.ts, src/interfaz/pantallas/ayud-*.ts, src/interfaz/pantallas/practica/, tests/unidad/interfaz/pantallas/ayud-*.test.ts, tests/unidad/interfaz/pantallas/practica/, tests/unidad/aplicacion/ayud/ayuda*.test.ts, tests/unidad/dominio/ayud/ayuda*.test.ts, config/cerradas/AYUD, config/en-rojo/AYUD-*, docs/areas/AYUD.md, docs/deuda-diseno.md]
estado: abierto
---
# AYUD: ayuda adaptativa y su retirada

**Qué:** grueso: la primera conversación lo divide en tickets (plan §6, «Tickets») y este se estrecha o pasa a `descartado`. Implementa `estudiarEjemplo`, hoy `sinImplementar` (`src/aplicacion/recu/casos-de-sesiones.ts:17`), y añade sus pantallas a las de PANT. Sus pantallas van en sus propios ficheros de `src/interfaz/pantallas/` y lo que añade a la Sesión de práctica, en `src/interfaz/pantallas/practica/` (PANT, «Una pantalla por fichero»), así que ya no comparte `src/interfaz/`; comparte `sesiones.ts` o `respuestas.ts` con algunas: el solape de `toca` pone esas áreas en serie. Antes va `ayud-pasos`, que deja con pasos los escenarios que specs añadió al área después de su etapa 3.

**Hecho cuando:** `make cerrar-area A=AYUD` da verde y el área está cerrada (plan §16), con `make check` en verde.

**Leer primero:** `features/ayuda.feature`; las filas «Ayuda adaptativa» y «Reintroducir la ayuda» del plan §0 (`docs/plan.md:27` y `:38`); `tests/aceptacion/pasos/ayuda.ts`; `docs/areas/PANT.md`.
