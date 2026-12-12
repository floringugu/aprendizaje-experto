---
fase: aceptacion
area: INST
depende: [specs-web-sin-practica]
toca: [tests/aceptacion/pasos/instrumentacion.ts, tests/aceptacion/soporte/instrumentacion.ts, tests/aceptacion/soporte/escenario-instrumentacion.ts, src/aplicacion/inst/exportacion.ts, src/aplicacion/inst/casos-de-exportacion.ts, src/aplicacion/comun/aplicacion.ts, docs/tickets/inst-acept-exportacion-app.md]
estado: abierto
---
# INST: pasos de la exportación desde la app del móvil (INST-2.3 y INST-2.4)

**Qué:** deja con pasos los dos escenarios que `specs-web-sin-practica` cambió o añadió en `features/instrumentacion.feature`: INST-2.3, que ahora dice «la persona abre la exportación de la app del móvil» (el paso `la persona abre la exportación`, `tests/aceptacion/pasos/instrumentacion.ts:194`, tiene que casar con ese texto) e INST-2.4, nuevo: la web del PC, abierta en el propio PC, no ofrece ninguna exportación ni enlace para descargar un CSV. Añade a `Aplicacion` lo que haga falta para preguntar qué ofrece la web, con `sinImplementar`. Los dos escenarios fallan en rojo y siguen en `config/en-rojo/`.

**Hecho cuando:** INST-2.3 y INST-2.4 tienen todos sus pasos y fallan en rojo (`estado-aceptacion`), y la comprobación de la fase aceptacion en verde. Su impl lo cubre `docs/tickets/inst.md`, que lleva la decisión del dueño (la exportación es del móvil).

**Leer primero:** `features/instrumentacion.feature`, INST-2.3 y 2.4; `tests/aceptacion/pasos/instrumentacion.ts:194`; `docs/tickets/inst.md`, «Decisiones del dueño»; `docs/tickets/specs-web-sin-practica.md`.

## Por qué

INST está abierta y su aceptación (`inst-pasos`) está hecha, así que los escenarios cambiados y el nuevo de `specs-web-sin-practica` quedan sin pasos hasta que este ticket los escriba (plan §6, «Pendientes de un área cerrada»; el ticket specs crea uno de aceptación por área). No hace falta ticket impl aparte: `docs/tickets/inst.md` es el impl abierto de INST y ya implementa la exportación y su pantalla.
