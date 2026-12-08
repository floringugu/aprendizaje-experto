---
fase: impl
area: TARE
depende: [PANT, mast-pasos-fase-avanzada, tare-pasos, specs-preguntas-abiertas]
toca: [src/aplicacion/tare/casos-de-tareas.ts, src/aplicacion/tare/tareas.ts, src/aplicacion/tare/practica.ts, src/aplicacion/tare/estado-tareas.ts, src/aplicacion/mate/orden-de-las-tareas.ts, src/aplicacion/comun/estado-partes.ts, src/aplicacion/comun/persistencia.ts, src/aplicacion/comun/persistencia-tareas.ts, src/aplicacion/comun/persistencia-lectura.ts, src/dominio/tare/, tests/unidad/aplicacion/tare/, tests/unidad/dominio/tare/, tests/unidad/aplicacion/comun/persistencia-tareas.test.ts, config/en-rojo/TARE-1.1, config/en-rojo/TARE-1.4, config/en-rojo/TARE-1.5, config/en-rojo/TARE-1.6, docs/tickets/tare-practica.md, docs/deuda-diseno.md]
estado: hecho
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

## Diseño

**Interfaz elegida: un conjunto de ids practicados, y la siguiente se calcula en cada petición.**

- `src/dominio/tare/orden-de-practica.ts`: `siguienteTareaPorPracticar(tareas, practicadas)` (pura, genérica sobre `{ id }`): la primera de `tareas` (el contenido aprobado, en su orden) cuyo id no está en `practicadas`, o `undefined` si no queda ninguna. El borrador no entra porque `tareas` sale solo del contenido aprobado.
- `src/aplicacion/tare/estado-tareas.ts`: `TareasDelDominio`, la parte `tareas` de `estado-partes.ts`. Guarda los ids practicados en el orden en que se practicaron. Métodos: `practicadas` (conjunto de solo lectura), `marcar(id)` (cuenta como cambio de `progreso.json`, PANT-2, y es idempotente), `restaurar(ids)` (sin contar cambio) y `cambios`. No sabe de contenido ni de fases.
- `src/aplicacion/tare/practica.ts`: los dos casos. `pedirTarea` rechaza fuera de `avanzado_experto` (`causa` `fase_no_avanzada`) y cuando no queda ninguna (`causa` `sin_tareas_por_practicar`); si no, presenta la siguiente con su enunciado, su rúbrica, su `fuente` (el texto profesional, TARE-1.5) y `pideAutoevaluacion: false`, y la marca. `consultarTareas` lista todas las del contenido en su orden con `practicada`.
- `src/aplicacion/comun/persistencia-tareas.ts`: `"tareas"?: ["T1", …]` en cada dominio, con el patrón de `persistencia-examen.ts`: una lista vacía no se escribe y un fichero anterior carga sin ninguna practicada. Un id que ya no está en el contenido se conserva en el fichero (no se pierde si el contenido cambia) y no cuenta al listar.

La interfaz es pequeña y oculta el orden y el cálculo de «la siguiente»: quien llama no sabe si hay cursor, y `tare-evaluaciones` solo lee `practicadas`.

**Descartada: un cursor (el índice de la siguiente tarea), con `pedirTarea` avanzándolo.** Es lo más corto de guardar (un número) y `consultarTareas` saldría de «las primeras `n`». Se descarta porque el contenido cambia: al aprobar una tarea de la revisión del material con `antes_de` (MATE-4.11) entra en medio del orden, y el índice haría pasar por practicada una tarea nueva o repetir otra ya hecha. Un conjunto de ids no depende del orden del contenido. Además `tare-evaluaciones` necesita saber si una tarea concreta se practicó, y con un cursor tendría que repetir la cuenta del orden.

## Dudas

**¿Quién arregla el paso de TARE-1.6, que no pasa por el soporte y no por el código?** Respuesta: la arregla `tare-pasos-tareas-agotadas` (08-12-2026).
- **Hallazgo.** `config/en-rojo/TARE-1.6` sigue en el rojo. El paso «Cuando pide tareas de práctica hasta que no quedan más» (`tests/aceptacion/pasos/borradores-en-sesiones.ts:148`) llama a `actual.aplicacion()` en vez de `actual.listo()`: la preparación pendiente de los «Dado» (la fase «avanzado_experto») no se ejecuta, `pedirTarea` rechaza con `fase_no_avanzada` y el «Entonces» falla con «No se le presentó nada a la persona» (`borradores-en-sesiones.ts:70`). Con `listo()` en esa línea, el escenario pasa (comprobado en local y revertido: este carril no toca `tests/aceptacion/`).
- **Propuesta (recomendada).** Un carril de aceptación cambia esa línea a `actual.listo()` y, con él, se borra `config/en-rojo/TARE-1.6`. El código de TARE ya cumple el escenario (T9, solo del borrador, nunca sale).
- **Alternativa.** Que `pedirTarea` no exija la fase `avanzado_experto`: se descarta, porque la regla dice «en la fase avanzada» y el escenario TARE-1.1 la pone a propósito.
