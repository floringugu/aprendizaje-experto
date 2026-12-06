---
fase: impl
area: TARE
depende: [PANT, mast-pasos-fase-avanzada, tare-pasos, specs-preguntas-abiertas]
toca: [src/aplicacion/tare/casos-de-tareas.ts, src/aplicacion/tare/tareas.ts, src/aplicacion/tare/practica.ts, src/aplicacion/tare/estado-tareas.ts, src/aplicacion/mate/orden-de-las-tareas.ts, src/aplicacion/comun/estado-partes.ts, src/aplicacion/comun/persistencia.ts, src/dominio/tare/, tests/unidad/aplicacion/tare/, tests/unidad/dominio/tare/, tests/unidad/aplicacion/comun/persistencia-tareas.test.ts, config/en-rojo/TARE-1.1, config/en-rojo/TARE-1.4, config/en-rojo/TARE-1.5, config/en-rojo/TARE-1.6, docs/tickets/tare-practica.md, docs/deuda-diseno.md]
estado: abierto
---
# TARE: pedir y listar las tareas de práctica

**Qué:** la primera parte de TARE (tabla «Cómo se dividió» de `docs/tickets/tare.md`). Implementa `pedirTarea` y `consultarTareas`, hoy `sinImplementar` (`src/aplicacion/tare/casos-de-tareas.ts:9-10`). En la fase avanzada, `pedirTarea` presenta la siguiente tarea no practicada en el orden del contenido, con su enunciado y su rúbrica, y la marca como practicada. Si la tarea parte de un texto profesional, también lo presenta. No presenta tareas del borrador. No pide autoevaluación; que la IA corrija el trabajo de la tarea es de `tare-correccion-tareas`. `consultarTareas` dice cuáles están practicadas. Las tareas practicadas se guardan en una parte de estado propia (`src/aplicacion/tare/estado-tareas.ts`, con su línea en `estado-partes.ts`) y en `progreso.json`, como hizo `bucl` con `estado-bucle.ts`. Así no toca la sesión (`src/aplicacion/comun/sesiones.ts`), que es de la cadena de AYUD e INTE. `tare-evaluaciones` usará esa parte para saber si una tarea se practicó. Salen del rojo TARE-1.1, 1.4, 1.5 y 1.6 (TARE-1.2 pasó a `tare-correccion-tareas` con `specs-preguntas-abiertas`). Antes de escribir el código, escribe en este ticket una sección «## Diseño» con la interfaz elegida y otra radicalmente distinta que descartas, con su motivo (plan §0, «Diseño de módulos»).

**Hecho cuando:** pasan TARE-1.1, 1.4, 1.5 y 1.6, y sus ficheros de `config/en-rojo/` están borrados; las tareas practicadas sobreviven a guardar y cargar `progreso.json`, con su test; la sección «## Diseño» está escrita; `make check` da verde; y el PR está fusionado.

**Leer primero:** `features/tareas.feature:1-70` (antecedentes y regla 1); `tests/aceptacion/pasos/tareas.ts` y `tests/aceptacion/soporte/tareas.ts`; `src/aplicacion/tare/tareas.ts` (las interfaces ya escritas); `src/aplicacion/comun/estado.ts:10-20` y `estado-partes.ts` (cómo se añade una parte); `src/aplicacion/bucl/estado-bucle.ts` y su carga en `src/aplicacion/comun/persistencia.ts` (`cargarBucle`), el modelo más reciente; `src/aplicacion/comun/contenido.ts:110-122` (`TareaContenido`).

## Por qué

`tare` era grueso: su «Qué» pedía dividirlo en la primera conversación (plan §6, «Tickets»). Esta parte va primero porque las demás la usan: TARE-3 prepara sus datos pidiendo tareas (`practicarTarea`, `tests/aceptacion/soporte/evaluaciones.ts:56-70`), y `evaluaciones_externas.csv` lleva la columna `practicada` (`features/instrumentacion.feature:37`).

## Decisiones del dueño (06-12-2026)

1. **TARE en cuatro partes**: esta, `tare-evaluaciones`, `tare-pantallas` y `tare-cierre`.
2. **Una tras otra**: `tare-evaluaciones` espera a esta, porque necesita las tareas practicadas y comparte `casos-de-tareas.ts`.
