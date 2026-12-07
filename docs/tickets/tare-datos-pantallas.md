---
fase: impl
area: TARE
depende: []
toca: [src/aplicacion/tare/, src/dominio/tare/, tests/unidad/aplicacion/tare/, tests/unidad/dominio/tare/, src/aplicacion/comun/persistencia-examen.ts, tests/unidad/aplicacion/comun/persistencia-examen-correccion.test.ts, tests/unidad/aplicacion/recu/preguntas-abiertas.test.ts, docs/areas/TARE.md, docs/deuda-diseno.md, docs/tickets/tare-datos-pantallas.md]
estado: abierto
---
# TARE: las consultas del examen final dan los datos que enseña la maqueta aprobada

**Qué:** añade a lo que devuelven las consultas de TARE los datos que enseña la maqueta del examen final, aprobada el 07-12-2026 (`docs/areas/TARE/maquetas/`), y que hoy no llegan a las pantallas: (a) en `CorreccionDePregunta` (`src/aplicacion/tare/resultado-examen.ts:45`), el enunciado, la respuesta de la persona y, en cada criterio, el nivel que basta para acertar («Para acertar esta pregunta basta el nivel N»); (b) en `NivelExperto` (`src/aplicacion/tare/tareas.ts:57`), los exámenes finales aprobados, con su fecha y su porcentaje de acierto; (c) las cifras que citan los textos de la regla, el acierto para aprobar y la separación mínima entre los dos exámenes, leídas de `config/parametros/acierto_examen_final.json` y `separacion_minima_examenes_finales_meses.json`, no escritas a mano; (d) en `ExamenPresentado` (`src/aplicacion/tare/examen-final.ts:103`), las respuestas ya guardadas de cada pregunta; (e) en cada `Falta` (`src/dominio/tare/tipos-del-examen.ts:18`), los números y la fecha que dicen las líneas de «Lo que le puede faltar» («Tiene 6 preguntas abiertas, y debería tener entre 3 y 5», «el examen del 15 de enero de 2026»). (f) en `ResultadoDelExamen.preguntas`, si la pregunta se respondió, porque una «Sin responder» no se distingue hoy de una «Fallada» (duda 4, punto (f), de `tare-examen-pantallas`); el dato es de la aplicación (`PreguntaCorregida.respuesta`). Son campos nuevos en los tipos que ya devuelven las consultas: no cambia ninguna regla ni ningún escenario, ni las pantallas, que los pinta `tare-examen-pantallas`. Si un dato pide un método nuevo de `Aplicacion` (`src/aplicacion/comun/aplicacion.ts`, del carril `bucl-rangos`), no lo añadas: escríbelo en «## Dudas».

**Hecho cuando:** cada dato, de (a) a (f), tiene su test unitario; los escenarios de TARE que pasaban siguen pasando; `revisor-codigo` ha revisado los cambios; `make check` da verde; y el PR, que solo toca la lista blanca, está fusionado.

**Leer primero:** las páginas de la maqueta que enseñan los datos: `correccion-criterio-1.html`, `correccion-criterio-2.html`, `nivel-experto.html`, `en-curso-abierta.html`, `en-curso-cerrada.html` y `empezar-no-cumple-causas.html`, en `docs/areas/TARE/maquetas/`; los tipos y ficheros citados en «Qué»; `docs/areas/TARE.md`, «Mecanismo».

## Diseño

**Elegido: campos opcionales o nuevos en los tipos que ya devuelven las consultas, sin método nuevo de `Aplicacion`.** Cada dato sale de una consulta que ya existe; los campos que pueden faltar son opcionales, para que ningún otro código que construya esos tipos deje de compilar.
- (a) Tipo nuevo `CorreccionDelExamen extends CorreccionDePregunta` con `enunciado` y `respuesta?` (omitida si no la respondió), que devuelven `consultarCorreccionDePregunta` y `correccionDe`; `CorreccionDePregunta` queda sin ellos y cada criterio gana `nivelQueBasta?`. Así `tests/aceptacion/` (que construye `CorreccionDePregunta` desde la práctica) sigue compilando sin tocarse. El nivel que basta solo está en la rúbrica del examen, que se descarta al entregarlo: `CriterioCorregido` (dominio) lo recibe de `juntarPasadas` (`nivel_que_basta` del `CriterioACorregir`) y `persistencia-examen.ts` lo guarda y lo lee, opcional (un guardado anterior se sigue leyendo). `CorreccionDeAbierta` (RECU, práctica) deriva de `CorreccionDePregunta`, que no gana `enunciado` ni `respuesta`: no cambia, salvo el `nivelQueBasta?` del criterio (su test de RECU-7.9 lo espera).
- (b) `NivelExperto.examenesAprobados`: `{ fecha (AAAA-MM-DD, UTC, como `otroAprobadoDesde`), acierto { acertadas, cuentan }, porcentaje (entero 0 a 100) }`, del más antiguo al más reciente. Son todos los aprobados, aunque no cuenten para la cadena de separación.
- (c) `ResultadoDelExamen.aciertoParaAprobar` y `NivelExperto.regla { examenesRequeridos, aciertoParaAprobar, separacionMinimaMeses }`, leídos con `parametroNumerico` en cada consulta (el acierto, en porcentaje entero 0 a 100). Se añade `examenes_finales_requeridos` porque el texto «Dos exámenes finales aprobados» lo cita.
- (d) `ExamenPresentado.preguntas[].respuesta?`, del mapa de respuestas del examen en curso (`presentar` lo recibe).
- (e) `Falta` (dominio) gana `abiertas`, `minimo` y `maximo` en `abiertas_fuera_de_proporcion` (`minimo` y `maximo` son lo esperado menos y más uno, sin bajar de 0) y `examenDel` en `repite_enunciado_de_examen_anterior` (el día del examen más reciente que tuvo ese enunciado; `ContextoDelExamen.enunciadosDeExamenes` pasa a llevar la fecha de cada examen). `ResultadoDeEmpezar` da `examenDel` en AAAA-MM-DD.
- (f) `ResultadoDelExamen.preguntas[].respondida`: `PreguntaCorregida.respuesta !== undefined`.

**Descartada: un método nuevo `consultarDatosDelExamen` que junte los datos en un solo objeto para las pantallas.** Cada dato tiene ya su consulta natural (la corrección, el resultado, el nivel, el examen en curso), y un método nuevo obligaría a tocar `src/aplicacion/comun/aplicacion.ts`, de `bucl-rangos`, y a que las pantallas hagan dos llamadas por página y las junten. También se descartó dejar el nivel que basta sin guardar y leerlo del examen: el examen no sobrevive a la entrega.

## Por qué

Al construir las pantallas, `tare-examen-pantallas` encontró que la API de TARE no da estos cinco datos que la maqueta aprobada enseña (duda 4 de su ticket, 07-12-2026). Sin ellos, las pantallas saldrían sin el enunciado en la corrección, sin la lista de exámenes del nivel experto, con los textos de la regla sin cifras y con las respuestas del examen en curso guardadas en la memoria del servidor, que se pierden al reiniciarlo.

## Decisiones del dueño (07-12-2026)

1. **Los datos van en un ticket aparte, en paralelo con las pantallas:** `tare-examen-pantallas` sigue con lo demás y pinta estos datos cuando se fusione este ticket. Las pantallas no salen sin ellos ni con apaños temporales. Se descartó construirlas ya sin los datos y completarlas con dos tickets después.
