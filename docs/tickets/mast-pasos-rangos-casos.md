---
fase: aceptacion
area: MAST
depende: [specs-rangos-casos]
toca: [tests/aceptacion/pasos/rangos-mast.ts, tests/aceptacion/soporte/rangos.ts, config/en-rojo/MAST-*, docs/areas/MAST.md, docs/tickets/mast-pasos-rangos-casos.md]
estado: abierto
---
# MAST-9.11 tiene su paso: un intento de retención incompleto cuenta para el rango

**Qué:** escribe el paso que le falta a `MAST-9.11` de `features/dominio.feature` (`Y que la persona respondió solo un ítem de O1 en la prueba de retención del 2026-03-30 y O1 sigue dominado`): empieza la sesión de retención de O1 ese día, responde solo su primer ítem como lo había respondido en su último intento, con contexto `retencion`, y comprueba que O1 sigue dominado. Va en `tests/aceptacion/pasos/rangos-mast.ts`, junto a su gemelo `la persona ha hecho … de retención de O1 y O1 sigue dominado`, y reutiliza `irAlDia`, `itemsDe` y `responder`. Con el paso, el escenario pasa con el código de `main`: borra su fichero de `config/en-rojo/`.

**Hecho cuando:** `MAST-9.11` pasa y `config/en-rojo/MAST-9.11` ya no existe; el resto de MAST sigue como estaba; y `make check-aceptacion` da verde.

**Leer primero:** `features/dominio.feature:495-690` (MAST-9, de 9.8 a 9.12); `tests/aceptacion/pasos/rangos-mast.ts:92-103` y `tests/aceptacion/soporte/rangos.ts:31-45` (`hacerPruebaDeRetencion`); `src/aplicacion/mast/rangos.ts:57-59`, que cuenta cualquier intento de contexto `retencion`; `docs/tickets/specs-rangos-casos.md`.

## Por qué

`specs-rangos-casos` escribió cinco escenarios nuevos en MAST-9 (9.8 a 9.12) y uno en MAST-10 (10.4); cinco pasan con los pasos que ya hay. Solo 9.11 no tiene paso, porque ninguno responde una parte de la prueba de retención. Con un paso temporal, esa prueba pasó con el código de `main`, así que no hace falta cambiar `src/`.
