---
fase: impl
area: ARNES
depende: [specs-quitar-hora]
toca: [src/aplicacion/hora/, src/aplicacion/comun/aplicacion.ts, src/aplicacion/inst/, tests/aceptacion/pasos/horas.ts, tests/aceptacion/pasos/instrumentacion.ts, tests/aceptacion/pasos/nivel-experto.ts, tests/aceptacion/soporte/escenario-horas.ts, tests/aceptacion/soporte/mundo.ts, tests/unidad/aplicacion/inst/, tests/arnes/ediciones.test.ts, tests/arnes/informe-y-citas.test.ts, docs/plan.md, docs/areas/PANT.md, docs/tickets/arnes-quitar-hora.md]
estado: abierto
---
# Quitar el código, los pasos y las filas del plan de HORA

**Qué:** después de `specs-quitar-hora`, que quita HORA de `features/`, este ticket quita el resto. Borra `src/aplicacion/hora/` (`horas.ts` y `casos-de-horas.ts`) y su cableado en `src/aplicacion/comun/aplicacion.ts` (líneas 10, 26, 57 y 113). Si `src/aplicacion/inst/` exporta o declara `horas.csv`, lo quita también. En `tests/aceptacion/`, borra `pasos/horas.ts` y `soporte/escenario-horas.ts`, y el campo `horas` de `soporte/mundo.ts` (líneas 13 y 90). Quita `horas.csv` de la lista de `pasos/instrumentacion.ts:32` y escribe los pasos nuevos de INST-2.1 y TARE-3.4 tal como los deja `specs-quitar-hora`; el de TARE-3.4, en `pasos/nivel-experto.ts`, con su comentario de la línea 11 al día. En `docs/plan.md` quita HORA de los prefijos (línea 20 y la fila 6 de la tabla de la línea 908), la fila «Horas» de §0 (línea 46), `horas` de la fila «Instrumentación» (línea 47) y la línea de HORA de la 1009. Donde se quita la fila «Horas», deja una nota: «Quitada por decisión del dueño (06-12-2026, `docs/tickets/specs-quitar-hora.md`)». En `docs/areas/PANT.md:38` cambia el ejemplo `hora-horas.ts` por uno de un área que exista. Las líneas son las de `main` el 06-12-2026: búscalas de nuevo con `git grep -n -i hora`.

**Hecho cuando:** `git grep -n -i -E '\bHORA\b|horas\.csv|CasosDeHoras|escenario-horas|hora-horas' -- src/ tests/ docs/plan.md docs/areas/` no da nada; INST-2.1, INST-2.3 y TARE-3.4 tienen todos sus pasos, y pasan o fallan igual que antes, sin pasos pendientes ni indefinidos; `make check` da verde; y el dueño ha fusionado el PR, porque `docs/plan.md` tiene dueño.

**Leer primero:** `docs/tickets/specs-quitar-hora.md` (por qué se quita HORA); el PR fusionado de `specs-quitar-hora` (los escenarios nuevos de INST-2.1, INST-2.3 y TARE-3.4); `src/aplicacion/comun/aplicacion.ts:40-60` (la tupla de los grupos de casos); `tests/aceptacion/soporte/mundo.ts:1-30` y `:80-95`.

## Por qué

`specs-quitar-hora` deja fuera de la especificación el registro de horas (decisión del dueño, 06-12-2026), pero el código, los pasos y el plan siguen nombrándolo: `src/aplicacion/hora/`, `aplicacion.ts:10,26,57,113`, `tests/aceptacion/pasos/horas.ts`, `mundo.ts:90` y `docs/plan.md:20,46,47,908,1009`. Una fase specs no toca `src/` ni `tests/`, y solo un ticket ARNES lleva `docs/plan.md` (plan §6, «Tickets»).

## Decisiones del dueño (06-12-2026)

1. **Se quita HORA entera**, como dice `docs/tickets/specs-quitar-hora.md`. Aquí no queda nada por decidir: es limpieza.
