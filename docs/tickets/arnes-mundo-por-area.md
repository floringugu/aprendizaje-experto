---
fase: aceptacion
area: PLAN
depende: [arnes-estado-por-area]
toca: [tests/aceptacion/soporte/, tests/aceptacion/pasos/]
estado: abierto
---
# El mundo de cucumber se reparte en un escenario por área, y `Mundo` solo los reúne

**Qué:** paso 4e del rediseño del arnés. `Mundo` (`tests/aceptacion/soporte/mundo.ts:61-300`) guarda el estado de 8 áreas, y `tests/aceptacion/soporte/acciones.ts`, el de 5, así que cada área que escribe sus pasos edita los mismos ficheros. Ya hay dos piezas con la forma buscada: `EscenarioMaterial` (`mundo.ts:138`) y `EscenarioPantallas` (`:140`). Con este ticket, el estado y las acciones de cada área pasan a un `Escenario<Área>` en su fichero, y `Mundo` solo los reúne, uno por línea y en orden alfabético. Solo reorganiza: ningún escenario cambia. Va en la fase aceptacion porque impl no toca `tests/aceptacion/`, y en PLAN porque esa fase necesita un área con features para la rama.

**Hecho cuando:** cada área con pasos tiene su `Escenario<Área>`; `Mundo` no guarda estado de ningún área, solo reúne los escenarios, uno por línea; añadir un área es añadir un fichero y una línea en `mundo.ts`; cucumber da el mismo resultado por escenario antes y después, en los dos perfiles de `cucumber.js`; `make check-aceptacion` da verde.

**Leer primero:** `tests/aceptacion/soporte/mundo.ts` (imports en `:25-30`, campos en `:130-145`); `escenario-material.ts` y `escenario-pantallas.ts`, como modelo; `acciones.ts`; `cucumber.js`.

## Por qué

- Prueba del área de juguete (28-11-2026): un área nueva edita `mundo.ts` en los imports (`:25-30`) y en los campos (`:138-142`). Lo hicieron los PR #15 (PANT) y #49 (RECU-6) y el commit 495f471 (MATE). `acciones.ts` lo editó el #48.
