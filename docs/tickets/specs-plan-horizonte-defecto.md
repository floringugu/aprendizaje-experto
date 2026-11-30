---
fase: specs
area: PLAN
depende: [plan]
toca: [features/planificador.feature, config/parametros/intervalo_repaso_por_horizonte.json, docs/cobertura-investigacion.md]
estado: abierto
---
# La especificación dice qué horizonte usa un problema sin horizonte elegido y qué parte de «bien establecido» vale para problemas

**Qué:** el horizonte por defecto de los problemas (el primero de `intervalo_repaso_por_horizonte`, decisión 2 de `docs/areas/PLAN.md`) solo lo decide el orden de la lista y no está en la nota del parámetro ni en ningún escenario. Añadir a la `nota` del parámetro que el primero es el horizonte por defecto y que es una extrapolación del autor, o cubrirlo con una regla `@extrapolacion` de `planificador.feature`. Ajustar también su `nivel_evidencia` («bien establecido» vale para el espaciado de hechos; para problemas es extrapolación) y, en la fila de «Bucle 4: reprogramar los repasos» de `docs/cobertura-investigacion.md`, decir que BUCL-2.3 solo recalcula con FSRS, no con SM-2 ni los problemas, o pedir un escenario que lo cubra.

**Hecho cuando:** la nota del parámetro, o una regla de `planificador.feature`, dice qué horizonte se usa sin elección; el nivel de evidencia no sobrestima lo que se aplica a problemas; la fila de cobertura dice qué cubre BUCL-2.3; y `make check-specs` está en verde.

**Leer primero:** `config/parametros/intervalo_repaso_por_horizonte.json` (líneas 3-22), `docs/areas/PLAN.md` («Decisiones», 2), `tests/aceptacion/pasos/borradores-en-sesiones.ts:117-122` (PLAN-4.1) y `docs/cobertura-investigacion.md:70`.

## Por qué

Lo encontró el revisor de evidencia al cerrar PLAN (30-11-2026): el horizonte por defecto es una decisión del autor sin evidencia del informe (que solo da fracción para 1 semana y 1 año, §2.2, línea 87) y no se ve en la especificación; el nivel «bien establecido» (`intervalo_repaso_por_horizonte.json:20`) viene de estudios con hechos triviales (§2.2, línea 88), y la fila 51 de la cobertura dice «cubierto» aunque BUCL-2.3 (`features/bucle.feature:69-73`) solo recalcula con FSRS.
