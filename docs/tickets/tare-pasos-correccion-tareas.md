---
fase: aceptacion
area: TARE
depende: [specs-preguntas-abiertas, tare-pasos-examen]
toca: [tests/aceptacion/pasos/tareas.ts, tests/aceptacion/pasos/correccion-tareas.ts, tests/aceptacion/soporte/tareas.ts, tests/aceptacion/soporte/escenario-tareas.ts, src/aplicacion/tare/tareas.ts, src/aplicacion/tare/casos-de-tareas.ts, tests/aceptacion/pasos/examen-correccion.ts, tests/aceptacion/pasos/preguntas-abiertas.ts, docs/tickets/tare-pasos-correccion-tareas.md]
estado: abierto
---
# Pasos de la corrección de las tareas en TARE (TARE-1.2 y 1.7 a 1.10)

**Qué:** los pasos de TARE-1.2 (cambiado: la persona no puntúa su tarea y la corrige la IA) y de TARE-1.7 a 1.10 (la IA corrige el trabajo de la tarea tres veces, la mediana por criterio, el criterio «nota dudosa», lo que enseña la corrección y que no cuenta para el dominio, la ayuda ni la fase), de modo que fallen de verdad. Los pasos nuevos van en `pasos/correccion-tareas.ts`, y el viejo de TARE-1.2 («la aplicación no le asigna ninguna puntuación», `pasos/tareas.ts`) se cambia por los del escenario nuevo. Escribe las firmas que llaman los pasos, con `sinImplementar`, en `src/aplicacion/tare/tareas.ts` (entregar el trabajo de una tarea y consultar su corrección) y su cableado en `casos-de-tareas.ts`. El corrector de la IA es el puerto de `tare-pasos-examen`: reutilízalo.

**Hecho cuando:** TARE-1.2 y 1.7 a 1.10 fallan de verdad (ni pendientes, ni saltados, ni en verde), el resto de TARE-1 sigue como lo dejó `tare-pasos` y `make check-aceptacion` da verde.

**Leer primero:** `features/tareas.feature:1-130` (antecedentes y regla TARE-1) y la regla TARE-4; `tests/aceptacion/pasos/tareas.ts` y `tests/aceptacion/soporte/tareas.ts`; los pasos de `tare-pasos-examen` (la corrección tres veces y la mediana); `src/aplicacion/tare/tareas.ts`.

## Por qué

`specs-preguntas-abiertas` cambió TARE-1.2 y añadió TARE-1.7 a 1.10 (decisión 2 del ticket): la tarea la corrige la IA como una pregunta abierta. El paso viejo de TARE-1.2 afirma lo contrario.
