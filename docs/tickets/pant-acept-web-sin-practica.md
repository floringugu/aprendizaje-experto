---
fase: aceptacion
area: PANT
depende: [specs-web-sin-practica]
toca: [tests/aceptacion/pasos/pantallas.ts, tests/aceptacion/soporte/pantalla-abierta.ts, tests/aceptacion/soporte/escenario-pantallas.ts, tests/aceptacion/soporte/acciones-de-temas.ts, src/aplicacion/pant/casos-de-pantallas.ts, src/aplicacion/comun/aplicacion.ts, docs/tickets/pant-acept-web-sin-practica.md]
estado: abierto
---
# PANT: pasos de «la web del PC no deja practicar» (PANT-1.1 a 1.5 y PANT-2.1 a 2.3)

**Qué:** deja con pasos los escenarios que `specs-web-sin-practica` cambió en `features/pantallas.feature`: PANT-1.1 a 1.5 (la web solo se abre en el propio PC, un dispositivo que no es el PC no ve nada, la web no ofrece ninguna forma de practicar, abrir las pantallas no cambia el progreso y el servidor no guarda una respuesta que le llegue) y PANT-2.1 a 2.3 (la copia del progreso que sube el móvil). Quita o reescribe los pasos del emparejamiento por QR de `tests/aceptacion/pasos/pantallas.ts` y sus soportes, y añade las firmas que hagan falta en `Aplicacion`, con `sinImplementar`. Los escenarios fallan en rojo y siguen en `config/en-rojo/`.

**Hecho cuando:** PANT-1.1 a 1.5 y PANT-2.1 a 2.3 tienen todos sus pasos y fallan en rojo (`estado-aceptacion`), ninguna regresión de las áreas cerradas, y la comprobación de la fase aceptacion en verde.

**Leer primero:** `features/pantallas.feature`, PANT-1 y PANT-2; `tests/aceptacion/pasos/pantallas.ts` (los pasos del QR, `:44` y siguientes); `tests/aceptacion/soporte/pantalla-abierta.ts`; `docs/tickets/specs-web-sin-practica.md`.

## Por qué

`specs-web-sin-practica` reutiliza los IDs PANT-1.1 a 1.5 con contenido nuevo y los escenarios de PANT-1 y PANT-2 están en `config/en-rojo/`: sus pasos de hoy hablan del QR y de la clave de un solo uso, que ya no existen en la spec. El plan §6, «Pendientes de un área cerrada», pide un ticket de aceptación por cada área que cambia un ticket specs.
