---
fase: impl
area: TARE
depende: [PANT, mast-pasos-fase-avanzada, tare-pasos]
toca: [src/aplicacion/tare/tareas.ts, src/aplicacion/mate/orden-de-las-tareas.ts, src/aplicacion/tare/nivel-experto.ts, src/aplicacion/comun/sesiones.ts, src/aplicacion/tare/casos-de-tareas.ts, src/dominio/tare/tareas.ts, src/interfaz/pantallas/tare-*.ts, tests/unidad/interfaz/pantallas/tare-*.test.ts, tests/unidad/aplicacion/tare/tareas*.test.ts, tests/unidad/dominio/tare/tareas*.test.ts, tests/unidad/aplicacion/mate/orden-de-las-tareas.test.ts, config/cerradas/TARE, config/en-rojo/TARE-*, docs/areas/TARE.md, docs/deuda-diseno.md]
estado: descartado
---
# TARE: tareas representativas

**Qué:** grueso: la primera conversación lo divide en tickets (plan §6, «Tickets») y este se estrecha o pasa a `descartado`. Implementa `pedirTarea`, `consultarTareas`, `registrarEvaluacionExterna` y `consultarEvaluacionTarea`, hoy `sinImplementar` (`src/aplicacion/tare/casos-de-tareas.ts:9-12`), y sus pantallas sobre las de PANT. Incluye el escenario que era MATE-6.3 (ticket `mate-tarea-a-tare`). Ya no depende de HORA: el dueño quitó el registro de horas el 06-12-2026, y `specs-quitar-hora` reescribe TARE-3.4 para que el nivel experto no dependa del tiempo practicando en la aplicación. Antes va `tare-pasos`, que deja con pasos los escenarios que specs añadió al área después de su etapa 3.

**Hecho cuando:** `make cerrar-area A=TARE` da verde y el área está cerrada (plan §16), con `make check` en verde.

**Leer primero:** `features/tareas.feature`; la fila «Evaluación externa» del plan §0 (`docs/plan.md:43`); `tests/aceptacion/pasos/tareas.ts`, `nivel-experto.ts` y `borradores-en-sesiones.ts`; `tests/aceptacion/soporte/evaluaciones.ts`; `src/aplicacion/tare/tareas.ts`; `docs/areas/PANT.md`.

## Cómo se dividió (06-12-2026)

| Ticket | Qué hace | Espera además a |
|---|---|---|
| `tare-practica` | `pedirTarea` y `consultarTareas`: orden, rúbrica, texto profesional, sin borradores y sin puntuar; las tareas practicadas en su parte de estado. Saca del rojo TARE-1.1, 1.2, 1.4, 1.5 y 1.6 | nada |
| `tare-evaluaciones` | `registrarEvaluacionExterna` y `consultarEvaluacionTarea`, `evaluaciones_externas.csv` y la regla del nivel experto. Saca del rojo TARE-1.3, 2.1, 2.2, 3.1, 3.2, 3.3 y 3.5 | `tare-practica` |
| `tare-pantallas` | Las pantallas de las tareas y las evaluaciones, según la maqueta que apruebe el dueño | `tare-evaluaciones` y la maqueta |
| `tare-cierre` | Comprueba TARE-3.4 y cierra el área (plan §16) | `tare-pantallas` y `arnes-quitar-hora` |

Van una tras otra: `tare-evaluaciones` necesita las tareas practicadas de `tare-practica`, y las dos tocan `src/aplicacion/tare/casos-de-tareas.ts`.

## Descartado (06-12-2026)

El dueño dividió TARE en cuatro tickets el 06-12-2026 («Cuatro partes», «Maqueta antes», «No espera», «Una tras otra»). Este ticket queda sustituido por `tare-practica`, `tare-evaluaciones`, `tare-pantallas` y `tare-cierre` (tabla de arriba). TARE-3.4 no frena a los tres primeros: la comprueba `tare-cierre` cuando `arnes-quitar-hora` haya puesto sus pasos.
