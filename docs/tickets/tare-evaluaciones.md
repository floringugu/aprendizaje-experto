---
fase: impl
area: TARE
depende: [tare-practica]
toca: [src/aplicacion/tare/casos-de-tareas.ts, src/aplicacion/tare/tareas.ts, src/aplicacion/tare/evaluaciones.ts, src/aplicacion/tare/nivel-experto.ts, src/aplicacion/tare/estado-tareas.ts, src/aplicacion/comun/persistencia.ts, src/aplicacion/inst/csv.ts, src/dominio/tare/, tests/unidad/aplicacion/tare/, tests/unidad/dominio/tare/, tests/unidad/aplicacion/inst/, tests/unidad/aplicacion/comun/persistencia-tareas.test.ts, config/en-rojo/TARE-1.3, config/en-rojo/TARE-2.1, config/en-rojo/TARE-2.2, config/en-rojo/TARE-3.1, config/en-rojo/TARE-3.2, config/en-rojo/TARE-3.3, config/en-rojo/TARE-3.5, docs/tickets/tare-evaluaciones.md, docs/deuda-diseno.md]
estado: descartado
---
# TARE: las evaluaciones externas y el nivel experto

**Qué:** la segunda parte de TARE (tabla «Cómo se dividió» de `docs/tickets/tare.md`). Implementa `registrarEvaluacionExterna` y `consultarEvaluacionTarea`, hoy `sinImplementar` (`src/aplicacion/tare/casos-de-tareas.ts:11-12`). Una evaluación guarda la fecha, la tarea, el nivel por criterio de la rúbrica, el percentil que da el evaluador, si fue a ciegas y si la tarea se practicó en la aplicación (la parte de estado de `tare-practica`). Se rechaza si falta un dato o no es válido, diciendo cuál (TARE-2.2). Se exporta en `evaluaciones_externas.csv` con las columnas de `features/instrumentacion.feature:37`: añade ese fichero a `src/aplicacion/inst/csv.ts`, como los tres que ya hay. Al consultar una evaluación se ve, por criterio, el nivel con su descriptor y el descriptor del nivel más alto (TARE-1.3). Después cambia `evaluarNivelExperto` (`src/aplicacion/tare/nivel-experto.ts`), que hoy dice siempre que no, por la regla de TARE-3 como función pura en `src/dominio/tare/`: hacen falta `evaluaciones_experto_requeridas` evaluaciones a ciegas, de tareas no practicadas, con al menos `percentil_experto`, separadas al menos `separacion_minima_evaluaciones_experto_meses` (los tres en `config/parametros/`). Dice cuáles se descartan y por qué (`MotivoDescarte`), y avisa de que la definición es una convención propuesta. Salen del rojo TARE-1.3, 2.1, 2.2, 3.1, 3.2, 3.3 y 3.5. TARE-3.4 se queda en rojo para `tare-cierre`: la reescribe `specs-quitar-hora` (PR #185) y sus pasos los pone `arnes-quitar-hora`. Antes de escribir el código, escribe en este ticket una sección «## Diseño» con la interfaz elegida y otra radicalmente distinta que descartas, con su motivo (plan §0, «Diseño de módulos»).

**Hecho cuando:** pasan TARE-1.3, 2.1, 2.2, 3.1, 3.2, 3.3 y 3.5, y sus ficheros de `config/en-rojo/` están borrados; la regla del nivel experto tiene tests unitarios con los casos de TARE-3, incluido el de cada motivo de descarte; las evaluaciones sobreviven a guardar y cargar `progreso.json`; la sección «## Diseño» está escrita; `make check` da verde; y el PR está fusionado.

**Leer primero:** `features/tareas.feature:71-150` (reglas 2 y 3); la fila «Evaluación externa» del plan §0 (`git grep -n "Evaluación externa (etapa 2)" -- docs/plan.md`) y la fila «Percentil de experto» (`docs/plan.md:22`); `tests/aceptacion/pasos/tareas.ts`, `tests/aceptacion/pasos/nivel-experto.ts` y `tests/aceptacion/soporte/evaluaciones.ts`; `src/aplicacion/tare/tareas.ts` y `nivel-experto.ts`; `src/aplicacion/inst/csv.ts`; la sección «## Diseño» de `docs/tickets/tare-practica.md`.

## Por qué

`tare` era grueso (plan §6, «Tickets»). Las evaluaciones y el nivel experto van juntos porque el nivel solo lee evaluaciones, y van después de `tare-practica` porque una evaluación dice si la tarea se practicó.

## Decisiones del dueño (06-12-2026)

1. **Después de `tare-practica`**, no a la vez: necesita sus tareas practicadas y comparte `casos-de-tareas.ts`.
2. **No espera a TARE-3.4.** Se lanza en cuanto se fusione `tare-practica`; TARE-3.4 la comprueba `tare-cierre`, cuando `arnes-quitar-hora` haya puesto sus pasos.

## Descartado (06-12-2026)

Este ticket registraba evaluaciones externas y decidía con ellas el nivel experto, y el dueño decidió el 06-12-2026 que la aplicación es autónoma y no tiene evaluaciones externas. Lo sustituyen los tickets que escribe `specs-examen-final` (`tare-examen*`, `tare-pasos-examen*`, `mast-pasos-examen*`), con el «Examen final» de la propia aplicación. Lo descarta `arnes-examen-final`.
