---
fase: impl
area: TARE
depende: [tare-pasos-correccion-tareas, tare-practica, tare-examen-correccion]
toca: [src/aplicacion/tare/tareas.ts, src/aplicacion/tare/casos-de-tareas.ts, src/aplicacion/tare/corregir-tarea.ts, src/aplicacion/tare/estado-tareas.ts, src/aplicacion/tare/correccion-de-tarea.ts, src/aplicacion/comun/contenido.ts, src/dominio/tare/, tests/unidad/aplicacion/tare/, tests/unidad/dominio/tare/, config/en-rojo/TARE-1.2, config/en-rojo/TARE-1.7, config/en-rojo/TARE-1.8, config/en-rojo/TARE-1.9, config/en-rojo/TARE-1.10, docs/tickets/tare-correccion-tareas.md, docs/deuda-diseno.md]
estado: abierto
---
# TARE: la IA corrige el trabajo de las tareas (TARE-1.2 y 1.7 a 1.10)

**Qué:** la persona entrega su trabajo de una tarea y la IA lo corrige `correcciones_por_pregunta_abierta` veces, con la petición de `config/peticion-ia.md` (R1-R4 y T6). En cada criterio cuenta la mediana; si la nota más alta y la más baja se separan más de `diferencia_maxima_nota_dudosa`, el criterio es «nota dudosa» y no enseña nivel. La corrección enseña cada criterio con su nivel, su descriptor, el del nivel más alto, la justificación, la referencia y el aviso de que la nota de la IA puede tener errores. No puntúa la tarea en conjunto ni cuenta para el dominio, la ayuda ni la fase, y no pide a la persona que se puntúe. Reutiliza la mediana y la nota dudosa de `src/dominio/tare/` (`tare-examen-correccion`). Quien lo implemente añade a `toca` lo que cambie en `src/`.

**Hecho cuando:** pasan TARE-1.2 y 1.7 a 1.10 y sus ficheros de `config/en-rojo/` están borrados; la corrección de una tarea tiene tests unitarios con los casos de TARE-1.7 y 1.8; los demás escenarios que pasaban siguen pasando y `make check` da verde.

**Leer primero:** `features/tareas.feature:1-130` (TARE-1) y la regla TARE-4; `config/peticion-ia.md` (T6, R1 a R4); `src/dominio/tare/` y `src/aplicacion/tare/corregir-examen.ts`, de `tare-examen-correccion`; los pasos de `tare-pasos-correccion-tareas`; `src/aplicacion/tare/tareas.ts`.

## Por qué

`specs-preguntas-abiertas`, decisión 2: las tareas de TARE-1 se corrigen como las preguntas abiertas. `tare-practica` implementa el resto de TARE-1 y ya no lleva TARE-1.2.

## Diseño

**Interfaz elegida.** Los dos casos que ya declara `CasosDeTareas` (`src/aplicacion/tare/tareas.ts`) y un fichero nuevo, `corregir-tarea.ts`, que los implementa:

- `entregarTrabajoDeTarea({dominio, tarea, trabajo})` corrige en el momento y guarda el resultado. Rechaza si la tarea no existe en el contenido aprobado, si la persona aún no la ha practicado (no se le presentó) o si el trabajo está en blanco (como RECU-7.2: no se gasta una corrección en un texto vacío). Pide la corrección con `corregirPregunta` de `corregir-examen.ts` y las cifras de `cifrasDeLaCorreccion`, con `pregunta` = el enunciado, la rúbrica de la tarea, su `referencia` y sus `ejemplos` (T6). Nunca rechaza por culpa de la IA: sin IA o sin ninguna pasada legible, la corrección queda sin criterios, como dice `CorreccionDeTarea`.
- Cada criterio se pasa de `CriterioCorregido` (la mediana, la nota dudosa y los descriptores ya los da el dominio, `juntarPasadas`) a `CriterioDeTareaCorregido`: si es dudoso, `nivel`, `descriptorNivel` y `justificacion` van a `undefined` (TARE-1.8). Siempre lleva el aviso `la_nota_de_la_ia_puede_tener_errores` (TARE-1.9). No lleva resultado ni nota de conjunto (TARE-1.10).
- `consultarCorreccionDeTarea({dominio, tarea})` devuelve la última guardada; rechaza si no se ha entregado trabajo.
- La corrección se guarda en `TareasDelDominio` (`estado-tareas.ts`), en memoria: no va a `progreso.json` ni a `respuestas.csv`, ni cuenta como cambio de PANT-2, porque la tarea no cuenta para el dominio, la ayuda ni la fase (TARE-1.10). Entregar otra vez sustituye la anterior.
- `TareaContenido` admite `referencia?` y `ejemplos?` (el formato de T6, el mismo de `RespuestaAbierta`); sin ellos, la petición lleva `''` y ninguno. Que MATE los pida y los valide al aprobar es de otro ticket (el de `specs-preguntas-abiertas` ya lo deja fuera).

**Alternativa que descarto.** Entregar el trabajo solo lo guarda y la IA corrige al consultar, de forma perezosa. Descartada porque la consulta pasaría a ser asíncrona y dependiente de la IA, y cada consulta repetiría tres pasadas (o habría que cachear y esperar a la primera); `consultarCorreccionDeTarea` está declarada síncrona y la persona vería un fallo de la IA al mirar, no al entregar. Corregir al entregar da una consulta barata, repetible y sin sorpresas, y es el momento en que la persona espera la corrección.
