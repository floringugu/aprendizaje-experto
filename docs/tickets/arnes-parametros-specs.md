---
fase: specs
area: PLAN
depende: [arnes-parametros-ficheros]
toca: [features/ayuda.feature, features/bucle.feature, features/calibracion.feature, features/dominio.feature, features/intercalado.feature, features/planificador.feature, features/recuperacion.feature, features/tareas.feature]
estado: abierto
---
# Las features cambian un parámetro por su nombre, sin nombrar `config/parametros.json`

**Qué:** segunda parte del paso 4g del rediseño del arnés (decisión Q32). Tras `arnes-parametros-ficheros`, `config/parametros.json` ya no existe, y 8 features lo nombran en 17 líneas. Los 15 pasos «Dado que se cambia en config/parametros.json «x» a y» pasan a «Dado que se cambia el parámetro «x» a y», que el paso ya acepta. Las otras dos líneas son el nombre del escenario de `features/dominio.feature:176` y la descripción de `features/recuperacion.feature:100`, que pasan a decir «el parámetro» o la carpeta `config/parametros/`. Solo cambia la redacción: ningún escenario cambia de significado ni de id.

**Hecho cuando:** `git grep config/parametros.json -- features/` no da nada; cucumber da el mismo resultado por escenario antes y después; `make check-specs` da verde.

**Leer primero:** `tests/aceptacion/pasos/configuracion.ts:30-45` (las dos redacciones del paso); `git grep -n "config/parametros.json" -- features/`.

## Por qué

- Recuento del 28-11-2026: ayuda 1, bucle 1, calibracion 3, dominio 6, intercalado 1, planificador 1, recuperacion 3 y tareas 1.
- Va aparte porque `features/` es de la fase specs (`scripts/arnes/rutas-fase.ts:25`). El orden arnés → specs → aceptación deja la CI en verde en cada PR.
