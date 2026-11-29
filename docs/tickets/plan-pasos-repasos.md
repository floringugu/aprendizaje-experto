---
fase: aceptacion
area: PLAN
depende: []
toca: [tests/aceptacion/pasos/planificador.ts, tests/aceptacion/pasos/reintentos.ts]
estado: abierto
---
# Dos pasos de aceptación que fallan en cuanto el planificador programa repasos (PLAN-1.4 y RECU-6.7)

**Qué:** corregir dos pasos que dependían de que ningún ítem tuviera repaso. (1) El «Entonces» de PLAN-1.4 (`tests/aceptacion/pasos/planificador.ts:377-381`) llama a `siguienteRepaso` sin `mundo().listo()`, así que la preparación del escenario (las dos respuestas) nunca se ejecuta: se arregla poniendo `mundo().listo();` al principio del paso. (2) El último paso de RECU-6.7 (`tests/aceptacion/pasos/reintentos.ts:234-238`) compara toda la lista de `consultarRepasos` con la guardada tras el fallo (`:51`): en cuanto PLAN-1 da repaso a I2, I3 e I4, sobran en la lista. Se arregla comparando solo los repasos de `actual.recuperacion.itemFallado`. Es un solo carril porque toca un paso de PLAN y uno de RECU, un área cerrada.

**Hecho cuando:** con el código de `plan-dominio` aplicado, los dos escenarios pasan (los 250 de `make check-aceptacion` y los 82 de `@PLAN or @RECU`); el paso de RECU-6.7 sigue en verde en `main`, sin el planificador; y `make check` da verde.

**Leer primero:** `features/planificador.feature:50` y `features/recuperacion.feature:330`; `tests/aceptacion/pasos/planificador.ts:377-381`; `tests/aceptacion/pasos/reintentos.ts:44-52,234-238`.

## Por qué

`make cerrar-area A=PLAN` en el carril `plan-dominio` da 263 de 265 escenarios, y `make check` falla con RECU-6.7. Los dos fallos son de los pasos, no del código: probados en una copia desechable de `plan-dominio` con los dos arreglos, pasan los 250 escenarios y los 82 de `@PLAN or @RECU`. Un carril impl no puede tocar `tests/aceptacion/` (job `rutas` de la CI), así que `plan-dominio` espera a este ticket para su rebase y su PR.
