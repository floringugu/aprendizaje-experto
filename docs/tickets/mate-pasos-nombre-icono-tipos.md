---
fase: aceptacion
area: MATE
depende: []
toca: [tests/aceptacion/pasos/material-nombres-iconos-revision.ts, docs/tickets/mate-pasos-nombre-icono-tipos.md]
estado: abierto
---
# Los pasos de MATE-10 leen el nombre y el icono sin una aserción de tipo que el código vuelve innecesaria

**Qué:** cambia las dos aserciones `as ConNombreEIcono` de `tests/aceptacion/pasos/material-nombres-iconos-revision.ts` (líneas 56 y 154) por una lectura que valga antes y después de que el código añada `nombre` e `icono` a sus tipos: por ejemplo, una función que reciba la pieza o la fila como `object` y devuelva `ConNombreEIcono` leyendo los dos campos con `'nombre' in …`. Hoy esas aserciones hacen falta, porque `PiezaPendiente` y `ObjetivoDeProgreso` no llevan los campos o los llevan opcionales; en cuanto el código los añade, el lint (`no-unnecessary-type-assertion`) falla y un carril impl no puede tocar `tests/aceptacion/`. No cambia lo que comprueba ningún paso.

**Hecho cuando:** las dos aserciones ya no están; ningún escenario cambia de estado (los mismos pasan y los mismos siguen en `config/en-rojo/`); el lint pasa con los tipos de `main` y también con `nombre?` e `icono?` en `PiezaPendiente` (`src/aplicacion/mate/`) y con `nombre` e `icono` obligatorios en `ObjetivoDeProgreso` (`src/aplicacion/pant/pantallas.ts`), comprobado en local sin hacer commit de esos cambios; y `make check-aceptacion` da verde.

**Leer primero:** `tests/aceptacion/pasos/material-nombres-iconos-revision.ts:20-60` y `:145-156`; `docs/tickets/mate-iconos-revision.md`; la partida de `docs/deuda-diseno.md` sobre `nombre` e `icono` opcionales de `ObjetivoDeProgreso` (`git grep -n "ObjetivoDeProgreso" -- docs/deuda-diseno.md`).

## Por qué

`mate-iconos-revision` (08-12-2026) añadió `nombre?` e `icono?` a `PiezaPendiente`, y `make check-implementador` quedó en rojo por una sola cosa: el lint de `tests/aceptacion/pasos/material-nombres-iconos-revision.ts:56`, porque sobra el `as ConNombreEIcono`. Su push queda bloqueado. `pant-rangos` (#289) chocó con lo mismo en la línea 154 y por eso dejó opcionales `nombre` e `icono` de `ObjetivoDeProgreso`, con su deuda apuntada. El dueño eligió ese mismo día, para PANT-13.1, arreglar en un ticket de aceptación lo que el código no puede tocar.
