---
fase: impl
area: TARE
depende: []
toca: [src/aplicacion/tare/, src/dominio/tare/, tests/unidad/aplicacion/tare/, tests/unidad/dominio/tare/, docs/areas/TARE.md, docs/deuda-diseno.md, docs/tickets/tare-datos-pantallas.md]
estado: abierto
---
# TARE: las consultas del examen final dan los datos que enseña la maqueta aprobada

**Qué:** añade a lo que devuelven las consultas de TARE los datos que enseña la maqueta del examen final, aprobada el 07-12-2026 (`docs/areas/TARE/maquetas/`), y que hoy no llegan a las pantallas: (a) en `CorreccionDePregunta` (`src/aplicacion/tare/resultado-examen.ts:45`), el enunciado, la respuesta de la persona y, en cada criterio, el nivel que basta para acertar («Para acertar esta pregunta basta el nivel N»); (b) en `NivelExperto` (`src/aplicacion/tare/tareas.ts:57`), los exámenes finales aprobados, con su fecha y su porcentaje de acierto; (c) las cifras que citan los textos de la regla, el acierto para aprobar y la separación mínima entre los dos exámenes, leídas de `config/parametros/acierto_examen_final.json` y `separacion_minima_examenes_finales_meses.json`, no escritas a mano; (d) en `ExamenPresentado` (`src/aplicacion/tare/examen-final.ts:103`), las respuestas ya guardadas de cada pregunta; (e) en cada `Falta` (`src/dominio/tare/tipos-del-examen.ts:18`), los números y la fecha que dicen las líneas de «Lo que le puede faltar» («Tiene 6 preguntas abiertas, y debería tener entre 3 y 5», «el examen del 15 de enero de 2026»). Son campos nuevos en los tipos que ya devuelven las consultas: no cambia ninguna regla ni ningún escenario, ni las pantallas, que los pinta `tare-examen-pantallas`. Si un dato pide un método nuevo de `Aplicacion` (`src/aplicacion/comun/aplicacion.ts`, del carril `bucl-rangos`), no lo añadas: escríbelo en «## Dudas».

**Hecho cuando:** cada dato, de (a) a (e), tiene su test unitario; los escenarios de TARE que pasaban siguen pasando; `revisor-codigo` ha revisado los cambios; `make check` da verde; y el PR, que solo toca la lista blanca, está fusionado.

**Leer primero:** las páginas de la maqueta que enseñan los datos: `correccion-criterio-1.html`, `correccion-criterio-2.html`, `nivel-experto.html`, `en-curso-abierta.html`, `en-curso-cerrada.html` y `empezar-no-cumple-causas.html`, en `docs/areas/TARE/maquetas/`; los tipos y ficheros citados en «Qué»; `docs/areas/TARE.md`, «Mecanismo».

## Por qué

Al construir las pantallas, `tare-examen-pantallas` encontró que la API de TARE no da estos cinco datos que la maqueta aprobada enseña (duda 4 de su ticket, 07-12-2026). Sin ellos, las pantallas saldrían sin el enunciado en la corrección, sin la lista de exámenes del nivel experto, con los textos de la regla sin cifras y con las respuestas del examen en curso guardadas en la memoria del servidor, que se pierden al reiniciarlo.

## Decisiones del dueño (07-12-2026)

1. **Los datos van en un ticket aparte, en paralelo con las pantallas:** `tare-examen-pantallas` sigue con lo demás y pinta estos datos cuando se fusione este ticket. Las pantallas no salen sin ellos ni con apaños temporales. Se descartó construirlas ya sin los datos y completarlas con dos tickets después.
