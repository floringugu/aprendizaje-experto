---
fase: impl
area: ARNES
depende: []
toca: [docs/plan.md]
estado: abierto
---
# El plan dice qué versión de `ts-fsrs` eligió el dueño y por qué

**Qué:** pone al día la fila «ts-fsrs (etapa 2)» de las decisiones aprobadas del plan §0 (`docs/plan.md:40`). Hoy dice «la 6.0.x si lleva 2 semanas publicada y, si no, la 5.4.2», y el dueño eligió la 5.4.2, fijada exacta, el 29-11-2026 (ticket `plan`, duda 2), aunque la 6.0.0 ya llevaba más de 2 semanas publicada. La fila debe decir la versión elegida, la fecha y el motivo. Corrige también el tamaño: «unos 7,2 kB con gzip» sería con el código minificado, y la 5.4.2 sin minificar pesa 13,4 kB con gzip.

**Hecho cuando:** `docs/plan.md:40` dice que se instala la 5.4.2, fijada exacta, con la fecha de la decisión, el motivo y el tamaño medido; ninguna otra línea del plan pide la 6.0.x, y `make check` da verde. El PR espera el visto bueno del dueño, porque `docs/plan.md` tiene dueño.

**Leer primero:** `docs/plan.md:29` y `:40`; `docs/areas/PLAN.md`, «Decisiones», 1 (`git grep -n "Versión de" -- docs/areas/PLAN.md`); `docs/tickets/plan.md`, «## Dudas», la segunda.

## Por qué

- **El dato:** medido el 29-11-2026 en los paquetes de npm (`docs/areas/PLAN.md`, «Decisiones», 1). La 6.0.0 y la 6.0.1 traen `@open-spaced-repetition/srs-kit` (BSD-3-Clause), y lo que carga `import 'ts-fsrs'` son 21 ficheros: unos 37 kB con gzip. Rompen dos condiciones de la aprobación: «sin dependencias» y el tamaño. La 5.4.2 es MIT, no tiene dependencias y pesa 13,4 kB con gzip sin minificar.
- **La regla:** un carril de producto no escribe `docs/plan.md`. Si una línea del plan deja de ser cierta, la arregla un ticket nuevo `ARNES` (`CLAUDE.md`, «Tickets»). Esa línea dejó de ser cierta con la respuesta del dueño del 29-11-2026.
- **Qué no cambia:** la aprobación de la librería (MIT, un solo mantenedor activo) ni el lugar del adaptador, `src/infraestructura`. Lo instala el ticket `plan-adaptador`.
