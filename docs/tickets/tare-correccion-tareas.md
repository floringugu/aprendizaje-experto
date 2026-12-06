---
fase: impl
area: TARE
depende: [tare-pasos-correccion-tareas, tare-practica, tare-examen-correccion]
toca: [src/aplicacion/tare/tareas.ts, src/aplicacion/tare/casos-de-tareas.ts, src/aplicacion/tare/corregir-tarea.ts, src/dominio/tare/, tests/unidad/aplicacion/tare/, tests/unidad/dominio/tare/, config/en-rojo/TARE-1.2, config/en-rojo/TARE-1.7, config/en-rojo/TARE-1.8, config/en-rojo/TARE-1.9, config/en-rojo/TARE-1.10, docs/tickets/tare-correccion-tareas.md, docs/deuda-diseno.md]
estado: abierto
---
# TARE: la IA corrige el trabajo de las tareas (TARE-1.2 y 1.7 a 1.10)

**Qué:** la persona entrega su trabajo de una tarea y la IA lo corrige `correcciones_por_pregunta_abierta` veces, con la petición de `config/peticion-ia.md` (R1-R4 y T6). En cada criterio cuenta la mediana; si la nota más alta y la más baja se separan más de `diferencia_maxima_nota_dudosa`, el criterio es «nota dudosa» y no enseña nivel. La corrección enseña cada criterio con su nivel, su descriptor, el del nivel más alto, la justificación, la referencia y el aviso de que la nota de la IA puede tener errores. No puntúa la tarea en conjunto ni cuenta para el dominio, la ayuda ni la fase, y no pide a la persona que se puntúe. Reutiliza la mediana y la nota dudosa de `src/dominio/tare/` (`tare-examen-correccion`). Quien lo implemente añade a `toca` lo que cambie en `src/`.

**Hecho cuando:** pasan TARE-1.2 y 1.7 a 1.10 y sus ficheros de `config/en-rojo/` están borrados; la corrección de una tarea tiene tests unitarios con los casos de TARE-1.7 y 1.8; los demás escenarios que pasaban siguen pasando y `make check` da verde.

**Leer primero:** `features/tareas.feature:1-130` (TARE-1) y la regla TARE-4; `config/peticion-ia.md` (T6, R1 a R4); `src/dominio/tare/` y `src/aplicacion/tare/corregir-examen.ts`, de `tare-examen-correccion`; los pasos de `tare-pasos-correccion-tareas`; `src/aplicacion/tare/tareas.ts`.

## Por qué

`specs-preguntas-abiertas`, decisión 2: las tareas de TARE-1 se corrigen como las preguntas abiertas. `tare-practica` implementa el resto de TARE-1 y ya no lleva TARE-1.2.
