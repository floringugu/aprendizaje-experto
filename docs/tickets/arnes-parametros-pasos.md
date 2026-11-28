---
fase: aceptacion
area: PLAN
depende: [arnes-parametros-specs]
toca: [tests/aceptacion/pasos/configuracion.ts]
estado: abierto
---
# El paso de configuración deja de aceptar la redacción que nombra `config/parametros.json`

**Qué:** última parte del paso 4g del rediseño del arnés. Quita de `tests/aceptacion/pasos/configuracion.ts` las dos expresiones con la redacción vieja («que se cambia en config/parametros.json …»), que desde `arnes-parametros-specs` ya no usa ninguna feature.

**Hecho cuando:** `git grep -n "parametros\.json" -- tests/ features/` no da nada; cucumber no tiene pasos sin definir; `make check-aceptacion` da verde.

**Leer primero:** `tests/aceptacion/pasos/configuracion.ts:30-45`.

## Por qué

- Es la limpieza de `arnes-parametros-ficheros`, sin medida propia. El orden arnés → specs → aceptación deja la CI en verde en cada PR: la redacción vieja no se puede quitar antes de que las features dejen de usarla.
