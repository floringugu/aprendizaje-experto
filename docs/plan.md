# Plan del proyecto: aplicación de aprendizaje de novato a experto

Estado: **etapa 4 en curso** (DIAG terminada). Las decisiones de la etapa 2 (18-10-2026) y las de la interfaz, MATE y el diseño de módulos (20-10-2026) están aprobadas y resumidas en el §0.

Este documento es el plan de ingeniería. No es una fuente pedagógica:

- **Pedagogía.** Todo lo pedagógico sale de `docs/investigacion.md` (en adelante, «el informe»), y solo de ahí.
- **Ingeniería.** `docs/arnes.md` y `docs/arnes-verificacion.md` orientan cómo se construye el proyecto, pero nunca respaldan una decisión pedagógica.

**Tiene dueño.** Está en `.github/CODEOWNERS` con dueño, así que cambia solo en un PR al que el dueño da el visto bueno (§6), para que el plan siga siendo el contrato y no se reescriba para encajar con el código.

---

## 0. Decisiones aprobadas

El dueño aprobó el 18-10-2026 todas las decisiones del §14 y todas las propuestas del §15, tal como se proponían. Esta tabla resume las que afectan a la especificación; el detalle de las técnicas está en el §14.

| Decisión | Qué se aprueba | Dónde se aplica |
|---|---|---|
| Prefijos de los IDs (§14.6) | `DIAG`, `PLAN`, `RECU`, `MAST`, `PANT`, `AYUD`, `INTE`, `CALI`, `TARE`, `BUCL` e `INST`. | `features/` (etapa 2) |
| Umbral para retirar la ayuda (§14.11) | Igual al umbral de dominio (0,85), marcado como extrapolación. | Ya está en `config/parametros/` |
| Percentil de experto (§14.12) | <ul><li>La aplicación no calcula percentiles.</li><li>Desde el 06-12-2026 tampoco registra el resultado de un evaluador externo: la aplicación es autónoma (fila «Autonomía (06-12-2026)»), y `percentil_experto` desaparece.</li><li>Exige 2 «Examen final» aprobados con un acierto ≥ 85 % (extrapolación), separados al menos 3 meses (fila «Examen final (06-12-2026)»).</li></ul> | `TARE` (etapa 2) |
| Retención objetivo de FSRS (§15.1) | La que trae la librería por defecto. Se guarda como parámetro nuevo, con `extrapolacion: true` y la nota «el informe no lo trata». | `config/parametros/` (etapa 2) |
| Respaldo del criterio de dominio (§15.3) | <ul><li>**Mecanismo:** «no avanzar sin dominar» se etiqueta `@evidencia-2.3`. Lo respalda Kulik et al. (1990) a través de la fuente [49], que es el PDF del propio estudio; el (†) solo indica que su DOI no se verificó.</li><li>**Umbral:** el 85 % se etiqueta `@extrapolacion`.</li></ul> | `MAST` (etapa 2) |
| Estimación del tiempo en el diagnóstico (§15.4) | <ul><li>El diagnóstico no muestra ningún plazo.</li><li>Un escenario negativo lo comprueba.</li></ul> | `DIAG` (etapa 2) |
| Intervalo de repaso (§15.5) | <ul><li>Tabla por horizonte con los datos de Cepeda 2008 (§2.2): 20–40 % para 1 semana y 5–10 % para 1 año.</li><li>Sustituye al rango fijo del 10–20 %.</li><li>Dónde se usa se concreta al escribir `PLAN`.</li></ul> | `config/parametros/` y `PLAN` (etapa 2) |
| Reintroducir la ayuda (§15.2) | <ul><li>Se evalúa en el bucle semanal, con el mismo umbral (0,85).</li><li>Así la ayuda cambia como mucho una vez por semana y no oscila de un ítem a otro.</li><li>No hace falta otro número.</li></ul> | `AYUD` y `BUCL` (etapa 2) |
| Nivel de evidencia nuevo (§14.10) | «Extrapolación del autor», junto a los tres del informe. | `config/parametros/` |
| FSRS (§14.13) | <ul><li>`ts-fsrs` en `src/infraestructura`, detrás de una interfaz del dominio.</li><li>Su instalación necesita otra aprobación: en la etapa 2 se presentan su licencia, su mantenimiento y su tamaño.</li></ul> | Etapa 2 (evaluación) y etapa 4 |
| Etapa 3 (§14.14) | Casos de uso vacíos en `src/aplicacion/` que lanzan «Sin implementar», en un commit de código aparte del de los steps. | Etapa 3 |
| Plan con dueño (§14.15) | `docs/plan.md` tiene dueño en `.github/CODEOWNERS`: cambia solo con el visto bueno del dueño. | Ya aplicado |
| `npm audit` (§14.18) | Se ignoran por ahora los 2 avisos de `qs` (solo afectan al desarrollo); se revisan cuando salga una versión nueva de Stryker. | — |
| Formato del contenido (etapa 2) | <ul><li>JSON, un fichero por dominio en `contenido/<dominio>.json`, validado por la aplicación y sin dependencias.</li><li>Campos: `dominio`, `objetivos` (en orden de avance, con `instruccion` y `ejemplos_resueltos` con sus `pasos`), `categorias` (con `descripcion`, obligatoria desde el 24-10-2026, y `grupo_parecidas`), `items` (`objetivo`, `categoria`, `tipo` «hecho» o «problema», `diagnostico`, `reservado` (opcional; 24-10-2026, ver «Transferencia»), `enunciado`, `respuesta` con `opciones` + `correcta`, con `aceptadas` o, si es un número, con `valor`, `unidades` (opcional) y `tolerancia` (opcional, relativa; 02-11-2026, RECU-5), y `feedback`) y `tareas` (con `rubrica`: criterios con sus niveles, y cada nivel con su descriptor).</li><li>Las `opciones` de un ítem son distintas después de normalizarlas como la corrección (espacios y mayúsculas); si no, elegir la repetida contaría como acierto (24-10-2026).</li><li>Un objetivo y cada ejemplo resuelto pueden llevar `diagrama` (24-10-2026): un SVG escrito como texto, que empieza por `<svg` y acaba en `</svg>`. La aplicación lo enseña siempre como imagen (`<img>`), así que no ejecuta sus scripts ni carga nada de fuera; un `diagrama` que no es SVG es un error de formato. Viene de la codificación dual (§3: «Diagramas integrados con el texto (no "por estilo")»), prometedora y sin metaanálisis verificado, y el campo es extrapolación. SVG y no Mermaid u otro lenguaje de diagramas porque no añade dependencias.</li><li>La corrección siempre es automática; nunca hay autoevaluación.</li><li>Las tareas no llevan `diagnostico`: las «tareas simples» del diagnóstico son ítems de tipo «problema».</li></ul> | Etapas 3 y 4 |
| Una persona por instalación (etapa 2) | Sin cuentas ni perfiles; varios dominios por instalación. | Toda la aplicación |
| Diagnóstico (etapa 2) | <ul><li>Solo los ítems marcados `diagnostico`, sin ayuda y sin pista del tipo.</li><li>Un objetivo con acierto ≥ umbral de dominio queda dominado y empieza sin ejemplos resueltos.</li><li>Puede situar directamente en «intermedio» (todos los objetivos dominados), pero nunca en «avanzado_experto» (25-10-2026): esa fase exige haber intercalado los problemas y acertar los reservados, y el diagnóstico no hace ninguna de las dos cosas (DIAG-2.4, MAST-6.7).</li></ul> | `DIAG` |
| Acierto sin ayuda de un objetivo (etapa 2) | <ul><li>Fracción de sus ítems no reservados cuyo último intento fue correcto. Solo se evalúa cuando todos esos ítems tienen un intento. Los reservados no cuentan (24-10-2026, fila «Transferencia»).</li><li>Un intento es «sin ayuda» si, mientras se responde, no se ve ningún ejemplo resuelto ni la respuesta, aunque se haya estudiado un ejemplo justo antes (decisión del autor).</li><li>Un objetivo puede dejar de estar dominado si baja del umbral: vuelve a la cola de práctica, pero la fase no retrocede.</li><li>No cuenta el intento de exploración con el que empieza un objetivo nuevo en las fases intermedia y avanzada: el ítem sigue sin intento hasta que se responde otra vez (decisión del autor; 24-10-2026, «Lo que entra del informe»).</li></ul> | `MAST` |
| Fases (etapa 2) | <ul><li>De «novato» a «intermedio» cuando todos los objetivos están dominados.</li><li>De «intermedio» a «avanzado_experto» con un acierto ≥ `umbral_paso_a_avanzado` (0,85, extrapolación) en problemas intercalados sin pista del tipo y, desde el 24-10-2026, un acierto ≥ `umbral_transferencia` (0,85, extrapolación) en los problemas reservados de categorías con grupo, con al menos `minimo_problemas_reservados` (5, extrapolación; 25-10-2026) respondidos (fila «Transferencia»).</li><li>El nivel experto lo deciden solo dos «Examen final» de la propia aplicación (fila «Examen final (06-12-2026)»); hasta el 06-12-2026 lo decidían evaluaciones externas.</li></ul> | `MAST`, `TARE` |
| Ayuda adaptativa (etapa 2) | <ul><li>Por objetivo: se alternan ejemplo resuelto y problema.</li><li>En el bucle semanal, con un acierto en problemas ≥ 0,85, se retira un paso más (se ocultan los últimos); por debajo, se devuelve uno; sin intentos, no cambia. Parámetro `pasos_retirados_por_ajuste` = 1 (extrapolación).</li></ul> | `AYUD`, `BUCL` |
| Planificador (etapa 2) | <ul><li>Los hechos los programa FSRS con las calificaciones Again/Good según la corrección; nunca Hard/Easy ni calificación de la persona.</li><li>Los problemas se repasan cada «fracción × horizonte»: la persona elige 1 semana o 1 año y se usa el punto medio del rango de Cepeda (30 % y 7,5 %), sin interpolar.</li><li>SM-2 se implementa con código propio en `src/dominio`, sin dependencias.</li></ul> | `PLAN` |
| ts-fsrs (etapa 2) | <ul><li>Aprobada: MIT, sin dependencias y un solo mantenedor activo.</li><li>Se instala la 5.4.2, fijada exacta (sin `^`), por decisión del dueño del 29-11-2026. La 6.0.0 y la 6.0.1 traen la dependencia `@open-spaced-repetition/srs-kit` (BSD-3-Clause) y unos 37 kB con gzip, y rompen dos condiciones de la aprobación: «sin dependencias» y el tamaño.</li><li>Tamaño medido de la 5.4.2: 13,4 kB con gzip sin minificar. Los «unos 7,2 kB» eran con minificación.</li></ul> | Etapa 4 |
| Recuperación y feedback (etapa 2) | Después de cada respuesta, acierte o falle, se muestran si ha acertado, la respuesta correcta y el `feedback` del autor; nada dirigido a la persona. | `RECU` |
| Experimento de releer frente a recuperar (etapa 2) | <ul><li>Opcional; la persona lo elige desde «Ajustes». Una mitad de sus ítems se estudia releyendo (viendo la respuesta) y la otra recuperando, y una prueba de las dos enseña los aciertos de cada una junto a la confianza declarada (CALI-7 a CALI-12).</li><li>Excepción deliberada a RECU-1 (1-11-2026): la mitad releída es lo único que se estudia viendo la respuesta (CALI-13). Fuera de ese estudio la persona siempre recuerda antes de ver la respuesta, y el modo releer no es una forma de estudiar.</li><li>Extrapolación del autor: el §2.5 avisa de que releer da sensación de dominio sin dominio, pero ningún estudio del informe prueba que verlo cambie lo que la persona cree. Enseña lo que digan los datos, aunque no den la razón a la recuperación.</li><li>Sus intentos no cuentan para el dominio, la fase, la ayuda, los repasos ni la calibración (CALI-12).</li></ul> | `CALI`, `RECU` |
| Calibración (etapa 2) | Confianza 0–100 en cada ítem antes del feedback; el bucle muestra la diferencia media entre confianza y acierto; nunca afecta al progreso. Las respuestas a reservados entran en la calibración como las demás, porque llevan confianza (CALI-2.4; 25-10-2026). | `CALI`, `BUCL` |
| Examen final (etapa 2; 06-12-2026) | <ul><li>Sustituye a la «Evaluación externa», que el dueño quitó el 06-12-2026: el nivel experto lo dan dos «Examen final» de la propia aplicación, aprobados con un acierto ≥ 85 % y separados al menos 3 meses, con preguntas que la persona no ha visto. Es la definición operativa del informe (`docs/investigacion.md`, §4, párrafo «Definición operativa de "nivel experto"»), con la aplicación como evaluador; el 85 % ocupa el lugar del percentil 80–90, y las dos cifras son extrapolación del autor. Los 3 meses cuentan solo entre los dos aprobados. Al conseguirlo, dice «Nivel experto según los exámenes finales de la app», con el aviso de que no da títulos (fila «Autonomía (06-12-2026)»).</li><li>La IA escribe preguntas propias, del nivel de unos exámenes de modelo, sin copiarlas, y cita esos modelos: primero los exámenes que la persona subió como material y, si no hay, exámenes oficiales de grandes universidades que busca en internet. Nadie revisa las preguntas antes (excepción a MATE-5). Cubre todos los objetivos y mezcla preguntas abiertas y cerradas en la proporción de sus modelos. Dura lo que duran los modelos o, si no se sabe, lo que la IA proponga según el número de preguntas; al acabarse el tiempo se entrega lo que haya.</li><li>Las cerradas se corrigen solas. Las abiertas las corrige la IA con la rúbrica, una respuesta de referencia y un ejemplo por nivel, escritos con el examen: corrige tres veces y se queda con la mediana. Si entre la nota más alta y la más baja hay más de un nivel de la rúbrica, la pregunta es «nota dudosa» y no cuenta para el 85 %. Enseña la justificación criterio a criterio y avisa de que la nota de la IA puede tener errores.</li><li>Solo aparece al dominar todos los objetivos. Si se suspende, devuelve a la práctica los objetivos fallados (su acierto en el examen, sin las notas dudosas, queda por debajo del 85 %), y el examen vuelve al dominarlos de nuevo, con preguntas nuevas.</li><li>Se registran la fecha, las preguntas, las respuestas, la nota de cada pasada, la mediana, las notas dudosas y el resultado. Ya no se registran evaluador, percentil ni si fue a ciegas. Cada nivel de la rúbrica lleva un descriptor, que se muestra junto al nivel.</li></ul> | `TARE`, `MAST`, `MATE` |
| Autonomía (06-12-2026) | <ul><li>La aplicación es autónoma: no incluye evaluaciones de expertos ni de otras personas. Es una caja de herramientas de aprendizaje validadas por la investigación, para ayudar a universitarios a sacarse la carrera, no un sustituto de ella: un arnés para que un modelo de IA pueda ayudar de verdad a los estudiantes a aprender.</li><li>Avisa de que no da títulos, al empezar y siempre en Ajustes (`specs-aviso-titulos`), y lo repite junto al nivel experto.</li><li>Los frenos se quedan como hoy: el diagnóstico obligatorio, el bucle semanal con su intención, no saltar ni dar por sabido un objetivo, y la confianza y la autoexplicación obligatorias. El «Examen final» es un freno más: solo aparece al dominar todos los objetivos.</li></ul> | `TARE`, `PANT` |
| Bucle semanal (etapa 2) | <ul><li>Se ejecuta en la primera sesión tras 7 días o más, sin bucles atrasados.</li><li>Paso 5: la persona escribe o confirma una intención «si X, entonces Y» y ve el recordatorio de no recortar sueño.</li></ul> | `BUCL` |
| Horas (quitada el 06-12-2026) | Quitada por decisión del dueño (06-12-2026, `docs/tickets/specs-quitar-hora.md`): ninguna regla de la aplicación usa las horas de práctica registradas. | — |
| Instrumentación (etapa 2) | Un CSV por tipo de evento, con columnas fijas: `respuestas`, `cambios_ayuda`, `objetivos_dominados`, `cambios_fase` y `evaluaciones_externas`. La columna `tras_ejemplo` de `respuestas` indica si la sesión mostró un ejemplo resuelto justo antes del ítem. | `INST` |
| Área `MATE` (20-10-2026) | Prefijo nuevo para el material del dominio y los borradores que redacta una IA (§17.6). | `features/` (fase specs) |
| Orden de la etapa 4 (20-10-2026; 31-10-2026; 15-11-2026) | Lo da el grafo de dependencias de los tickets de `docs/tickets/` (§6, «Tickets»): `make tickets` dice cuáles están listos. Las dependencias entre áreas, tras DIAG: RECU → MAST → MATE → PLAN → PANT. Desde PANT (comprobado el 15-11-2026 en `features/` y en los pasos): AYUD e INTE solo esperan a PANT; CALI espera a BUCL por una regla (CALI-2); BUCL no espera a TARE, e INST va la última. | Etapa 4 |
| Transferencia (hueco 3, 24-10-2026) | <ul><li>**Ítems reservados:** un ítem puede llevar `reservado: true`. La práctica, los repasos, el diagnóstico y el intento de exploración nunca lo presentan; si un ítem es a la vez reservado y `diagnostico`, gana lo reservado y no es un error de formato. Se presenta una sola vez (MAST-8.1, MAST-8.5).</li><li>**Para qué sirven:** para pasar a la fase avanzada y en las pruebas de retención. No cuentan para el dominio ni para saber si un objetivo tiene todos sus ítems con intento (MAST-8.2).</li><li>**Fase avanzada:** además del acierto en problemas intercalados, exige llegar a `umbral_transferencia` (0,85, extrapolación) en los problemas reservados de categorías con grupo, todos respondidos. Con menos de `minimo_problemas_reservados` (5, extrapolación; con el 85 %, hasta 6 problemas obligan a acertarlos todos), no se avanza y la aplicación dice que faltan casos nuevos (MAST-6.7 a MAST-6.11, MAST-6.14).</li><li>**Si falla la transferencia (25-10-2026):** cada reservado se presenta una sola vez, así que quien falla no puede mejorar con los mismos. Si no quedan reservados por responder, la aplicación avisa de que faltan casos nuevos y ofrece pedir más por `MATE`; el acierto se calcula sobre todos los reservados respondidos, los viejos y los nuevos (MAST-6.12, MAST-6.13). Pedir más reservados es una redacción como las demás: el borrador lleva solo ítems reservados, la petición incluye los enunciados de los ítems que ya tiene el objetivo para que el caso sea otro, y uno que no sea reservado se aparta (MATE-2.10, MATE-2.11).</li><li>**Reparto:** los problemas reservados de categorías con grupo entran en la mezcla de las sesiones intercaladas cuando todos los problemas no reservados del grupo ya tienen un intento intercalado, sin nada que los distinga (INTE-5). Los demás (hechos y problemas de categorías sin grupo) van a las pruebas de retención, a partes iguales entre las semanas configuradas y en el orden del contenido; si no sale exacto, las primeras pruebas llevan uno más (MAST-8.3). Fallar uno en una prueba de retención no quita el dominio (MAST-8.4).</li><li>**Cuándo se gasta (25-10-2026):** cuando se declara la confianza, que es cuando el intento está completo (CALI-1.1). Uno que se mostró y se abandonó antes sigue disponible y sin intento (MAST-8.6).</li><li>**Registro:** su respuesta va a `respuestas.csv` con el contexto «transferencia» (INST-1.3).</li><li>**Petición a la IA:** marca como reservado uno de cada cinco ítems de cada objetivo y al menos un problema de cada categoría con grupo (I9); si se le piden más, redacta solo reservados (I10).</li><li>**Quién marca (25-10-2026):** la IA pone `reservado` (MATE-2.8; un valor que no es verdadero ni falso aparta la pieza, MATE-2.9), porque es quien sabe de qué ítem es variante cada reservado. La persona lo ve en la revisión y lo pone o quita al corregir (MATE-4.12). La aplicación avisa si una categoría con grupo no tiene ningún problema reservado y si hay menos que el mínimo, a partir solo del contenido aprobado, que es el que usa `MAST` (MATE-3.6, MATE-3.7).</li><li>Que la transferencia se mida con ítems del propio contenido, y los umbrales, son decisiones del autor: el informe da la métrica sin cifra.</li></ul> | `MAST`, `INTE`, `INST`, `MATE`, formato del contenido |
| Área `PANT` (24-10-2026) | <ul><li>Prefijo nuevo, «servidor y pantallas», justo después de `PLAN` y antes de `AYUD`. Con ella termina el primer release.</li><li>Incluye `node:http` (`src/interfaz/servidor.ts`), la persistencia del estado (hoy los intentos solo viven en memoria), los adaptadores de `MATE` y las pantallas de `DIAG`, `RECU`, `MAST`, `MATE` y `PLAN`, además de Ajustes (tema y vibración, §17.1 y §17.4).</li><li>Desde `PANT`, cada área añade sus pantallas.</li><li>Su «Mecanismo» (§16) decide los puntos del §17.8 y cómo se prueban las pantallas, y quizá pida una dependencia nueva, que se presenta con su licencia y su tamaño.</li></ul> | `features/pantallas.feature`, `src/interfaz/`, `config/cerradas/PANT` |
| Borradores (20-10-2026; ejemplos, 24-10-2026) | <ul><li>Van en un fichero aparte, `contenido/borradores/<dominio>.json`, con el formato del contenido.</li><li>El motor solo lee `contenido/<dominio>.json`, así que un borrador nunca llega a una sesión.</li><li>Los ids no se repiten ni dentro del borrador ni entre los dos ficheros, sea cual sea el tipo de pieza: la revisión nombra cada pieza solo por su id (24-10-2026). En el contenido aprobado escrito a mano no se exige; sus piezas no llevan `fuente`, así que «Ver fuente» no se vuelve ambiguo.</li><li>Los ejemplos resueltos de un objetivo ya aprobado van en `ejemplos_resueltos` de la raíz, cada uno con su `objetivo`; los de un objetivo nuevo, dentro de él (etapa 3).</li></ul> | `MATE` |
| Campo `fuente` (20-10-2026; objetivos y categorías, 24-10-2026) | <ul><li>Opcional en objetivos, categorías, ítems, ejemplos resueltos y tareas. En un objetivo, cita de dónde sale su instrucción; en una categoría, dónde describe el material ese tipo de problema. Se conserva al aprobar, para que «Ver fuente» siga disponible.</li><li>Forma: `{documento, lugar, fragmento}`. `lugar` es la página, la diapositiva o el apartado, y `fragmento`, el texto citado tal cual.</li><li>El contenido escrito a mano no lo lleva.</li></ul> | Formato del contenido, `MATE` |
| Interfaz (20-10-2026; estilo y fuente, 05-12-2026) | Solo móvil; tema claro, oscuro o automático; Inter (el 20-10-2026 era Selawik); movimiento con muelles; vibración con interruptor; la web solo se abre en el propio PC, sin emparejamiento (§17.5). | `src/interfaz/` |
| Inicio de sesión de Claude Code (20-10-2026) | Botón en Ajustes. Corta a los 5 minutos y tiene «Cancelar». La aplicación nunca guarda, registra ni muestra credenciales (§17.6). | `MATE` |
| Diseño de módulos (20-10-2026) | <ul><li>Antes del código de cada fichero nuevo de `src/`: el comentario de su interfaz y sus firmas, y al menos otra interfaz radicalmente distinta (*A Philosophy of Software Design*; `docs/arnes.md`, §6).</li><li>`revisor-codigo` busca además las 14 señales de alarma de Ousterhout y anota la deuda de diseño del código de áreas anteriores.</li><li>Esa deuda vive en `docs/deuda-diseno.md`, que está en la lista blanca de CODEOWNERS: lo edita la conversación principal de la fase `impl`. Al abrir cada área, el dueño elige qué partidas se pagan: al menos una o una línea con el porqué. Se pagan antes que el área, en un cambio que solo refactoriza.</li><li>Desde el 28-11-2026, las partidas nuevas llevan el id `D-<ÁREA>-n`, numerado dentro del área que las anota, y git une el fichero con `merge=union` (§6). Las viejas (D2…D40) conservan su id.</li><li>ESLint prohíbe en `src/` una lista de nombres vagos (`id-denylist`).</li></ul> | Etapa 4, §7 y ESLint |
| Enrutador de modelos (24-10-2026, simplificado el 25-10-2026) | <ul><li>En la etapa 4, la conversación principal escribe los comentarios de interfaz y las firmas, y encarga los cuerpos y los tests unitarios al subagente `implementador`.</li><li>El implementador usa siempre Sonnet (`model: sonnet` en su cabecera); un hook le quita el modelo que pase Claude. Sin etiquetas `Tarea:` y `Ficheros:`, sin escalera de modelos y sin registro de encargos: ninguno de esos mecanismos tenía un dato que los justificara.</li><li>Los revisores usan siempre el modelo de su cabecera.</li></ul> | Etapa 4, §5 y §7 |
| Relevo obligatorio (25-10-2026; nota comprobada, 12-12-2026) | <ul><li>El umbral sigue en 120 k tokens (desde el 30-10-2026, 145 k; §5); no se compacta.</li><li>La nota (`reports/relevo.md`) lleva siete apartados —«Hecho», «Falta», «Paso siguiente», «Leer primero» (con rangos `fichero:líneas`), «Búsquedas», «Estado comprobado» (último commit, estado de `make check` y PR) y «No hace falta releer»— y la conversación nueva se fía de ella. El hook Stop rechaza el primer `[RELEVO]` con la nota incompleta; el segundo lo acepta y lo anota como incompleto.</li><li>Tras el primer `[RELEVO]` aceptado, la conversación ya no edita ficheros y `[RELEVO]` no deja parar otra vez: vuelven las reglas normales del hook Stop.</li><li>Datos: del 22 al 24-10, 23 de 43 conversaciones acabaron en relevo; el 11-12-2026, en los 12 relevos del orquestador la conversación nueva repitió git/PR (hasta 27 llamadas), `make` (hasta 10) y lecturas fuera de la nota (~28 M de tokens de arranque).</li></ul> | §5 |
| Ningún mecanismo sin un dato (25-10-2026) | No se añade un mecanismo al arnés sin un dato de los registros (`.claude/registro-*.jsonl`, `reports/`, transcripts) que muestre el problema que resuelve. | §1 (principio 7) y CLAUDE.md |
| Especificación de `MATE` (24-10-2026) | <ul><li>**Sin IA no hay borradores:** si no hay ninguna configurada, la aplicación no los redacta y dice que se configura en Ajustes; añadir material y revisar los borradores que ya hay siguen disponibles. El proveedor por defecto se decide en el Mecanismo.</li><li>**Citas:** «tal cual» quiere decir igual salvo los espacios. Cada tramo seguido de espacios, tabuladores y saltos de línea cuenta como uno solo; una palabra, una tilde, una mayúscula o un signo distintos dan «Cita no encontrada». La herramienta que saca el texto se decide en el Mecanismo.</li><li>**URL:** al añadirla se guarda una copia de la página; las citas y «Ver fuente» usan esa copia aunque la página cambie o desaparezca.</li><li>**Corregir:** la pieza corregida sigue pendiente en el borrador y sus marcas se vuelven a calcular. Una corrección que la deja sin el formato del contenido no se guarda.</li><li>**Formato:** las piezas que la IA entrega sin el formato del contenido no entran en el borrador; la aplicación dice cuántas ha apartado y qué les falta.</li><li>En una sesión, «Ver fuente» no aparece hasta que la persona responde; entonces aparece junto al feedback.</li></ul> | `MATE` |
| Texto de un PDF (24-10-2026, §17.8) | <ul><li>`pdftotext -raw -enc UTF-8 - -`, de Poppler: un programa del PC, como LibreOffice, no una dependencia de npm. Separa las páginas con `\f`. Con `-raw` no une la palabra partida con guion a final de línea (MATE-3.4); en su modo por defecto, sí.</li><li>La aplicación lo llama con `node:child_process`, sin puerto: `Dependencias` no crece sin tocar `tests/aceptacion/soporte/mundo.ts`, así que los escenarios usan el `pdftotext` de verdad. Si falta, el material que hay que leer como PDF se rechaza con `falta_poppler`.</li><li>El texto se saca una sola vez, al añadir el documento, y se guarda página a página. Las citas y «Ver fuente» leen ese texto, no el PDF.</li><li>Descartados: código propio (sería una librería de PDF en miniatura) y `pdfjs-dist` (una dependencia de varios MB que da trozos de texto con posiciones, sin saltos de línea).</li></ul> | `MATE` |
| Texto de una página web (etapa 3; 24-10-2026) | <ul><li>Con código propio, sin dependencias: se quitan `script` y `style`, las etiquetas de bloque pasan a saltos de línea y se decodifican las entidades. Se lee con el `charset` del `Content-Type` o, si no lo trae, en UTF-8.</li><li>Una URL es una sola página, con `lugar` `'página web'`. Si la URL sirve un PDF, se trata como un PDF; cualquier otro tipo se rechaza.</li></ul> | `MATE` |
| Proveedor de IA por defecto (24-10-2026, §17.8) | <ul><li>La suscripción de Claude Code, con `claude -p`: el PDF se le pasa por su ruta, solo con la herramienta `Read`, con `--json-schema` del formato del contenido y con `--no-session-persistence`.</li><li>No hay ninguna clave que guardar, y el inicio de sesión ya lo construye MATE-8. A cambio, depende de que la CLI esté instalada y con la sesión iniciada, y gasta del límite de la suscripción.</li><li>Para escribir un «Examen final» cuando la persona no ha subido exámenes (06-12-2026), la IA busca en internet exámenes oficiales de grandes universidades que le sirvan de modelo. Esa búsqueda necesita herramientas de red además de `Read`; cuáles lleva la llamada lo concreta el ticket que la implemente.</li><li>Descartados: la API de Claude (hay que guardar una clave y se paga por uso) y un modelo local (lee peor los PDF largos).</li></ul> | `MATE` |
| Material guardado (24-10-2026, §17.8) | <ul><li>En `material/<dominio>/`, en la carpeta de datos, junto a `contenido/`: `indice.json` (el material en el orden en que se añadió, con las rutas de sus ficheros), los originales, los PDF convertidos, las copias de las URL (`web-<n>.html`) y los textos (`<nombre>.texto.json`, una cadena por página).</li><li>Fuera de git: son documentos con derechos de autor y apuntes personales. Dónde está la carpeta de datos se decide con el servidor.</li><li>Un fichero con el mismo nombre que otro ya añadido lo sustituye: las citas apuntan al documento por su nombre.</li></ul> | `MATE` |
| Adaptadores de `MATE` (24-10-2026, §17.8) | <ul><li>Los hace `PANT`, el área que monta el servidor: `Ficheros` en disco, `soffice --headless --convert-to pdf`, `fetch`, `claude -p`, `claude auth login` y `claude auth status --json`, y `setTimeout`.</li><li>Hasta entonces serían código muerto: la única entrada de `knip` en `src/` es `src/interfaz/servidor.ts`, que aún no existe. `MATE` hace `src/dominio` y `src/aplicacion`, que es lo que comprueban los escenarios.</li></ul> | `MATE` y el área del servidor |
| Reglas de `MATE` que la feature no cubre (24-10-2026) | <ul><li>Una pieza que cuelga de un objetivo aún pendiente no se aprueba antes que él, porque el contenido aprobado quedaría con un objetivo que no existe: se rechaza con `objetivo_pendiente`. Igual con un ítem cuya categoría está pendiente: `categoria_pendiente`.</li><li>La petición a la IA lleva los objetivos aprobados, con su id y su instrucción, las categorías aprobadas, con su id, su descripción y su grupo, para que pueda colgar piezas de ellos, y las tareas aprobadas, con su id y su enunciado y en su orden, para que pueda decir dónde va cada tarea nueva.</li><li>Si la IA entrega un id que ya está en el contenido aprobado o en el borrador, la aplicación le da el siguiente libre con el mismo prefijo. Las piezas de la misma entrega que lo citan, como los ítems de un objetivo o de una categoría nuevos o una tarea cuyo `antes_de` es una tarea nueva, cambian con él: si no, dos redacciones que crean «O4» dejarían los ítems de la segunda colgando del O4 de la primera.</li><li>Una corrección que deja un id repetido, como un ejemplo de dentro de un objetivo con el id de otra pieza, se rechaza con `campo` `id`.</li><li>Una corrección que hace colgar un ítem de un objetivo que no está ni en el borrador ni en el aprobado se rechaza con `campo` `objetivo`: el ítem nunca se podría aprobar. Igual con una categoría que no está en ninguno de los dos: `campo` `categoria`.</li><li>Una tarea del borrador puede llevar `antes_de`, con el id de la tarea que va justo detrás, aprobada o del borrador (T4, §17.6); sin él, va al final, como antes. El campo es solo del borrador y no pasa al contenido. Al aprobarla, entra delante de la primera tarea aprobada que se encuentra siguiendo los `antes_de`: si el suyo apunta a una tarea pendiente, se sigue el de esa. Si la cadena se corta antes de llegar a una aprobada, o vuelve a una tarea por la que ya ha pasado, va al final. Así da igual en qué orden se aprueben, y no hace falta rechazar nada.</li><li>Al descartar una tarea, las que llevaban `antes_de` hacia ella pasan a llevar el suyo, o ninguno si ella no lo llevaba: siguen en el mismo sitio de la cadena. Un `antes_de` de la IA que no está ni en el aprobado ni en la entrega se quita. Una corrección con un `antes_de` así, o que apunta a la propia tarea, se rechaza con `campo` `antes_de`.</li><li>«Ver fuente» enseña la página donde está el fragmento y, solo si no aparece, la que dice `lugar`: la IA puede contar las páginas impresas, que en un libro no coinciden con las del PDF.</li></ul> | `MATE` |
| Petición a la IA de `MATE` (24-10-2026) | <ul><li>El texto vive en `config/peticion-ia.md`, con dueño (`.github/CODEOWNERS`): cambia en una conversación de especificación, en un PR con el visto bueno del dueño, y `revisor-evidencia` lo revisa.</li><li>La aplicación lo lee por `Dependencias` en cada redacción y lo manda tal cual, con el documento, los objetivos aprobados, las categorías aprobadas y las tareas aprobadas. Si falta, la redacción falla con un error claro.</li><li>Cada exigencia empieza por su id. Su origen está en el §17.6, no en el fichero.</li><li>Un test comprueba que el doble de `RedactorIa` recibe el texto sin cambios. Si la IA lo cumple lo juzga el dueño al revisar cada pieza.</li><li>Descartados: una constante en `src/`, que cambiaría en cualquier conversación de la etapa 4, y el adaptador, porque cada proveedor tendría su copia.</li></ul> | `MATE` |
| Categorías en el borrador (24-10-2026) | <ul><li>La IA redacta categorías como una pieza más del borrador: `{id, descripcion, grupo_parecidas?, fuente?}`, con sus marcas. En la revisión van en el grupo sin objetivo, con las tareas.</li><li>Sin ellas la IA no podría poner `categoria` con sentido, y un dominio hecho solo con borradores no llegaría al intercalado ni al paso a avanzado (MAST-6.2), que usan problemas de categorías intercalables.</li><li>El informe respalda el intercalado solo para discriminar categorías o problemas parecidos (§3); que juntar categorías que no se confunden reste es lectura del autor. Por eso la `descripcion` dice cómo reconocer la categoría y `grupo_parecidas` solo junta las que se confunden (C1 y C2, §17.6).</li></ul> | Formato del contenido, `MATE` |
| Comprobación y aprobación de los borradores (24-10-2026) | <ul><li>**Con reglas, sin IA:** las opciones repetidas son un error de formato (fila «Formato del contenido»); un ejemplo resuelto con menos de 2 pasos lleva la marca «Un solo paso»; `diagnostico` se pone a `false` en todo lo que entrega la IA.</li><li>La IA nunca marca `diagnostico`; lo marca el dueño al corregir. Con un solo documento la IA no sabe cuál es el núcleo conceptual del dominio, y un ítem trivial marcado haría que un novato diera el objetivo por dominado y empezara sin ejemplos resueltos.</li><li>**Solo el dueño, al leer cada pieza:** las demás exigencias del §17.6.</li><li>Se propusieron y no se adoptaron otras reglas: listas de palabras (elogios, autoexplicación), feedback igual a la respuesta, descriptores repetidos y grupos de una sola categoría.</li><li>Se quita «Aprobar las N sin marca». Que una pieza no tenga marca solo dice que su cita está en el documento, no que la pieza sea buena. Cada pieza se aprueba una a una; las marcas avisan, pero no impiden aprobar.</li></ul> | `MATE` |
| Cobertura del informe (24-10-2026) | <ul><li>`docs/cobertura-investigacion.md` tiene una fila por cada técnica del §3 del informe y por cada técnica, métrica e instrumento del §4. Cada fila dice qué regla de `features/` la cubre o por qué no.</li><li>Ninguna fila se queda sin decisión: está cubierta o por escribir, no se cubre por una decisión de este plan (deliberado o excluido), o espera a una decisión pendiente (la transferencia a casos nuevos y el feedback de la fase avanzada entre exámenes finales; hasta el 06-12-2026, entre evaluaciones externas).</li><li>Quien cambia una feature o el informe actualiza sus filas en la misma conversación, y `revisor-evidencia` comprueba la tabla (§7).</li><li>El fichero no está protegido. Las razones de «deliberado» y «excluido» viven en este plan, y el revisor comprueba que estén.</li></ul> | `features/` (fase specs) y `revisor-evidencia` |
| Lo que entra del informe (24-10-2026) | <ul><li>**Instrucción explícita** (§4, fase 1: «instrucción explícita» y «evitar: descubrimiento sin guía»): la primera sesión de un objetivo no dominado muestra su instrucción antes de cualquier ejemplo; en la fase novato, también antes de cualquier problema. No se repite en las sesiones siguientes y nunca se ve mientras se responde. Un objetivo dominado en el diagnóstico no la muestra. La regla es extrapolación: el §2.3 la apoya en Kirschner (2006), marcado (†), que no puede sostener una decisión central (§15.6).</li><li>**Fracaso productivo** (§3, §2.3 y §4, fase 2): en las fases intermedia y avanzada, nunca en la de novato, la primera sesión de un objetivo nuevo empieza con uno de sus problemas, sin instrucción ni ejemplo, y justo después viene siempre la instrucción. Ese intento no cuenta para el dominio («Acierto sin ayuda»). El informe lo condiciona al conocimiento previo («no con novatos sin conocimientos activables»); aquí la señal es la fase, porque en las fases intermedia y avanzada todos los objetivos anteriores están dominados. Son extrapolación esa señal, la fase avanzada (el informe lo pone en la intermedia), «un problema» en lugar de 15–30 minutos y aplicarlo a los objetivos que llegan con `MATE`.</li><li>**Prepreguntas** (01-11-2026; extrapolación, no está en el informe): en la fase intermedia, nunca en la de novato, la primera sesión de un objetivo nuevo pide unas pocas preguntas de opción múltiple (`numero_prepreguntas`) justo antes de la instrucción, tras el intento de exploración si lo hay. La evidencia es Soderstrom y Bjork (2023, Educational Psychology Review), de un solo curso universitario y no comprobada contra el artículo; el informe no trata la técnica. Son extrapolación pasarlo de clases a objetivos de una aplicación y limitarlo a la fase intermedia, que se aleja de los estudiantes nuevos del estudio. No cuentan como intento del ítem: ni para el dominio, ni para el ajuste semanal, ni para el paso 1 del bucle, ni para la calibración (AYUD-8).</li><li>**Autoexplicación** (§3: «prometedor», [verificar]; §4, fase 2): en las fases intermedia y avanzada, tras la instrucción de un objetivo nuevo se pide explicar el porqué con sus palabras. No se corrige ni cuenta para nada, y se registra (decisión del autor). Nunca va sobre un ejemplo resuelto (AYUD-3; Barbieri et al., 2023, §2.2). El sitio exacto y la fase avanzada son extrapolación.</li><li>**Intercalado de un objetivo nuevo** (§3: «después de un aprendizaje inicial por bloques»; §4, fase 1: «evitar el intercalado prematuro»): en la fase intermedia, los problemas de un objetivo aún no dominado se practican por bloques, y se intercalan cuando queda dominado.</li><li>**Orden de la sesión:** en la fase novato, la instrucción y luego los ejemplos y los problemas. En las otras, el problema de exploración, la instrucción con su autoexplicación, y luego los ejemplos y los problemas. La secuencia entera es extrapolación: el §4 avisa de que usar todas las técnicas juntas no suma necesariamente sus efectos, y el §6 trata la «Aditividad».</li><li>**Tareas** (§4, fase 3: «tareas representativas cada vez más difíciles» y «lectura y producción a nivel de investigación o práctica profesional»): las tareas del contenido van de menos a más difícil, y la fase avanzada las presenta en ese orden. Algunas parten de un texto profesional real (un artículo, un caso, un informe) que hay que leer para producir el resultado. Partir de un texto profesional es extrapolación.</li><li>**Diagramas** (codificación dual, §3: prometedor, sin metaanálisis verificado): el `diagrama` del objetivo y de cada ejemplo resuelto se muestra junto al texto, nunca según un «estilo» de la persona. Es extrapolación. El contenido escrito a mano usa el mismo campo, sin imágenes en fichero aparte.</li><li>Lo que se le pide a la IA de `MATE` para las tareas y los diagramas (dónde va cada tarea, las tareas a partir de un texto profesional y el campo `diagrama`) está en el §17.6.</li><li>Los ids, los nombres de los campos y cómo se registran la autoexplicación y el intento de exploración se concretan al escribir las reglas.</li></ul> | `AYUD`, `MAST`, `INTE`, `TARE`, `INST`, formato del contenido y `MATE` (fase specs) |
| Lo que no entra del informe (24-10-2026) | <ul><li>**Ejercicio agudo:** el §3 lo deja como «complemento, no estrategia central», con evidencia «prometedor / discutido», y el §2.1 dice que «no es un acelerador sustancial de la pericia». El §6 avisa del sesgo de publicación y la potencia baja de esos estudios. El §4 no lo pone en ninguna fase ni en el bucle, aunque el §3 lo da para todas las fases.</li><li>**Siesta corta tras sesiones densas:** el §3 la sugiere, pero el §4 solo pide «proteger el sueño», que ya cubre el recordatorio del bucle semanal. La siesta (Leong 2022, marcado (†), §15.6) es evidencia de laboratorio.</li><li>**Producir la respuesta en vez de reconocerla** (efecto de generación): lo decide «No se prefiere la respuesta escrita» (§17.6, I8). El §2.2 añade que su aplicación a materias complejas no está directamente probada.</li><li>**Pendiente del feedback de la fase avanzada entre exámenes finales** (hasta el 06-12-2026, entre evaluaciones externas)**:** la tutoría paso a paso (el §3 pide «tutoría inteligente paso a paso o mentor»; la IA generativa como tutor no se revisó, según el §6, y llevarla aquí es decisión del autor); el feedback de expertos o de resultados reales más allá del examen final; medir las tareas entre exámenes; la práctica centrada en los puntos débiles, y el análisis de errores.</li><li>**Transferencia a casos nuevos:** decidida el 24-10-2026, ver la fila «Transferencia».</li><li>Ya tenían su razón en este plan: el intervalo de repaso por horizonte (§15.5), las «tareas simples» del diagnóstico como ítems de tipo «problema» («Formato del contenido»), no estimar el tiempo (§15.4) y no exigir el formato de la evaluación final (§17.6, I7).</li></ul> | — |

---

## 1. Principios y cómo se hacen cumplir

| Principio | Mecanismo que lo vigila |
|---|---|
| 1. Nada que no esté en el informe; si falta algo, se para y se pregunta. | <ul><li>Cada Feature, Rule y Scenario lleva una etiqueta de procedencia, `@evidencia-<sección>` o `@extrapolacion`, y `cobertura-ids` comprueba que la sección existe en el informe.</li><li>El subagente `revisor-evidencia` revisa el contenido.</li><li>Para preguntar, Claude termina su mensaje con la marca `[DECISIÓN PENDIENTE]` (§5).</li></ul> |
| 2. Las extrapolaciones viven en `config/parametros/`, un fichero `<clave>.json` por parámetro, cada una con su valor, su sección, su nivel de evidencia y la marca `extrapolacion`. | <ul><li>`cobertura-ids` valida cada fichero.</li><li>ESLint prohíbe los números sueltos en `src/` (salvo 0 y 1) y obliga a leer los umbrales de los parámetros.</li><li>La carpeta tiene dueño: se edita en la fase `specs` y cambia con su visto bueno.</li></ul> |
| 3. No se implementa nada de la sección «Mitos» (§5 del informe). | `revisor-evidencia` tiene la lista de los 11 mitos, incluidas sus versiones disfrazadas, como las metas de horas o adaptar la enseñanza al «tipo de aprendiz». |
| 4. El progreso se mide solo por el rendimiento observado; la confianza declarada sirve solo para calibrar. | <ul><li>`revisor-evidencia`.</li><li>Escenarios negativos en la etapa 2: declarar mucha confianza no hace avanzar.</li></ul> |
| 5. La aplicación no inventa contenido del dominio. Lo aporta la persona: lo escribe ella o lo extrae una IA de su propio material, siempre citando de dónde sale, y nada entra en la práctica sin que la persona lo apruebe. | <ul><li>`revisor-evidencia` y `revisor-codigo`.</li><li>El dominio de prueba es ficticio y se carga como datos.</li><li>Los borradores viven en un fichero aparte y el motor solo lee el contenido aprobado.</li><li>La aplicación comprueba que cada cita aparece tal cual en su documento; si no, marca la pieza y no deja aprobarla en bloque.</li><li>Un escenario negativo de `MATE` comprueba que un borrador nunca aparece en una sesión.</li></ul> |
| 6. Las reglas se hacen cumplir con hooks, tests e integración continua. | <ul><li>Este documento.</li><li>La integración continua de GitHub (`.github/workflows/puerta.yml`) es obligatoria para fusionar en main (§14, decisión 16).</li></ul> |
| 7. No se añade un mecanismo al arnés sin un dato de los registros que muestre el problema. | <ul><li>CLAUDE.md.</li><li>Un cambio de arnés cita el dato (`.claude/registro-stop.jsonl`, `reports/`, transcripts) que la motiva; sin dato, para con `[DECISIÓN PENDIENTE]`.</li><li>Los registros son pocos a propósito: `registro-stop.jsonl` y `registro-contexto.jsonl`. El del enrutador se quitó el 25-10-2026 por falta de uso.</li></ul> |

---

## 2. Stack

He mantenido el stack por defecto que pediste, así que no hay desviaciones que justificar. Todas las versiones están fijadas de forma exacta (sin `^`) y `package-lock.json` va en el repositorio.

| Pieza | Elección | Por qué |
|---|---|---|
| Lenguaje | TypeScript 6.0.3 en modo estricto, ampliado: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noPropertyAccessFromIndexSignature`, `noUnused*`, etc. | Es lo que pediste. Las opciones extra cazan los errores típicos de quien empieza: índices que no existen o campos opcionales mal tratados. |
| Ejecución | Node 26 (tienes la 26.9.0), que ejecuta los `.ts` directamente (*type stripping*, con `erasableSyntaxOnly`). | Sin paso de compilación: lo que lees es lo que se ejecuta, y hay una herramienta menos que aprender. |
| Base de datos | **Propuesta:** `node:sqlite`, que viene con Node y no añade dependencias. | Antes de usarlo en la etapa 4 compruebo su nivel de estabilidad en Node 26. |
| Interfaz web local y app del móvil | La web del PC (para añadir y revisar material) sigue con `node:http` y HTML, CSS y JS sin framework y sin compilar (decidido el 05-12-2026 tras probar tres prototipos de la Sesión de práctica en tu móvil; datos y técnicas en `docs/areas/PANT/prototipo-interfaz.md`). El chat del tutor socrático se prueba antes con un prototipo pequeño sin framework; solo si no sirve se reabre si hace falta framework o compilación. **La app del móvil** (08-12-2026, ajustada el 11-12-2026) es React Native + Expo en `movil/`, con su propio `package.json` y su propio `node_modules` en cada carril, `@react-native-firebase` y un build de desarrollo, no Expo Go, que compila el dueño en su PC. Sus maquetas son pantallas Expo con datos de prueba, que se revisan en Expo web con `agent-browser` (§17.2.1) y en el móvil del dueño. La copia del progreso, el material aprobado y la cola de peticiones a la IA viven en Firebase Firestore (plan Spark, sin tarjeta, en la UE); un servicio del PC abre él la conexión, oye la cola y hace las peticiones con Claude Code y la suscripción del dueño: sin Tailscale Funnel, sin puertos abiertos y sin dirección pública. Los datos y los descartados (un servidor, los runners de GitHub, Supabase, Turso, Amplify) están en la decisión 4 del 11-12-2026 de `docs/tickets/specs-movil.md`. El servicio podrá pasar a un servidor sin tocar la app. | La web no añade dependencias, y no notaste diferencia entre sin framework, compilado con Vite y Preact. El chat es la única modalidad con varios turnos seguidos y respuestas que llegan poco a poco. La app nativa es el estándar para una app fluida y que practica sin conexión, y Firestore en Spark es gratis y no pide abrir el PC a internet. |
| Tests | Cucumber.js 13.3 (Gherkin en español), Vitest 5.0.5 y Stryker 10. | Es lo que pediste. |
| Sensores | ESLint 10.13 con typescript-eslint 8.71.2 (`strictTypeChecked`), jscpd 5.4.1, knip 6.42 y dependency-cruiser 18.6. | Es lo que pediste. |
| Formato | Prettier 3.9.10. | Lo usan el hook PostToolUse («formatea el fichero editado») y el paso `formato` de `make check` (§4). |
| Lectura de `.feature` | `@cucumber/gherkin` y `@cucumber/messages`, que ya venían con Cucumber. | Los usa el script de cobertura de IDs. Están declarados de forma explícita porque los scripts los importan directamente, y knip lo exige. |

Todas son dependencias de desarrollo. La aplicación todavía no tiene dependencias de ejecución.

---

## 3. Estructura del repositorio

```
config/
  parametros/<clave>.json  un parámetro por fichero: extrapolaciones y umbrales, con su sección del informe (con dueño, fase specs)
  cerradas/<ÁREA>        un fichero vacío por área cerrada, que la regresión de make check vigila (con dueño)
  en-rojo/<ID>           un fichero vacío por escenario que aún no pasa (sin dueño)
contenido/
  <dominio>.json         contenido aprobado: lo único que lee el motor
  borradores/            borradores de MATE pendientes de revisar, un fichero por dominio
docs/
  investigacion.md       la única fuente pedagógica (con dueño)
  arnes.md, arnes-verificacion.md   guía de ingeniería (con dueño)
  plan.md                este documento (con dueño)
  deuda-diseno.md        deuda de diseño pendiente, que se paga al abrir cada área (lista blanca; se edita en la fase impl)
  areas/                 archivo de cada área de la etapa 4: mecanismo, interfaces descartadas,
                         deuda pagada, mutación y bloqueos (plantilla.md; lista blanca)
  tickets/               el trabajo pendiente, un ticket por carril, con sus dependencias y su huella
                         (_plantilla.md; lista blanca; §6, «Tickets»)
features/                Gherkin en español (etapa 2; con dueño, fase specs)
src/
  dominio/               lógica pura: planificador, criterio de dominio, fases, ayuda, calibración
  aplicacion/            casos de uso; los steps de Cucumber solo hablan con esta capa
  infraestructura/       SQLite, reloj, ficheros; implementa las interfaces del dominio
  interfaz/              interfaz web local (punto de entrada: servidor.ts)
                         Dentro de cada una de las tres primeras hay una carpeta por área, con el código del
                         área en minúsculas (`src/aplicacion/mate/`), y `comun/` para lo que no es de ningún
                         área: la composición, los puertos, el estado y el resultado. Un fichero con la regla
                         de un área va a esa área aunque lo usen otras. Tocar un área es tocar su carpeta.
tests/
  aceptacion/            steps de Cucumber (etapa 3; lista blanca, fase aceptacion)
  unidad/                copia la estructura de src/ (tests/unidad/aplicacion/mate/); conviene que citen el @ID que cubren (lista blanca)
  arnes/                 tests del propio arnés (con dueño)
movil/                   la app del móvil (React Native + Expo), con su propio package.json y su node_modules en cada carril (§2, §17; lista blanca, salvo sus package.json, package-lock.json y *.config.*)
firebase/                las reglas de seguridad de Firestore (con dueño)
scripts/arnes/           scripts de make check y de la CI (con dueño)
.claude/
  settings.json          hooks de Claude Code, cargados desde la carpeta principal (§5)
  settings.local.json    fase y área de la carpeta principal, con su modelo y esfuerzo (make fase); en un carril,
                         solo el modelo y el esfuerzo (make abrir), porque la fase sale de su rama (fuera de git)
  hooks/                 código de los hooks
  agents/                subagentes revisor-evidencia, revisor-codigo e implementador
  registro-stop.jsonl    una línea por parada, por comprobación del push y por bloqueo del implementador, con
                         su carril; también dice si una conversación ya pasó el relevo (solo en la carpeta
                         principal; fuera de git)
  registro-contexto.jsonl   una línea por cada tramo de contexto avisado, con su carril (relevo; solo en la
                            carpeta principal; fuera de git)
.github/
  CODEOWNERS             qué rutas esperan al visto bueno del dueño y cuáles son la lista blanca (§6)
  workflows/puerta.yml   la CI: los checks rama, rutas y check (§14, decisión 16)
.vscode/
  tasks.json             tareas del dueño: fase, abrir y retirar un carril, y el tablero de tickets
  settings.json          muestra los carriles en el control de código fuente
reports/relevo.md        relevo pendiente del checkout (§5; fuera de git)
CLAUDE.md                reglas de trabajo de Claude (con dueño)
```

---

## 4. `make check`

Los pasos se ejecutan en este orden. La ejecución se para en el primero que falla y dice cuál ha sido («✗ Falla el paso…»).

| # | Paso (`npm run …`) | Herramienta | Falla si… | Umbral |
|---|---|---|---|---|
| 1 | `tipos` | `tsc --noEmit` | hay cualquier error de tipos | `strict` y las opciones del §2 |
| 2 | `lint` | ESLint, a través de `scripts/arnes/lint.ts`, que añade a cada error una pista de cómo arreglarlo | hay cualquier error | Ver la tabla de abajo |
| 3 | `formato` | `prettier --check .` | un fichero no tiene el formato de Prettier: el hook PostToolUse (§5) solo formatea lo que se edita con Edit, Write o MultiEdit, no lo que se escribe con Bash. Se arregla con `make formatear` | Fuera, lo de `.gitignore` y `.prettierignore` (`docs/`, `features/`…) |
| 4 | `duplicacion` | jscpd | hay cualquier bloque duplicado | Umbral 0; bloques de al menos 50 tokens y 5 líneas |
| 5 | `codigo-muerto` | knip | hay ficheros, exports o dependencias sin usar | — |
| 6 | `capas` | dependency-cruiser | se rompe una regla de capas (ver abajo) | — |
| 7 | `unidad` | Vitest con cobertura v8 (`vitest run --coverage`; `tests/unidad/` y `tests/arnes/`) | falla un test o un fichero de `src/dominio/` no llega al 100 % de cobertura | 100 % por fichero en `src/dominio/`; el resto de `src/` se mide sin umbral (informe en `reports/cobertura/`) |
| 8 | `tickets` | `scripts/arnes/tickets.ts comprobar` | un ticket de `docs/tickets/` está mal escrito, su área no tiene feature, una dependencia no existe, una duda no dice «Respuesta:» o hay un ciclo (§6, «Tickets») | — |
| 9 | `specs` | `scripts/arnes/cobertura-ids.ts --solo-specs` | `features/`, sus frases vagas o los parámetros no son válidos (§8) | — |
| 10 | `aceptacion` | Cucumber, en modo `strict` | un escenario falla, está pendiente o tiene pasos sin definir | Solo las áreas cerradas de `config/cerradas/` (regresión), no el área en curso de la conversación (§6) |
| 11 | `cobertura-ids` | `scripts/arnes/cobertura-ids.ts` | Ver el §8 | — |

Si existe `movil/package.json`, `make check` (no `check-specs` ni `check-aceptacion`) pasa además `movil-tipos` y `movil-unidad`, que ejecutan los scripts `tipos` y `test` de ese `package.json` (`scripts/arnes/comun/movil.ts`). Fallan si `movil/` no tiene `node_modules`: cada carril instala el suyo (§5). La CI instala aparte el de `movil/`, con su caché, y pasa lo mismo.

Los pasos que corren Cucumber (`aceptacion`, `aceptacion-area` y `estado-aceptacion`) los lanza el Makefile con `scripts/arnes/emulador.ts`, que los ejecuta dentro de `firebase emulators:exec --only firestore` y así fija `FIRESTORE_EMULATOR_HOST` para los escenarios de MOVI-1 (las reglas de seguridad de la nube). El emulador necesita Java: sin él, el paso falla diciendo qué falta, en vez de colgarse. El `.jar` lo baja el dueño una vez, con `npx firebase setup:emulators:firestore` desde la carpeta principal.

**Reglas de ESLint**

- **Límites:**
  - complejidad ciclomática de 10 por función;
  - 40 líneas por función (sin contar las líneas en blanco ni los comentarios);
  - 3 parámetros por función;
  - 3 niveles de anidamiento;
  - 300 líneas por fichero;
  - 3 callbacks anidados.
- **Reglas de tipos:** `strictTypeChecked` y `stylisticTypeChecked` de typescript-eslint.
- **Sin silenciar nada:**
  - no vale ningún `// eslint-disable` (`noInlineConfig`);
  - no valen los comentarios que apagan otras herramientas: `jscpd:ignore`, `stryker disable`, `istanbul ignore`, `c8 ignore`, `v8 ignore`, ni las etiquetas JSDoc `@public`, `@internal`, `@beta` y `@alpha`, que knip respeta;
  - no valen `@ts-ignore`, `@ts-expect-error` ni `@ts-nocheck`.
- **En `src/`:**
  - no se permiten números sueltos, salvo 0 y 1;
  - los umbrales pedagógicos se leen de `config/parametros/` y las constantes técnicas (los milisegundos de un día, por ejemplo) van en `src/dominio/comun/unidades.ts`;
  - no se permite `console`;
  - no se permiten los nombres vagos de una lista (`datos`, `info`, `aux`, `tmp`, `objeto`…); la regla compara el nombre exacto, y el resto los señala `revisor-codigo`.
- **En los tests:** no se permite saltarse tests (`.skip`, `.only`, `.todo`, `.fails`, `.skipIf`, `.runIf`), y un step de Cucumber no puede devolver `"pending"` ni `"skipped"`.

En `tests/` no se aplica el límite de longitud por función, porque un `describe` agrupa muchos casos.

**Reglas de capas (dependency-cruiser)**

- `src/dominio` no importa otras capas, ni módulos de Node, ni paquetes de npm.
- `src/aplicacion` no importa ni infraestructura ni interfaz.
- `src/infraestructura` no importa la interfaz.
- `src/` no importa tests, scripts, hooks ni dependencias de desarrollo.
- El arnés (`scripts/`, los hooks y `tests/arnes/`) no importa `src/`.
- Los steps de Cucumber solo importan `src/aplicacion`.
- `movil/` solo importa de `src/dominio/` y de `src/aplicacion/`, y nada de lo que alcance, por ahí o por sus propias importaciones, es un módulo de Node; nada de `src/`, `tests/`, `scripts/` ni los hooks importa de `movil/`. Sus imports rotos los encuentran los tipos de `movil/`.
- No se permiten dependencias circulares ni imports que no se puedan resolver.

**Variantes por fase**

| Objetivo | Fase | Pasos |
|---|---|---|
| `make check` | impl (por defecto) | Los 11 de la tabla |
| `make check-specs` | specs (etapa 2) | Del 1 al 9 |
| `make check-aceptacion` | aceptacion (etapa 3) | Del 1 al 9 y `estado-aceptacion` (los escenarios del área en curso deben fallar en rojo: ni pasar, ni quedar pendientes, ni tener pasos sin definir; los de las áreas cerradas deben seguir en verde) |
| `make check-implementador` | impl, la del subagente `implementador` (§7) | Del 1 al 8 salvo `codigo-muerto`: cuando devuelve su encargo, la aplicación aún no usa las funciones nuevas del dominio. El resto lo exige después el hook del push a la conversación principal |

Fuera de `make check` hay catorce objetivos más:

- `make mutacion` (§9);
- `make cerrar-area A=<ÁREA>` (§6): los pasos del 1 al 8, y la aceptación y la cobertura de los IDs con el área en curso incluida, que es lo último antes de cerrar el área;
- `make fase F=<fase> [A=<ÁREA>]` (§6), que es solo tuyo: fija la fase y el área de la carpeta principal; con `N=<carril>` se niega, porque un carril lleva las suyas en el nombre de su rama;
- `make abrir` y `make retirar` (§6), también solo tuyos: crean y borran un carril (un worktree con su rama);
- `make rama` (§6), que lanza la conversación de un carril cuando GitHub ha fusionado el PR de su rama: pasa el carril a su rama siguiente;
- `make bloqueos A=<ÁREA>` (§5), que resume las anotaciones de los hooks de un área (paradas, comprobaciones del push y bloqueos del implementador) para su archivo;
- `make tickets` y `make tablero` (§6, «Tickets»): los tickets de `docs/tickets/` con su estado, en texto y en una página web;
- `make juguete` (§6, «Carriles»): añade un área de juguete en un worktree temporal, pasa `make check` y enumera las ediciones que tuvo que hacer en ficheros existentes;
- `make orquestador [EN_SECO=1]`, `make orquestador-instalar` y `make parte [EN_SECO=1]` (§6, «El orquestador» y «La cola del dueño»): el primero lo lanza su servicio, que escribe el segundo; con `EN_SECO=1` dice qué lanzaría ahora, sin abrir nada, y con `PR=<n>`, qué haría con ese PR; el tercero da el parte del orquestador desde el último y lo guarda (con `EN_SECO=1`, no);
- `make formatear`: formatea con Prettier todo el repositorio, que es como se arregla el paso `formato`.

`make fase`, `make abrir`, `make retirar` y `make tablero` también se lanzan desde VS Code, con las tareas de `.vscode/tasks.json` (Ctrl+Shift+P → «Tasks: Run Task»).

---

## 5. Hooks de Claude Code

Están en `.claude/settings.json`:

```json
{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "bashOutputMaxChars": 8000,
  "permissions": {
    "deny": ["Artifact", "Workflow", "ScheduleWakeup", "ShareOnboardingGuide", "ReportFindings", "ListAgents"]
  },
  "hooks": {
    "SessionStart": [
      {
        "hooks": [{ "type": "command", "command": "node \"/home/florin/aprendizaje-experto/.claude/hooks/anunciar-fase.ts\"", "timeout": 30 }]
      }
    ],
    "PreToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit|NotebookEdit|Bash",
        "hooks": [{ "type": "command", "command": "node \"/home/florin/aprendizaje-experto/.claude/hooks/proteger-rutas.ts\"", "timeout": 30 }]
      },
      {
        "matcher": "Edit|Write|MultiEdit|NotebookEdit",
        "hooks": [{ "type": "command", "command": "node \"/home/florin/aprendizaje-experto/.claude/hooks/bloquear-tras-relevo.ts\"", "timeout": 30 }]
      },
      {
        "matcher": "Bash",
        "hooks": [{ "type": "command", "command": "node \"/home/florin/aprendizaje-experto/.claude/hooks/exigir-check-push.ts\"", "timeout": 600 }]
      },
      {
        "matcher": "Agent",
        "hooks": [{ "type": "command", "command": "node \"/home/florin/aprendizaje-experto/.claude/hooks/enrutar-modelo.ts\"", "timeout": 30 }]
      },
      {
        "matcher": "Read",
        "hooks": [{ "type": "command", "command": "node \"/home/florin/aprendizaje-experto/.claude/hooks/indice-markdown.ts\"", "timeout": 30 }]
      }
    ],
    "PostToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit",
        "hooks": [{ "type": "command", "command": "node \"/home/florin/aprendizaje-experto/.claude/hooks/formatear-y-lintear.ts\"", "timeout": 120 }]
      },
      {
        "matcher": "EnterWorktree",
        "hooks": [{ "type": "command", "command": "node \"/home/florin/aprendizaje-experto/.claude/hooks/anunciar-carril.ts\"", "timeout": 30 }]
      },
      {
        "matcher": "*",
        "hooks": [{ "type": "command", "command": "node \"/home/florin/aprendizaje-experto/.claude/hooks/vigilar-contexto.ts\"", "timeout": 30 }]
      }
    ],
    "Stop": [
      {
        "hooks": [{ "type": "command", "command": "node \"/home/florin/aprendizaje-experto/.claude/hooks/anotar-parada.ts\"", "timeout": 30 }]
      }
    ],
    "SubagentStop": [
      {
        "matcher": "implementador",
        "hooks": [{ "type": "command", "command": "node \"/home/florin/aprendizaje-experto/.claude/hooks/exigir-check-implementador.ts\"", "timeout": 600 }]
      }
    ],
    "ConfigChange": [
      {
        "matcher": "user_settings|project_settings|local_settings",
        "hooks": [{ "type": "command", "command": "node \"/home/florin/aprendizaje-experto/.claude/hooks/bloquear-config.ts\"", "timeout": 30 }]
      }
    ]
  }
}
```

`bashOutputMaxChars` no es un hook, pero va en el mismo fichero: limita a 8000 caracteres lo que Claude recibe de una orden de Bash (el valor por defecto es 30 000). Si una salida correcta es más larga, Claude Code la guarda en un fichero y Claude recibe un avance de unos 2000 caracteres y la ruta, para leer solo lo que necesite. Medido en 74 conversaciones (30-10-2026), las salidas correctas de entre 8000 y 30 000 caracteres le costaban a cada conversación unos 13 k tokens. Tiene un precio: si una orden falla y saca más de 8000 caracteres, Claude solo ve los primeros 8000, sin el final y sin aviso de recorte. Ve que ha fallado por el código de salida, pero no por qué, y tiene que repetirla con `tail`. En aquellas conversaciones no pasó nunca: ninguna de las 98 salidas fallidas llegaba a 8000 caracteres, porque Claude filtra `make check` con `tail`, `grep` o `head`, o lo manda a un fichero (73 de 74 veces). A los hooks que ejecutan make no les afecta: leen su salida ellos mismos. La variable `BASH_MAX_OUTPUT_LENGTH` no sirve para esto: solo cambia cuánto se relee del fichero de salida, no lo que llega en línea.

`permissions.deny` tampoco es un hook. Niega seis herramientas de Claude Code que el proyecto no usa: Artifact, Workflow, ScheduleWakeup, ShareOnboardingGuide, ReportFindings y ListAgents (cambio 5, dato D7: el contexto se llena pronto). Una herramienta negada no entra en la lista de herramientas, y con Artifact se va también un párrafo del system prompt. Medido con `claude -p` en un directorio vacío (sesión `87539ab7`), la primera llamada baja 17 165 tokens, y el margen hasta el relevo de 145 k pasa de unos 55 k a unos 72 k. En los 91 transcripts del proyecto (31-10-2026), Artifact se usó 4 veces, el 22-10, para leer el diseño `Revision.dc.html` de claude.ai; ScheduleWakeup, 2, para esperar a un subagente, que ya avisa al terminar; ListAgents, 1, y las otras tres, ninguna. Tiene un precio: un diseño de claude.ai tiene que entrar como fichero del repositorio, y el skill `/code-review` se queda sin ReportFindings, con el que da sus hallazgos. Las skills no se pueden sacar así: negarlas con `Skill(nombre)` no las quita de la lista que recibe Claude.

**De dónde se cargan los hooks** (29-11-2026; paso 5a del rediseño del arnés, Q26). Cada orden lleva la ruta absoluta de la carpeta principal, `/home/florin/aprendizaje-experto/.claude/hooks/`, en vez de `$CLAUDE_PROJECT_DIR`, que en una sesión abierta dentro de un carril es el carril. Hasta entonces cada carril ejecutaba su copia del arnés, la de la base de su rama, y un arreglo del arnés no llegaba a los carriles abiertos: el arnés viajaba en las mismas ramas que el producto (causa 4 de la auditoría del 28-11-2026), y 13 de los 52 PR fusionados con `--admin` hasta ese día tocaron el arnés. Ahora solo hay una copia en marcha, la de la carpeta principal tras su último `git pull`:

- **`RAIZ`** (`scripts/arnes/comun/raiz.ts`), en un hook, es la carpeta principal. Los registros (`.claude/registro-*.jsonl`) son los suyos, uno para todos los checkouts, y cada línea lleva el carril de la conversación.
- **El checkout de la conversación** sale del `cwd` de la entrada del hook (`checkoutDeLaEntrada`, en `scripts/arnes/comun/checkout.ts`): de él salen la fase, el área, los cambios del árbol de trabajo, el objetivo de make del push y el relevo. Una ruta relativa de la entrada se resuelve contra ese `cwd` (`rutaDeLaEntrada`), no contra `RAIZ`.
- **Prettier y ESLint** son los del `node_modules` de la carpeta principal, con la configuración del checkout del fichero editado.
- **Un carril `ARNES` no ejecuta sus hooks nuevos,** sino los de `main`, como todos. Un cambio de hook se prueba con `tests/arnes` (`tests/arnes/hooks.test.ts` ejecuta una copia de los hooks desde una carpeta principal temporal con el `cwd` de un carril) y con la CI, y llega a todas las conversaciones con la fusión y el `git pull` de la carpeta principal (§6, paso 6 de los carriles). Si llega roto, «Si un hook se rompe en `main`», al final de esta sección.

**Los hooks en una sesión sin nadie delante** (`claude -p`; medido el 13 y el 14-11-2026 con Claude Code 2.1.316, para la noche desatendida, hoy el orquestador de §6). Los hooks corren igual que en una conversación de VS Code, y el hook del push también: en el ticket `mast-prepreguntas` (PR #40) pasó `make check` antes del `git push`. Lo que cambia:

- **El registro de paradas era el del carril.** Una sesión lanzada dentro del carril anotaba en su `.claude/registro-stop.jsonl`, no en el de la carpeta principal, porque cargaba los hooks del carril. Desde el 29-11-2026 anota en el de la carpeta principal, como todas («De dónde se cargan los hooks», arriba).
- **El código de salida no dice nada.** Es 0 con Ctrl+C y también cuando el tope de espera mata a un subagente, y `result` es solo el último turno. Para saber cómo acabó hay que leer el stream (`--output-format stream-json --verbose`, que se escribe sobre la marcha), el registro de paradas y GitHub.
- **Tope de espera de 10 minutos.** A los 10 minutos exactos del último turno, `claude -p` mata lo que siga en segundo plano, aunque sea un subagente trabajando, y sale con 0 y `success`. Una parada `espera` del Stop puede acabar así. Se cambia con la variable `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS` (0 lo quita).
- **Un subagente no puede dejar un comando propio en segundo plano:** la conversación principal recibe un resultado «provisional» y el comando muere al salir.
- **El límite de uso se ve venir.** El stream trae eventos `rate_limit_event` con `status`, `utilization` y `resetsAt` de las ventanas de 5 horas y de 7 días. Sin red (medido el 14-11-2026 con una sesión de prueba): con la red cortada 60 s la sesión sigue sola, sin eventos de reintento, y sale con 0; con un corte de 600 s, tras 70 s de silencio y 10 eventos `system`/`api_retry`, a los 4 min 11 s sale con código 1, con `is_error: true` en el `result` (el `subtype` sigue en `success`) y un `assistant` con `api_error` `connection_failed`. Sin medir: qué sale cuando el límite se agota, y si `--resume` reanuda una sesión que acabó por un corte de red.
- **El coste del stream solo vale para los modelos que Claude Code reconoce** (`costBasis: list`), y el total de tokens bueno es el de `modelUsage` del evento `result`: los `output_tokens` de cada evento `assistant` son parciales.

El orquestador (§6, `scripts/arnes/orquestador/`) está hecho con estas medidas. Lanza cada sesión con `--output-format stream-json --verbose` y con `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0`, y guarda el stream sobre la marcha, cada evento con su hora. No mira el código de salida ni el `subtype`: decide con la última parada que el hook Stop anotó para esa sesión (`session_id`) en el registro de la carpeta principal, con el PR de la rama según GitHub y con `is_error` del evento `result`. Lo que sigue sin medir lo supone, y lo dice §11: que con el límite agotado el último `rate_limit_event` trae una ventana con `status: rejected`, y que `--resume` reanuda, tras el reinicio, la sesión que el límite cortó.

La primera pasada real (§6, 14-11-2026) midió una cosa más. La sesión terminó su turno con un comando en segundo plano que esperaba a que el PR dejara de estar abierto, y escribió un `result`. El proceso no salió. A los 33 segundos el comando terminó, despertó a la sesión y esta escribió un segundo `result` con el mismo `session_id`. El orquestador lee el último `result`, así que la espera no necesita ninguna regla.

### SessionStart: `anunciar-fase.ts`

Al empezar cada conversación (y al reanudarla, limpiarla o compactarla), dice en qué fase está el checkout de su directorio de trabajo, que es la carpeta principal salvo que la conversación se abra dentro de un carril:

- **A ti**, con un aviso de una línea: la fase con su modelo y su esfuerzo (§6), la comprobación que exigirá `git push`, el área en curso, las áreas cerradas y los checkouts (la carpeta principal y los carriles) que tienen un relevo pendiente. Así compruebas que la fase y el área que elegiste con `make fase` o `make abrir` han llegado a los hooks. Si la conversación usa otro modelo que el de la fase, el aviso lo dice y te recuerda `/model`; si Claude Code no envía el modelo, no hay aviso. En la carpeta principal añade los tickets listos para abrir (§6, «Tickets»), con lo último que se trajo de origin: no hace `git fetch`, para no depender de la red.
- **A Claude**, como contexto: además, para qué sirve la fase, de dónde sale (en la carpeta principal, de `make fase`, y le recuerda que al entrar en un carril valen la de su rama; en un carril, del nombre de su rama) y, si hay relevos pendientes, la ruta absoluta de cada `reports/relevo.md`: si sigue en ese carril, lo lee antes de nada y lo borra.

### PostToolUse en EnterWorktree: `anunciar-carril.ts`

Una conversación de carril empieza en la carpeta principal y entra en el carril con `EnterWorktree` (§6). Al entrar, este hook le dice lo mismo que el aviso de inicio, pero del carril: la fase, el área, el objetivo de make que exigirán `git push` y `gh pr create`, el modelo y el esfuerzo de la fase (con el `/model …` que los pone) y el relevo pendiente del carril, si lo hay. A Claude le añade:

- la lista blanca: las rutas de `.github/CODEOWNERS` sin dueño, las líneas de un solo campo, que se fusionan sin tu visto bueno; lo demás lo espera (§6);
- que los enlaces a ficheros van con la ruta absoluta del carril, porque VS Code los resuelve desde la carpeta principal;
- que los otros carriles se leen, pero no se escriben;
- si el carril tiene ticket (§6, «Tickets»), leído de su árbol de trabajo: el título, «Hecho cuando», «Leer primero», `toca` y los carriles abiertos con los que se solapa, sin `git fetch` ni `gh`.

### PreToolUse: `proteger-rutas.ts`

Solo frena lo destructivo (29-11-2026; paso 5b del rediseño del arnés, Q11): escribir en otro carril, en el `.git/` de un checkout o en `~/.claude/`, y los comandos que se salen del arnés. Leer otro carril se permite. Las rutas de cada fase («Rutas de cada fase», §6) no las mira: en Bash se le escapaban, porque solo las comprobaba en las herramientas de edición, y el job `rutas` de la CI las aplica a todo lo que cambia el PR. Hasta ese día las negaba también en Edit, Write, MultiEdit y NotebookEdit, y en Bash negaba cualquier comando que nombrara otro carril, aunque solo leyera. No hay medida propia del cambio: las negaciones de la guardia no se registran.

**En Edit, Write, MultiEdit y NotebookEdit,** resuelve la ruta real del fichero (siguiendo los enlaces simbólicos, también a directorios, y los `..`) y la bloquea si cae en:

- el `.git/` de cualquier checkout del repositorio;
- un carril que no es el checkout de la conversación (se compara con `path.relative`), también para el subagente implementador. El mensaje dice que leerlo sí se puede y que, si hace falta cambiar algo de allí, Claude pare con `[DECISIÓN PENDIENTE]`. La carpeta principal no se frena por ser otro checkout: `main` lo protege GitHub (§6), y lo que no pase por un PR no llega allí;
- `~/.claude/`, salvo la memoria de un proyecto y los planes del modo plan (`~/.claude/plans/`).

**En Bash,** no mira qué ficheros cambia el comando: lo que llegue a `main` pasa por la CI, que tiene el job `rutas`, y, fuera de la lista blanca, por tu revisión del PR. Solo bloquea el comando si:

- **Nombra `~/.claude/`** (como `~`, `$HOME`, `${HOME}` o la ruta absoluta), salvo `projects/` y `plans/`.
- **Nombra otro carril y no solo lee.** Lo nombra con su ruta absoluta o relativa a la carpeta que contiene la principal o al checkout de la conversación. Solo lee si cada una de sus órdenes (separadas por `;`, `&&`, `||`, `|`, `&` o un salto de línea) es `cat`, `head`, `tail`, `wc`, `ls`, `stat`, `du`, `realpath`, `readlink`, `pwd`, `cd`, `grep`, `diff` o `cmp`; `find` sin `-exec`, `-ok`, `-delete` ni `-fprint`; o `git`, con `-C <ruta>`, `--no-pager` o `-P` delante, y `log`, `show`, `diff`, `status`, `blame`, `grep`, `ls-files`, `ls-tree`, `cat-file`, `rev-parse`, `rev-list`, `shortlog` o `describe`, sin `--output`. Y no lleva `$( )`, comillas invertidas ni redirecciones de salida, salvo `2>&1` y `>/dev/null`. Se mira el comando entero, no solo la orden que nombra el carril: tras un `cd` al carril, una ruta relativa cae dentro de él. El mensaje dice qué comandos pasan.
- **Intenta saltarse el arnés:**
  - alterar el entorno: `env -i` y `env -u`, y, con la variable `CLAUDECODE`, `unset`, `export` (también `export -n`) y `declare`, con el nombre entre comillas o sin ellas; asignarla al principio de una orden (`CLAUDECODE=…`, también entre comillas), y borrarla o cambiarla desde un script, en el entorno o en una copia para un proceso hijo (`os.environ`, `process.env`, `delete`, `del`, `pop`, `unsetenv`, `putenv`, o como clave tras `{` o `,`: `{...process.env, CLAUDECODE: undefined}`). Nombrarla no la altera, y desde el 29-11-2026 pasa: un comentario, un texto que se escribe en un fichero, un `grep` que la busca o un script que la lee. Antes se negaba cualquier comando con la palabra, y ese día negó tres en el carril `arnes-fase-de-la-rama` (un heredoc, un script de Python que editaba este plan y un `echo` a la memoria), y ninguno alteraba el entorno. El mensaje dice qué formas se niegan;
  - `disableAllHooks`.
- **Instala o quita dependencias** (`npm|pnpm|yarn install/i/add/uninstall/update/link…`, y también `ci`, `clean-install`, `prune`, `dedupe` y `rebuild`, que rehacen o vacían el `node_modules`): los carriles comparten `node_modules`, así que lo que instale uno lo ven todos. Las dependencias cambian en un PR (`package-lock.json` tiene dueño) y, tras la fusión, haces tú `npm ci`. La excepción es `movil/`, la app del móvil, que tiene su propio `package.json` y su propio `node_modules` en cada carril (`make abrir` no lo enlaza): `npm install`, `npm ci` y sus variantes pasan con `--prefix movil` (o `-C movil`) o tras un `cd movil &&`, y siguen negadas en cualquier otro sitio (`scripts/arnes/comun/dependencias-npm.ts`). Con `pnpm` y `yarn` no hay excepción. Su `package.json` y su lock tienen dueño igual, así que el PR espera tu visto bueno.

En Bash ya no se niega nombrar `.git`: daba falsos positivos a los subagentes de búsqueda, y los hooks de git ya no forman parte del arnés.

### PreToolUse en Bash: `exigir-check-push.ts`

Es la puerta antes del PR. Si el comando contiene `git push` o `gh pr create`, ejecuta la comprobación de la fase (`check`, `check-specs` o `check-aceptacion`) en el checkout del directorio de trabajo de la conversación: la carpeta principal o el carril donde ha entrado. Si falla, niega el comando y le pasa a Claude el paso que falla y las últimas 150 líneas de la salida. Si pasa, ves el aviso «make check en verde (N s)». El tiempo máximo es de 600 s.

- **Ninguna marca lo salta,** ni `[DECISIÓN PENDIENTE]` ni `[RELEVO]`.
- **Si el propio hook falla,** niega el comando, como los demás.
- **Cada comprobación se anota** en `.claude/registro-stop.jsonl` (resultados `push-verde` y `push-bloqueo`), con el paso que falla y los milisegundos que ha tardado make.
- **El PR de un ticket nuevo no ejecuta make** (28-11-2026; Q10). Si el comando es una sola orden, `git push [-u] origin <rama>` o `gh pr create --head <rama>`, y esa rama solo añade ficheros `docs/tickets/*.md` a `origin/main` (`git diff --name-status origin/main...<rama>`), el hook mira que los tickets del commit de la rama estén bien escritos, con las reglas de `npm run tickets` y las áreas cerradas del `config/cerradas/` de la rama, en vez de la comprobación de la fase, que puede fallar con el trabajo a medias del carril (`pushDeTickets`, en `comun/exigir-check.ts`). Se anota `push-verde`, o `push-bloqueo` con el paso `tickets`, sin milisegundos: la mediana del push sigue siendo la de make. La receta, en el §6.
- **Mira el texto del comando** y comprueba el árbol de trabajo, no los commits que se suben, salvo en el PR de un ticket nuevo (límites en el §11).

Hasta el 31-10-2026 la comprobación la hacía el hook Stop al final de cada turno con cambios, y casi nunca llegaba a ejecutarse. En la evaluación de ese día, de 276 paradas en 94 conversaciones, `make` se ejecutó en 54 (24 en verde y 30 bloqueos), la última el 25-10-2026 a las 13:02. 140 pararon con `[DECISIÓN PENDIENTE]` y 82 con `[RELEVO]`, que se la saltaban; las paradas sin cambios no se anotaban, y el turno que hace commit para con el árbol limpio, así que tampoco comprobaba (dato D1). De los 30 bloqueos, 16 fueron de `aceptacion`, todos con la semántica de alcance anterior al 25-10-2026, 6 de `estado-aceptacion`, 3 de `integridad` (mecanismo ya retirado), 2 de `cobertura-ids`, 2 de `codigo-muerto`, 1 de `lint` y ninguno de `duplicacion` (D2). El push, en cambio, es el paso por el que el trabajo llega a un PR, pare como pare la conversación y esté o no commiteado.

### PreToolUse en Agent: `enrutar-modelo.ts`

Elige el modelo de cada subagente con una regla fija (`scripts/arnes/comun/enrutador.ts`), en vez de dejar que lo elija Claude:

- **`implementador`, `revisor-codigo` y `revisor-evidencia`:** les quita el modelo y el esfuerzo que pase Claude, para que valgan los de su cabecera (`.claude/agents/`): Sonnet para el implementador y los dos revisores. Un encargo al implementador fuera de la fase impl se bloquea.
- **Los demás subagentes,** si Claude no les da modelo: Haiku a los de búsqueda (`Explore` y `claude-code-guide`) y Sonnet al resto (`general-purpose`, `Plan`…). Así ningún subagente hereda Opus de la conversación sin que lo veas: el aviso dice qué modelo le ha tocado. Si Claude pasa un modelo, se respeta. Los forks (`subagent_type: "fork"`) siguen con el de la conversación, porque comparten su contexto.

Hasta el 25-10-2026 el implementador iba a Haiku o a Sonnet según los ficheros del encargo (líneas `Tarea:` y `Ficheros:`), con una escalera que subía de modelo al reencargar. Se quitó: el dato era de 15 encargos, 13 a Sonnet y 2 a Haiku.

### PreToolUse en Read: `indice-markdown.ts`

Un Markdown largo leído entero llena el contexto de golpe, y cada llamada siguiente lo vuelve a pagar. Si Claude intenta leer entero un `.md` del repositorio de más de 200 líneas (sin `limit`, o con uno mayor de 200), el hook bloquea la lectura y le devuelve el índice de encabezados con el rango de líneas de cada sección (`scripts/arnes/comun/indice-markdown.ts`). Con él, Claude busca con Grep o lee solo la sección que necesita, con `offset` y `limit`. Cubre `docs/plan.md`, `docs/investigacion.md`, `docs/arnes.md`, `docs/arnes-verificacion.md` y cualquier otro que crezca. Los encabezados dentro de un bloque de código no cuentan.

### PostToolUse: `formatear-y-lintear.ts`

Formatea con Prettier el fichero que se acaba de editar y le pasa ESLint. Si hay errores, se los devuelve a Claude con la pista de cómo arreglarlos. Lo que se escribe con Bash no pasa por aquí: el paso `formato` de `make check` (§4) lo frena.

### PostToolUse en todas las herramientas: `vigilar-contexto.ts` (relevo)

En cada llamada, el modelo vuelve a leer el contexto entero de la conversación, así que una conversación larga encarece cada paso. En vez de compactar, el trabajo se pasa a una conversación nueva (`scripts/arnes/comun/relevo.ts`):

1. Después de cada herramienta, el hook lee del transcript de Claude Code el tamaño del contexto de la última llamada: los tokens de entrada más los de la caché.
2. Al pasar de **145 k tokens**, te avisa a ti y le pide a Claude que acabe el paso en curso sin empezar otro, apunte el estado en `reports/relevo.md` de su checkout (fuera de git; el aviso le da la ruta absoluta) con siete apartados: «Hecho», «Falta», «Paso siguiente», «Leer primero» (en rangos `fichero:líneas` y no en ficheros enteros), «Búsquedas» (las ya hechas y lo que dieron), «Estado comprobado» (el último commit del carril, si `make check` pasó en verde y en qué commit, y el PR si lo hay) y «No hace falta releer» (lo ya leído que la conversación nueva puede dar por sabido). Después termina con `[RELEVO]`. Los rangos y las búsquedas le ahorran a la conversación nueva repetir la lectura (medido en 74 conversaciones el 30-10-2026: ~65 k tokens antes de la primera edición), y «Estado comprobado» y «No hace falta releer» evitan que vuelva a comprobar git, el PR o `make` (el 11-12-2026 los 12 relevos del orquestador gastaron ~28 M de tokens en arrancar). El aviso se repite cada 20 k tokens más.
3. Abres una conversación nueva. El aviso de inicio, o el del carril al entrar, te dice qué checkout tiene el relevo, y Claude lo lee, lo borra y se fía de la nota: no vuelve a pasar `make` ni a mirar git o el PR más allá de un `git status`, salvo que algo haya cambiado desde el commit de «Estado comprobado», ni lee ficheros fuera de «Leer primero» salvo que el paso lo pida.

El umbral tiene que quedar por debajo de la autocompactación: con la ventana de 200 k, Claude Code compacta hacia los 167 k, y una conversación compactada ya no llega al relevo. Medido en las 48 conversaciones que pasaron un relevo hasta el 30-10-2026, desde el umbral hasta el `[RELEVO]` se gastaron 10 k tokens de mediana, 22 k en 9 de cada 10 y 40 k como máximo. Con 145 k, 9 de cada 10 llegan al relevo antes de compactar (145 + 22 = 167 k). Hasta el 30-10-2026 el umbral era de 120 k.

El relevo es obligatorio. Cuando el hook Stop acepta el primer `[RELEVO]` de una conversación, lo anota en `.claude/registro-stop.jsonl` (resultado `relevo`) y desde entonces:

- **`bloquear-tras-relevo.ts`**, un hook PreToolUse sobre Edit, Write, MultiEdit y NotebookEdit, niega las ediciones de esa conversación y de sus subagentes (comparten `session_id`). Bash no se frena: lo que cambie no llega a `main` sin pasar por la CI y por tu revisión del PR.
- **El Stop ya no acepta `[RELEVO]`** en esa conversación: sus paradas siguientes se anotan como cualquier otra. Claude ya no puede arreglar nada: explica lo que falte y para, y lo arreglas en la conversación nueva.

Los subagentes no cuentan para el umbral: tienen su propio contexto. El último tramo avisado de cada conversación queda en `.claude/registro-contexto.jsonl` de la carpeta principal (fuera de git), con el carril de la conversación, para no repetir el aviso en cada herramienta.

### Stop: `anotar-parada.ts`

Anota cada parada de la conversación y comprueba la nota del relevo antes de aceptarlo. No ejecuta make (la comprobación de la fase la exige `exigir-check-push.ts` antes de subir el trabajo) y solo bloquea una vez si un `[RELEVO]` llega con `reports/relevo.md` incompleto (decisión del 12-12-2026, que sustituye al «nunca bloquea» anterior). Cada parada lleva los tokens de contexto de la última llamada, los mismos que lee el relevo, y el primero de estos resultados que se cumpla:

- **`decision`:** el último mensaje de Claude contiene `[DECISIÓN PENDIENTE]`. Ves el aviso «Claude ha parado con [DECISIÓN PENDIENTE]: espera tu decisión».
- **`espera`:** quedan subagentes trabajando en segundo plano, como el implementador. Ves el aviso «Claude espera a N subagente(s)». Claude Code despierta a Claude cuando terminan, y el hook se ejecuta de nuevo al parar.
- **`relevo-bloqueo` y `relevo`:** el último mensaje contiene `[RELEVO]`, el contexto pasa de 145 k tokens y la conversación no ha pasado ya un relevo. Antes de aceptarlo, el hook comprueba `reports/relevo.md`: que estén los siete apartados con contenido, al menos un rango `fichero:líneas` en «Leer primero» y que los commits de «Estado comprobado» existan en git. Si falta algo y es la primera vez, bloquea la parada (`relevo-bloqueo`) diciendo qué falta; a la segunda la acepta aunque siga incompleta (`relevo` con `notaIncompleta: true`), para no acercar la conversación a la autocompactación de los 167 k. Si la nota está completa, la acepta (`relevo`) y ves el aviso «Claude ha parado con [RELEVO]». Va después de la espera: con un subagente aún escribiendo, el relevo saldría a medias. Por debajo del umbral, o con un relevo ya pasado, la marca no cuenta y la parada se anota como cualquier otra.
- **`sin-cambios` o `con-cambios`:** cualquier otra parada, según el árbol de trabajo del checkout difiera o no del último commit.

El freno y el clasificador de errores del entorno se quitaron con la comprobación del Stop, el 31-10-2026. El freno, en el tercer bloqueo seguido del mismo paso, le pedía a Claude el mecanismo del fallo en una frase; saltó en una sola conversación (24-10-2026: 6 bloqueos de `aceptacion` en 4 minutos, y después de saltar en el 3.º hubo 3 más). El clasificador reconocía en la salida `EADDRINUSE`, `EACCES`, `ENOSPC` o «command not found» y le pedía que parara con `[DECISIÓN PENDIENTE]`; no aparece en ningún archivo de área (D3).

El registro es `.claude/registro-stop.jsonl` de la carpeta principal (fuera de git), uno solo para todos los checkouts. Lo escriben este hook, `exigir-check-push.ts` y el SubagentStop del implementador, y cada línea dice la conversación (`session_id`), el carril, la fase, el resultado, el paso que falla en los bloqueos, los tokens o los milisegundos, las áreas cerradas y el área en curso en ese momento. De ahí salen el relevo pasado y `make bloqueos A=<ÁREA>`, que resume las anotaciones de la fase impl con esa área en curso, de todas las conversaciones y todos los carriles:

- de qué carriles son;
- los push en verde, los bloqueos del push por paso y la mediana de lo que tarda la comprobación;
- los bloqueos del implementador por paso;
- cómo pararon las conversaciones;
- si el área tiene líneas anteriores al 31-10-2026, los verdes y los bloqueos de la comprobación que hacía el Stop.

`make bloqueos` lee el registro del checkout donde se ejecuta, así que se lanza desde la carpeta principal. Las líneas anteriores al área en curso, que solo copiaban las áreas fuera de alcance, se siguen leyendo.

### SubagentStop: `exigir-check-implementador.ts`

Solo para el subagente `implementador`. Ejecuta `make check-implementador` y, si falla, no le deja devolver el encargo y le pasa las últimas 150 líneas de la salida (`scripts/arnes/comun/exigir-check.ts`):

- Si su último mensaje contiene `[DECISIÓN PENDIENTE]`, lo devuelve sin comprobar, y decide la conversación principal.
- Bloquea una sola vez por encargo: le pide arreglar la causa y escribir en una frase el mecanismo del fallo. Si vuelve a intentar devolverlo y sigue en rojo, el hook lo deja salir (ves el aviso) y la conversación principal lo termina ella o lo reencarga. Que ya es el segundo intento lo dice Claude Code en el campo `stop_hook_active` de la entrada del hook, así que no hace falta leer el registro. Hasta el 25-10-2026 eran dos bloqueos, contados en `.claude/registro-enrutador.jsonl`.
- Cada bloqueo se anota en `.claude/registro-stop.jsonl` (resultado `implementador-bloqueo`), con el paso que falla.

### ConfigChange: `bloquear-config.ts`

Impide que se cambie la configuración de Claude Code (la del usuario, la del proyecto o la local) durante la conversación, para que nadie pueda desactivar los hooks en caliente. `make fase` también cambia la configuración local, pero los hooks leen la fase y el área del fichero en cada llamada (§6): una conversación ya abierta en la carpeta principal pasa a la fase nueva, y el modelo y el esfuerzo cambian en la próxima.

### Adaptador de `agy`: `.agents/hooks.json` y `scripts/arnes/agy/adaptador.ts`

Las sesiones de reserva con `agy` (§6, «El orquestador») corren bajo las mismas guardas mediante un único adaptador (`scripts/arnes/agy/adaptador.ts`, apuntando a la carpeta principal desde `.agents/hooks.json`). Traduce cada evento y herramienta de `agy` al formato de Claude Code (`traduccion.ts`), invoca los mismos hooks de `.claude/settings.json` y traduce su respuesta a JSON de `agy`, fallando cerrado en `PreToolUse`. Además niega las órdenes prohibidas con `agy` (`prohibidas.ts`: `gh pr merge`, `--admin`, aprobar PR, tocar rulesets y cambiar la cuenta de `gh`), lanza `ConfigChange` antes de editar `.agents/hooks.json` o `~/.gemini/`, mide el contexto del transcript de `agy` para el mismo relevo a los 145 k y añade una sola vez el aviso de vuelta de Claude si el orquestador dejó `reports/vuelve-claude` en el carril.

**Si un hook falla** por un error propio, lo trata como un bloqueo (código de salida 2); nunca deja pasar.

**Si un hook se rompe en `main`** (29-11-2026, Q26). Con el `git pull` de la carpeta principal llega a todas las conversaciones a la vez, también a la que lo escribió. Si niega por error, como un fallo de `proteger-rutas.ts`, que se trata como un bloqueo, ninguna conversación puede editar ni ejecutar Bash, y Claude no lo puede arreglar: solo escribir texto. No lo rodea. Te da este bloque, que revierte el último commit de `main` que tocó el arnés desde tu terminal, donde no corren los hooks de Claude Code; si sabe qué commit lo rompió, lo pone en vez del `git log`:

```sh
cd /home/florin/aprendizaje-experto
git fetch origin main
git worktree add -b impl/ARNES/arreglo-hook /home/florin/aprendizaje-experto-arreglo-hook origin/main
cd /home/florin/aprendizaje-experto-arreglo-hook
git revert --no-edit "$(git log -1 --format=%H origin/main -- .claude/ scripts/arnes/)"
git push -u origin HEAD
gh pr create --fill
gh pr checks --watch
gh pr merge --rebase --admin
cd /home/florin/aprendizaje-experto
git worktree remove /home/florin/aprendizaje-experto-arreglo-hook
git branch -D impl/ARNES/arreglo-hook
git pull --ff-only
```

No usa `make abrir` ni `make retirar`, porque sus scripts están en `scripts/arnes/` y pueden ser lo que se rompió. La rama `impl/ARNES/<carril>` pasa los jobs `rama` y `rutas` de la CI. Tras el `git pull`, las conversaciones vuelven a tener los hooks anteriores, y el arreglo de verdad va en un carril `ARNES`, con su test.

---

## 6. Visto bueno, fases y carriles

**Visto bueno** (`.github/CODEOWNERS`). Todo el repositorio tiene dueño (`* @floringugu`) salvo la **lista blanca**, las rutas que escriben las fases impl y aceptacion:

- `/src/`;
- `/tests/unidad/`;
- `/tests/aceptacion/`, desde el 28-11-2026 (ticket `arnes-lista-blanca`, decisión Q18 del rediseño del arnés);
- `/docs/areas/`;
- `/docs/tickets/`;
- `/docs/deuda-diseno.md`;
- `/movil/`, desde el 12-12-2026 (ticket `arnes-movil`): la app del móvil se hace con el método de siempre;
- `/config/en-rojo/`, desde el 28-11-2026 (ticket `arnes-alcance-ficheros`, Q13 y Q18): sacar un escenario del rojo, o ponerlo, no es un visto bueno. `config/cerradas/` sigue con dueño, porque cerrar un área sí lo es.

Dentro de ellas vuelve a tener dueño la configuración: `package.json`, `package-lock.json`, `tsconfig*.json`, `.prettierrc*`, `*.config.*` y `.npmrc`, también en `movil/`. `/firebase/` (las reglas de seguridad de Firestore) tiene dueño. En CODEOWNERS gana la última línea que coincide.

Así tu visto bueno queda en dos momentos por área, la spec (`features/` y la configuración de specs) y su cierre (`config/cerradas/`), y en el arnés, que sigue esperando tu fusión. Los steps de aceptación entran solos con la CI en verde: el 28-11-2026, `tests/aceptacion/` aparecía en 14 de los 52 PR fusionados con `--admin`, y 8 de ellos (15, 21, 24, 28, 49, 51, 54 y 70) no tocaban nada más fuera de la lista blanca. Ninguno de los 62 PR fusionados a `main` tenía una reseña APPROVED: esas fusiones eran un paso a mano, no una revisión registrada.

`main` lo protegen dos rulesets de GitHub:

- **«main: CI»,** sin bypass para nadie: no se borra ni se reescribe `main`, la historia es lineal, todo entra por un PR que se fusiona con rebase (0 aprobaciones), y los checks `rama`, `rutas` y `check` de la CI (§14, fila 16) tienen que estar en verde. No se exige la rama al día con `main`.
- **«main: visto bueno»,** con la revisión del code owner obligatoria. Su bypass es tuyo, como administrador, y solo en un PR.

Así, un PR que solo toca la lista blanca se fusiona solo cuando pasa la CI: Claude lo deja con auto-merge. Uno que toca una ruta con dueño espera, y Claude no le activa el auto-merge. El PR #1 se fusionó el 30-10-2026 sin tu visto bueno (dato D5: `mergedBy` `floringugu`, sin ninguna revisión), porque entonces `gh` usaba tu cuenta de administrador y su bypass del ruleset fusionó el PR. Desde el 31-10-2026 `gh` usa la cuenta `floringugu757-lgtm`, con permiso `write` y sin admin: no está en el bypass, y GitHub le niega `gh pr merge --admin` y los cambios en los rulesets y los ajustes del repositorio. Lo revisas y lo fusionas tú con bypass, con la casilla «bypass rules» de la web o con `gh pr merge <n> --rebase --admin`. Una CI en rojo no se fusiona ni con bypass. Aprobar un PR sigue prohibido por `CLAUDE.md` (§11).

**Fases.** Las eliges tú antes de abrir la conversación; Claude no puede cambiarlas:

1. En VS Code, Ctrl+Shift+P → «Tasks: Run Task» → «Arnés: fase de la próxima conversación», y eliges la fase y el área de la carpeta principal. Desde un terminal es lo mismo: `make fase F=specs`, o `make fase F=impl A=MATE`. La fase `aceptacion` exige un área; el área tiene que tener su feature, o ser `ARNES` en impl, y no estar cerrada. `make fase` se niega si lo lanza Claude (variable `CLAUDECODE` o sin terminal) y con `N=<carril>`: un carril lleva la fase y el área en el nombre de su rama (`<fase>/<ÁREA>/<carril>`), que eliges al abrirlo con `make abrir` o que salen de su ticket. Para cambiarlas, lo retiras y abres otro («Carriles», paso 8).
2. La fase de la carpeta principal se guarda en su `.claude/settings.local.json` (`env.ARNES_FASE`), que está fuera de git, y el área en curso, en `env.ARNES_AREA`. Los hooks las leen del fichero en cada llamada (`faseYAreaDelCheckout` en `scripts/arnes/comun/checkout.ts`). En un checkout cuya rama sigue el formato de los carriles, las sacan del nombre de la rama, como la CI, aunque el fichero diga otra cosa (Q12, 29-11-2026). Antes un carril tenía las dos fuentes, y el 28-11-2026, en la conversación del carril `arnes-medir`, el aviso de inicio dijo impl/MATE, la fase de la carpeta principal, y `anunciar-carril.ts` dijo impl/PLAN, la de la rama. Con la fase se guardan el modelo y el esfuerzo con que empieza la conversación (`model` y `effortLevel`): Sonnet con esfuerzo `high` en specs y aceptacion, que escriben specs y steps, y Opus con esfuerzo `xhigh` en impl, donde están el «Mecanismo» y el diseño (`MODELO_POR_FASE` en `scripts/arnes/comun/fases.ts`). `make abrir` solo escribe esos dos en el `.claude/settings.local.json` del carril, para las conversaciones que empiezan en él. Puedes cambiarlos durante la conversación con `/model` y `/effort`.
3. Abres una conversación nueva de Claude Code. El aviso de `anunciar-fase.ts` (o el de `anunciar-carril.ts`, al entrar en un carril) te confirma la fase. Si la conversación empieza en la carpeta principal y entra en un carril, valen la fase y el área del carril, y los dos avisos lo dicen. Una conversación ya abierta en la carpeta principal pasa a la fase nueva, porque los hooks la leen en cada llamada; el modelo y el esfuerzo cambian en la próxima.

| Fase | Comprobación antes del push |
|---|---|
| impl (por defecto) | `make check` |
| specs | `make check-specs` |
| aceptacion | `make check-aceptacion` |

En la CI, la fase sale del nombre de la rama, y el job `check` ejecuta su objetivo además de `make check`.

**Rutas de cada fase** (`scripts/arnes/rutas-fase.ts`). Cada fase escribe lo suyo y no toca lo que escriben las otras:

| Fase | No puede tocar |
|---|---|
| impl | `features/`, `tests/aceptacion/`, `config/parametros/` y `config/peticion-ia.md`. En el alcance, solo puede crear ficheros en `config/cerradas/`, al cerrar un área, y borrarlos en `config/en-rojo/`, al sacar un escenario del rojo |
| aceptacion | `features/`, `config/parametros/` y `config/peticion-ia.md` |
| specs | `src/`, `tests/unidad/` y `tests/aceptacion/` |
| impl con el área `ARNES` | `features/`. `config/cerradas/` y `config/en-rojo/` los puede cambiar como quiera |

Hasta el 31-10-2026 nada lo impedía (dato D4): ni la guardia ni la CI frenaban que impl editara la spec o los steps, CODEOWNERS tampoco, porque no revisas esos diffs, y la regla de mezcla (§10, retirada) miraba cada commit por separado, así que dos commits en el mismo PR la esquivaban. En los transcripts no hubo ningún caso: ninguna de 64 conversaciones impl editó esas rutas. La tabla la aplica una capa, y en la conversación la regla de `CLAUDE.md`:

- **En la conversación,** nada la niega desde el 29-11-2026 (paso 5b del rediseño del arnés, Q11). Hasta entonces `proteger-rutas.ts` (§5) negaba Edit, Write, MultiEdit y NotebookEdit sobre esas rutas, pero no Bash, así que la regla nunca fue completa en la conversación.
- **En el PR,** el job `rutas` de la CI saca la fase y el área del nombre de la rama (`<fase>/<ÁREA>/<carril>`) y aplica la tabla a los ficheros que cambia el PR desde el punto en que su rama sale de `main` (`git merge-base`; un renombrado cuenta por sus dos rutas). En impl mira qué hace con cada fichero de `config/cerradas/` y `config/en-rojo/` (la letra de `git diff --name-status`): crear en la primera y borrar en la segunda; cualquier otro cambio falla. Ejecuta el script de la base, copiado fuera del checkout, para que un PR no pueda relajarlo; el script solo importa módulos de Node.

Además, specs escribe rutas con dueño, así que sus PR siempre te esperan. Los de aceptacion y los de `ARNES` también, salvo si solo tocan la lista blanca.

**Área en curso y áreas cerradas.** Lo que se comprueba depende de ellas, no de una lista de áreas pendientes:

- **Cerradas** (un fichero por área en `config/cerradas/`, §8): su aceptación debe seguir en verde. Es la regresión.
- **Pendientes de un área cerrada** (02-11-2026): un área cerrada se cambia sin reabrirla. Sigue en `config/cerradas/`, y specs crea un fichero en `config/en-rojo/` por cada escenario que le añade o le cambia (§8). Son una mini área: pasan por specs, aceptación e impl, y la regresión y la tabla de cobertura se los saltan, salvo donde el área es la en curso, hasta que impl borra sus ficheros y pasa `make cerrar-area A=<ÁREA>`. `make abrir` y `make fase` dejan entrar en un área cerrada a specs siempre, y a aceptacion e impl solo si tiene pendientes. Cada área tiene una sola mini área a la vez, porque `estado-aceptacion` exige que fallen todos sus escenarios en rojo. Un ticket specs que cambia varias áreas crea los ficheros de los IDs de cada una y crea un ticket de aceptación y otro de impl por área.
- **En curso** (`ARNES_AREA`): la de la conversación. En la fase `impl`, `make check` no le exige la aceptación, porque mientras se implementa está a medias; `make cerrar-area A=<ÁREA>` sí, y es lo último que se ejecuta al cerrarla. En la fase `aceptacion`, `estado-aceptacion` le exige rojo, y verde a las cerradas.
- El resto de las áreas no se comprueba. Cuando una área se cierra, Claude crea `config/cerradas/<ÁREA>` en el PR del cierre, que espera a tu visto bueno.
- **El área del arnés, `ARNES`** (28-11-2026): la de los carriles que cambian el arnés (`scripts/`, `.claude/`, la CI y sus documentos). No tiene feature ni escenarios, así que solo vale en la fase impl, nunca se cierra y no sirve de dependencia en un ticket (`problemaDeAreaEnFase` en `scripts/arnes/comun/alcance.ts`, con `AREA_DEL_ARNES` de `scripts/arnes/rutas-fase.ts`). `make abrir`, `make fase`, el job `rama` de la CI y `make tickets` la aceptan en impl, y `make check` no le pide nada propio, porque no comprueba el área en curso. Sus rutas (respuesta a la duda de `arnes-area`, 28-11-2026): todo salvo `features/` (tabla de arriba). Así caben en impl los pasos del rediseño que reestructuran el alcance (`config/cerradas/` y `config/en-rojo/`) y `config/parametros/` y lo que los lee, también `tests/aceptacion/`. A cambio, su push exige `make check` completo, que es el objetivo de impl, y lo que tiene dueño en CODEOWNERS espera tu visto bueno (Q18). La regla está en `rutas-fase.ts`, así que la aplica el job `rutas`; como ese job ejecuta el script de la base, vale desde el PR siguiente al que la trajo. Hasta entonces, los tickets del arnés iban en impl/PLAN, el área del planificador; los de specs y aceptación del arnés siguen en un área con features. Un carril `ARNES` carga los hooks de la carpeta principal, como todos, y no los suyos (§5, «De dónde se cargan los hooks»; Q26).

**Carriles: un carril = un worktree = una fase y un área.** Para trabajar en varias áreas a la vez, cada línea de trabajo tiene su carril: un directorio hermano de la carpeta principal, con su rama, que lleva en el nombre su fase y su área, y sus propios ajustes locales. El flujo:

1. **Abrir.** `make abrir N=<carril> F=<fase> A=<ÁREA>`, solo tú y desde cualquier checkout. El área es obligatoria. Si el carril tiene ticket, basta `make abrir N=<carril>`: la fase y el área salen del ticket, y se niega si no está listo («Tickets», abajo). Hace `git fetch`, crea `../<carpeta principal>-<carril>` con la rama `<fase>/<ÁREA>/<carril>` sacada de `origin/main`, enlaza su `node_modules` al de la carpeta principal y fija el modelo y el esfuerzo de la fase en sus ajustes locales, sin permisos: la fase y el área salen del nombre de la rama. Imprime «Entra en el carril <carril>.» y no abre ninguna ventana.
2. **Entrar.** En una conversación nueva de la ventana principal pegas esa frase. Claude llama a `EnterWorktree` con la ruta del carril, y `anunciar-carril.ts` (§5) le dice la fase, el área, la lista blanca, el relevo pendiente, el modelo y, si lo hay, el ticket.
3. **Trabajar.** Antes de `git push` y `gh pr create`, el hook del push ejecuta en el carril el objetivo de su fase. La guardia niega escribir en otros carriles, con las herramientas de edición o con un Bash que no solo lee (§5); leerlos se puede, y la carpeta principal no se frena. Las rutas de otra fase las niega el job `rutas` de la CI.
4. **Terminar.** Claude hace los commits y después `git push -u origin HEAD` y `gh pr create --fill`. Después, `gh pr merge --auto --rebase` solo si el PR toca únicamente la lista blanca (lo mira con `gh pr diff --name-only`), y `gh pr checks --watch`. Una sesión del orquestador no la activa en el PR del carril: la activa él cuando ve sus revisores y, si toca pantallas, sus capturas («El orquestador», «La revisión»). Nunca hace push a mitad de la conversación, salvo el PR de un ticket nuevo («Tickets», abajo), al que sí activa la fusión automática él mismo. Si hay relevo, lo escribe en `<carril>/reports/relevo.md` y termina con `[RELEVO]`.
5. **Fusión.** El PR de la lista blanca se fusiona solo; el resto lo fusionas tú con bypass.
6. **Después de cada fusión,** tú: `git pull --ff-only` en la carpeta principal, y `npm ci` si cambió `package-lock.json`. Así llegan los hooks nuevos a todas las conversaciones, que los cargan de la carpeta principal (§5).
7. **Conversación siguiente del carril.** Si el PR está fusionado, Claude ejecuta `make rama`, que pasa el carril a la rama `<fase>/<ÁREA>/<carril>-2` (y después `-3`…) sacada de `origin/main`. Si no lo está, sigue en la misma rama.
8. **Cambiar de fase o de área:** un carril no cambia, porque las lleva en el nombre de sus ramas. Lo retiras (paso 9) y abres otro con las nuevas (paso 1). `make fase N=<carril>` se niega y te lo dice.
9. **Retirar,** al acabar la línea de trabajo: `make retirar N=<carril>`. Borra el worktree y todas las ramas locales del carril (`git branch -D`).

`make retirar` se niega si el carril tiene un relevo pendiente, cambios sin commitear o una rama sin fusionar. Una rama cuenta como fusionada si, tras `git fetch`, cada uno de sus commits tiene entre los de `origin/main` que la rama no tiene otro con el mismo cambio: las mismas líneas quitadas y añadidas, comparadas sin contexto (`git patch-id` sobre el diff con `-U0`). El rebase de GitHub crea SHAs nuevos, así que no sirve `git merge-base --is-ancestor`; y cuando antes entra otro PR que toca las líneas de al lado, cambia también el contexto del parche, así que tampoco sirve `git cherry`, que lo compara con contexto (14-11-2026: `make retirar N=mast-pasos-prepreguntas` se negó con su commit ya en `main`).

`make abrir`, `make retirar`, `make fase` y `make tablero` también se lanzan desde VS Code, con las tareas de `.vscode/tasks.json`. `make rama` no es solo tuyo: lo lanza la conversación del carril.

**`make juguete`: antes de abrir varios carriles de la misma fase** (29-11-2026; paso 4f del rediseño del arnés, Q17 y Q28). Mide cuánto chocarían dos áreas nuevas abiertas a la vez. En un worktree temporal desde `origin/main` añade un área de juguete, JUGU, con sus ficheros nuevos y las líneas que aún tiene que añadir en ficheros existentes (la receta, en `scripts/arnes/comun/juguete.ts`). Pasa allí `make check`, enumera esas ediciones por fichero y por tipo y borra el worktree, pase lo que pase (`scripts/arnes/comun/area-de-prueba.ts`). Los tipos (`scripts/arnes/comun/ediciones.ts`) son tres: 1, una línea en una lista ordenada; 2, una edición de estructura; 3, prosa o una tabla de docs.

- Acaba con ✓ si `make check` está en verde y las ediciones son de tipo 1, en cualquier número, o de tipo 3 en un fichero que git une (`merge=union`, «Tickets», abajo). Si no, acaba con ✗ y código 1.
- El criterio lo fijaste con la primera medida (respuesta a la duda de `arnes-area-juguete`, 29-11-2026). Dos áreas chocan en una lista ordenada solo si sus nombres quedan seguidos, tenga el fichero una línea de cada una o varias.
- La primera medida (29-11-2026, unos 20 s): 4 ficheros existentes y 9 ediciones, ninguna de tipo 2. Son `src/aplicacion/comun/aplicacion.ts`, con 4 de tipo 1; `src/aplicacion/comun/estado-partes.ts`, con 1; `tests/aceptacion/soporte/mundo.ts`, con 2, y `docs/deuda-diseno.md`, con 2 de tipo 3. A mano, el 28-11-2026, eran 6 ficheros, 4 de ellos con ediciones de tipo 2. Con esta medida, el paso 4 del rediseño está hecho.
- GitHub no aplica la unión (§11): de dos PR que añaden partidas a la deuda, el segundo pide un rebase en su carril.
- No está en la CI, porque tarda lo que `make check`. A cambio, `tests/arnes/juguete.test.ts` mira en cada `make check` que la receta aún encaja en el checkout.

**Tickets** (`docs/tickets/<id>.md`, 31-10-2026). Son opcionales. Un ticket es el trabajo de un carril: su `<id>` es el nombre del carril, y lleva una fase y un área. Hay un fichero por ticket, para que dos carriles no choquen al crearlos; los que empiezan por `_`, como `_plantilla.md`, no son tickets. El frontmatter (`scripts/arnes/comun/tickets.ts`, con un parser propio de `clave: valor` y listas `[a, b]`):

- `fase` y `area`;
- `depende`: un id en minúsculas es un ticket, cumplido cuando tiene `estado: hecho` en `origin/main`; un área en mayúsculas, cumplida cuando tiene su fichero en `config/cerradas/` de `origin/main` y no tiene pendientes («Área en curso y áreas cerradas», arriba). Así, las dependencias entre áreas no se rompen cuando un ticket grueso se divide;
- `toca`: la huella prevista, con rutas, carpetas (acaban en `/`) y patrones con `*`. Avisa de los solapes, no los prohíbe;
- `estado`: `abierto`, `hecho` o `descartado`. Es lo único de estado que se escribe a mano.

El cuerpo empieza por el título (`# …`) y lleva «Qué», «Hecho cuando» y «Leer primero». El resto del estado no se guarda: lo calcula `scripts/arnes/comun/estado-tickets.ts` con los tickets, las áreas cerradas y sus pendientes de `origin/main`, los carriles abiertos (`git worktree list`), lo que ha commiteado cada uno sin fusionar y los PR abiertos (`gh pr list`; si falla, se omiten):

| Estado | Cuándo |
|---|---|
| hecho, descartado | Su `estado` en `origin/main`. Si su carril sigue abierto, el tablero avisa de que está para retirar. |
| en revisión | Su carril está abierto y su rama tiene un PR abierto. |
| en curso | Su carril está abierto. |
| listo | Se puede abrir: todas sus dependencias están cumplidas, su `toca` no se solapa con ningún carril abierto y su área vale para su fase. En un área cerrada, specs vale si no tiene pendientes, y aceptacion e impl, si los tiene. |
| bloqueado | Dice qué dependencias faltan, por qué no vale su área y con qué carriles y ficheros se solapa. `FORZAR=1` lo abre igual, por ejemplo un ticket specs que corrige la spec de los pendientes de su área; no salta la comprobación del área de `make abrir`. |

La huella de un carril abierto es el `toca` de su ticket más lo que ya ha commiteado. Un carril sin ticket solo cuenta por lo commiteado, y el tablero lo avisa. Dos huellas se solapan si algún fichero del árbol de `origin/main`, o alguna ruta sin `*` de las dos, casa con una entrada de cada una.

No cuenta `docs/deuda-diseno.md`. Casi todos los carriles lo escriben, cada uno en su parte: sus partidas y su línea de la deuda. Si contara, un carril abierto bloquearía casi todos los tickets. Para que dos PR no choquen en git en él (28-11-2026, ticket `arnes-deuda-ids`), cada carril solo añade líneas: sus partidas, con el id `D-<ÁREA>-n` del área que las anota, al final de la tabla, y la línea de su área al final de «Por área». `.gitattributes` le pone `merge=union`, así que el rebase en local se queda con las líneas de las dos ramas sin marcar conflicto. Una prueba en git local lo comprobó con dos ramas que añadían una fila y una línea cada una. Si las dos ramas cambian o borran líneas vecinas, la unión deja las dos versiones de la línea, o devuelve la fila de una partida pagada, sin avisar. Por eso, después del rebase, Claude mira `git diff origin/main -- docs/deuda-diseno.md` (`CLAUDE.md`). GitHub no aplica la unión (§11). Hasta el 28-11-2026 tampoco contaba el fichero del alcance, un JSON con las dos listas: el 31-10-2026, con `mast-pasos-transferencia` abierto, `make tickets` daba 15 bloqueados y ningún listo, todos por él. Desde que cada área cerrada y cada escenario en rojo tiene su fichero (§8), el `toca` de un ticket nombra solo los de su área (`config/cerradas/<ÁREA>`, `config/en-rojo/<ÁREA>-*`) y no se solapa con los de otra.

- **`make tickets`** hace `git fetch` y lista los tickets por estado, con el `make abrir N=<id>` de los listos.
- **`make tablero`** escribe `reports/tablero.html`, con una columna por estado y el grafo de dependencias en Mermaid, y, si lo lanzas tú, lo abre en el navegador. Mermaid se carga de jsdelivr con la versión fijada: sin red se ven las columnas, pero no el grafo.
- **`npm run tickets`**, un paso de las comprobaciones (§4), mira que los tickets del árbol de trabajo estén bien escritos, que sus áreas tengan feature, que sus dependencias existan, que sus dudas digan «Respuesta:» y que no haya ciclos. Así, un ticket mal escrito no llega a `main`, y una duda mal escrita no se queda fuera del tablero.
- **Tickets grandes** (13-12-2026, ticket `arnes-tickets-grandes`). Un ticket `abierto` con más de 10 rutas en `toca` (una carpeta o un patrón cuentan como una) sale marcado como «grande» en `make tickets` y en `npm run tickets`. Es solo un aviso, que no falla ni en `npm run tickets` ni en la CI: el dueño decide al diseñar. El dato: del 22-10 al 11-12-2026, el 54 % de los tickets de 11 a 15 rutas y el 73 % de los de 16 a 25 acabaron en relevo, contra el 36 % de los de 6 a 10. El límite es la constante `LIMITE_DE_RUTAS_DEL_TOCA` de `estado-tickets.ts`. Los tickets hechos o descartados no se avisan.
- **`make abrir N=<id>`,** si existe `origin/main:docs/tickets/<id>.md`, saca de él la fase y el área (si pasas `F` o `A` distintos, se niega) y se niega si no está listo, salvo con `FORZAR=1`. Un ticket hecho o descartado no se abre ni con `FORZAR=1`.

**Dudas** (28-11-2026; decisiones Q9, Q27 y Q30 del rediseño del arnés). Lo que un carril con ticket no puede decidir solo va a la sección `## Dudas` de su ticket, la última. Cada duda empieza con una línea en negrita, la pregunta, seguida de «Respuesta: pendiente.»; debajo, en una lista, el hallazgo, la propuesta recomendada y las alternativas. Cuando respondes, la línea pasa a «Respuesta (dueño, <fecha>): …». El formato está en el comentario de `_plantilla.md`, y el primer ticket con dudas fue `arnes-area`. Una duda está sin responder si su «Respuesta» dice «pendiente» o está vacía (`dudasSinResponder`, en `comun/tickets.ts`):

- `make tickets` pone debajo de cada ticket una línea «Duda sin responder: <pregunta>» por duda, y `make tablero` marca su tarjeta y las enseña dentro. Sin comando nuevo.
- Las dudas de un ticket con carril abierto salen de su rama, si no está fusionada y tiene el ticket commiteado: el carril las apunta y las responde ahí antes de que lleguen a `origin/main`. Las demás, de `origin/main`.

El dato: en la auditoría del 28-11-2026, 89 de 215 sesiones pararon con `[DECISIÓN PENDIENTE]`. Cada parada dejaba el carril quieto hasta tu respuesta, y la pregunta quedaba en el transcript, no en el ticket.

**El PR de un ticket nuevo** (28-11-2026; decisión Q10 del rediseño del arnés). Un ticket que nace en un carril llega a `main` en su propio PR, a mitad de la conversación, sin esperar al PR del carril ni llevarse su trabajo a medias. Claude escribe `docs/tickets/<id>.md` en el carril sin commitearlo y, con un índice temporal de git, hace un commit que es `origin/main` más ese fichero, en la rama `impl/ARNES/<carril>-<n>`. Después, `git push origin <rama>`, `gh pr create --head <rama> --fill` y `gh pr merge <rama> --auto --rebase`, y borra el fichero del carril: vuelve con `main`. La receta exacta está en `CLAUDE.md`, «Ticket nuevo». También en una sesión del orquestador (ticket `arnes-fusion-ticket-nuevo`, 14-12-2026): el hijo sigue la receta entera, `gh pr merge <rama> --auto --rebase` incluido, porque el hook del push ya exige que los tickets de esa rama estén bien escritos y el servicio solo vigila el PR de la rama del carril, no la `-n` del ticket nuevo. Medido el 13-12-2026: los PR #355, #357 y #361 se quedaron abiertos con la CI en verde hasta que el dueño los fusionó a mano, y el carril que esperaba el ticket quedó parado. La excepción vale solo para el PR que solo añade ficheros a `docs/tickets/`; el PR del carril sigue sin fusión automática hasta que el orquestador ve los revisores (§6, «La revisión»).

- **La rama** es `impl/ARNES` porque así su CI es `make check` sobre `main` más un ticket, que pasa. Con la fase y el área del carril (`aceptacion/<ÁREA>`, por ejemplo), la CI podría exigirle lo que el área aún no cumple. El `<n>`, el siguiente al más alto de las ramas locales del carril, la aparta de la de `make rama` y de la de `make abrir N=<id>`.
- **Se fusiona solo,** porque solo toca `docs/tickets/`, que es lista blanca.
- **El hook del push** lo deja pasar a mitad de la conversación y le exige que sus tickets estén bien escritos, no la comprobación de la fase (§5).
- **Si el ticket ya estaba commiteado en el carril,** no se borra: el PR del carril lo quitaría de `main`.

El dato: `make abrir` lee el ticket de `origin/main` (`comun/worktrees.ts`), así que un ticket que nacía en un carril no se podía abrir hasta que se fusionaba el PR entero de ese carril, aunque no dependiera de su trabajo. En la auditoría del 28-11-2026, el 55 % del tiempo había un solo PR abierto.

Las reglas para Claude, en `CLAUDE.md`:

- En un carril con ticket, el trabajo es el del ticket, y su «Hecho cuando» es el criterio de cierre.
- Si hay que tocar algo fuera de su `toca`, se añade al `toca` en el mismo PR. Si `make tickets` muestra que eso se solapa con un carril abierto, Claude para con `[DECISIÓN PENDIENTE]`.
- El trabajo nuevo que aparezca y no sea del ticket no se hace: va a un ticket nuevo, en su propio PR (arriba). Sustituye a las notas sueltas de lo pendiente, como la que tuvo MATE: un impl que encuentra un problema de la spec crea un ticket specs.
- `docs/plan.md` solo lo escriben los carriles `ARNES`: uno dedicado al plan, o el que cambia una regla del arnés, que la actualiza en su PR (28-11-2026). Un carril de producto lo lee, pero no lo escribe ni lo lleva en el `toca` de su ticket: lo que iba a apuntar allí (una decisión, una definición, su respaldo) lo escribe en su ticket, y si una línea del plan deja de ser cierta, la arregla un ticket nuevo `ARNES`. El dato: el plan estaba en 19 de los 52 PR que se fusionaron con `--admin` hasta el 28-11-2026; 7 eran de producto, y dos de ellos (#41 y #45) no tocaban nada más fuera de la lista blanca. Además, `specs-item-numerico` lo tocó sin tenerlo en `toca`.
- Lo que Claude no puede decidir solo no para el carril: lo escribe como duda en su ticket, hace commit y sigue con lo que no dependa de ello; si no queda nada, termina sin la marca, y la duda espera a la tanda del día. Donde una regla dice «para con `[DECISIÓN PENDIENTE]`», un carril con ticket hace esto; la marca queda para la carpeta principal y los carriles sin ticket.
- Al retomar un ticket con dudas sin responder, Claude las pregunta lo primero con AskUserQuestion y escribe cada respuesta en el ticket, en su PR. Si el prompt dice que no hay nadie delante, no pregunta: sigue con lo que no dependa de ellas, o termina. La tanda diaria de dudas consiste en abrir juntos esos carriles.
- El último PR del ticket le pone `estado: hecho`. Un ticket que se divide pasa a `descartado` o se estrecha, y sus partes heredan sus dependencias.
- En la carpeta principal, cuando preguntas qué sigue, Claude ejecuta `make tickets` y te da los `make abrir N=<id>` de los listos. Si dos o más son de la misma fase, antes ejecuta `make juguete` («Carriles», arriba): si no acaba con ✓, te da solo uno de esa fase y te dice por qué.

No se hace: la guardia no niega las ediciones fuera de `toca`, porque sería rígido y no hay dato; y no hay espejo en GitHub Projects, que queda como opción si algún día hace falta ver el tablero fuera del ordenador.

El dato (principio 7) es escaso: un conflicto de fusión real en `scripts/arnes/comun/relevo.ts` y `tests/arnes/relevo.test.ts` el 30-10-2026 (sesión `589dc2f8`); tres carriles MATE activos a la vez el 31-10, de 12:16 a 12:28 (`mutacion`, `cambio2` y `contexto`); cuatro negaciones de la guardia «es otro carril» el 31-10 (sesión `b937041d`), y ninguna regla para dos áreas que tocan el mismo fichero. Lo que motiva el cambio es, sobre todo, tu petición: ver las dependencias y los solapes antes de abrir un carril.

**El orquestador** (ticket `arnes-orquestador`, 11-12-2026; sustituye a la «Noche desatendida» del 13-11-2026, parada desde el 28-11-2026). Es un programa del repositorio, `scripts/arnes/orquestador.ts` con sus módulos en `scripts/arnes/orquestador/`, siempre encendido como servicio de usuario de systemd. Lleva cada ticket listo de `origin/main` hasta su PR fusionado sin una conversación que lo vigile: lanza, reanuda, cambia de cuenta y mira los PR sin IA. Tú decides en una conversación aparte (ticket `arnes-orquestador-cola`). El motivo está medido: desde el 01-12-2026, la conversación que hacía de orquestador gastó el 44 % del coste (323 $ de 740 $ equivalentes de API), casi todo en trabajo mecánico, y los scripts sueltos con que lanzaba a los hijos vivían en `/tmp` y se perdieron en un reinicio el 11-12-2026. Lo que reabre del diseño anterior, con tu decisión del 11-12-2026:

- **Sin lista de aprobados.** Lanza todo ticket listo: tu aprobación es la entrevista de cada ticket, como desde el 04-12-2026. Se quitaron `make aprobar`, `~/.config/aprendizaje-experto/aprobados` y `make despachar`.
- **Sin ventana nocturna.** Corre siempre, para gastar la cuota lo antes posible. Siguen las reglas de batería del 13-11-2026: con batería no lanza ningún ticket nuevo por debajo del 30 %, y al 15 % para las sesiones. El bloqueo de la tapa lo sigues poniendo tú, con `sudo` (medido el 14-11-2026: quitarlo con la tapa cerrada suspende en el acto).
- **Sin tope de carriles a la vez.** Solo frenan los solapes de `toca` con un carril abierto y, para dos tickets de la misma fase, `make juguete`, que tiene que acabar con ✓ sobre el mismo commit de `origin/main`. La documentación no dice cuántas sesiones aguanta una cuenta a la vez.

**Cada vuelta** (cada 5 minutos): trae `origin`, retira los carriles propios cuyo PR ha fusionado GitHub, con lo mismo que `make retirar`, y abre y lanza los tickets listos que elige, primero los `ARNES`, que desbloquean al resto, y después el que lleva más tiempo en `main`. No lanza un ticket que ya tiene carril, ni uno que ya lleva, ni uno cuyo carril no pudo abrir con el mismo `origin/main` (se reintenta cuando `main` cambia). Solo toca los carriles que abrió él, que apunta en su estado: los que ya estaban abiertos acaban como antes.

**Cada ticket** lleva su marcha, a la vez que los demás. Abre su carril con lo mismo que `make abrir N=<ticket>` y lanza en él `claude -p` con la frase «Haz el ticket de este carril hasta abrir su PR, sin activar la fusión automática del PR del carril: la activa el orquestador cuando ve tus revisores y, si cambias pantallas, tus capturas de agent-browser. No hay nadie delante: no preguntes; si necesitas una decisión del dueño, escríbela como duda en tu ticket, commitea y sigue con lo que no dependa de ella; si no queda nada, termina: el orquestador se la pregunta al dueño y te reanuda con su respuesta. Para ahorrar cuota, pasa antes la comprobación rápida sobre lo tocado (prettier, tsc, eslint, knip), lee por tramos alrededor de fichero:línea y agrupa lecturas y ediciones en el mismo turno.», en `--permission-mode auto`, con `--output-format stream-json --verbose`, `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0` y un entorno sin las variables de la sesión de Claude que lo lance.

- **Modelo:** el del campo opcional `modelo` del ticket (`sonnet` u `opus`), que fija su entrevista; sin él, Sonnet. Siempre con esfuerzo high. Un ticket con dos relevos seguidos sin avanzar sube a Opus y ya no baja. `fases.ts` pone Sonnet con esfuerzo high en todas las fases (lo decidiste el 04-12-2026), y el aviso del carril dice el modelo del ticket si lo tiene.
- **Cuentas:** las de los hijos, un token OAuth por fichero en `~/.config/claude-hijos/` (`oauth-token`, `oauth-token-2`…), nunca tu `/login`. Antes de lanzar, una sonda en Haiku («Responde solo: ok») dice si la cuenta responde. Al límite de una, la sesión sigue con la siguiente con `--resume` y «La sesión se cortó por el límite de la cuenta. Sigue con el encargo donde lo dejaste.»; agotadas todas, pasa al motor de reserva (`agy`) si tiene cuota, y solo cuando se agotan las cuentas de Claude y los dos grupos de cuota de `agy` espera al primer reinicio disponible (de Claude o de `agy`, o una hora sin él) y reanuda. Una cuenta que falla por otra cosa que el límite se salta y se anota en el diario, y el parte la enseña; si ninguna responde en 24 horas, el ticket va a tu cola. En GitHub, `floringugu757-lgtm`: nunca `--admin`, nunca aprobar un PR, nunca tu cuenta.
- **Motor de reserva (`agy`):** (ticket `arnes-motor-agy`, 13-12-2026; `scripts/arnes/orquestador/agy.ts` y `motor-agy.ts`). Medido el 12-12-2026: el servicio estuvo casi 11 h parado sin cuentas de Claude. Cuando no queda cuenta de Claude disponible, consulta `agy usage --json` y lanza `agy -p … --mode auto --output-format stream-json` siguiendo `AGENTS.md`: usa primero el grupo `Gemini Models` (`gemini-5h`/`gemini-weekly`) y, si alguna cubeta baja del 5 %, pasa al grupo `Claude and GPT models` (`3p-5h`/`3p-weekly`), sin activar `useG1Credits`. En ambos grupos elige el modelo ligero por defecto (`gemini-4-carbon-medium` o `claude-sonnet-5-5-medium`) y el alto (`gemini-4-neon-high` o `claude-opus-5-5-high`) solo cuando `modeloDeLaMarcha` da Opus (`modelo: opus` o tras 2 relevos sin avanzar). Mientras corre `agy`, el servicio comprueba cada 10 minutos si ha vuelto una cuenta de Claude; si vuelve, crea `reports/vuelve-claude` para que `agy` acabe el paso, commitee y deje la nota de relevo, y Claude siga en la vuelta siguiente. Una sesión de `agy` nunca se reanuda con `--resume` en Claude, ni al revés.

**Las reglas de parada** son la función pura `queHacer` de `scripts/arnes/orquestador/reglas-de-parada.ts`, con un test por fila. Cuando la sesión termina, el orquestador lee su stream, la última parada que el hook Stop le anotó, el PR de la rama y, si está abierto, su revisión («La revisión», abajo). Se aplica la primera regla que se cumple:

| Orden | Lo que se observa al terminar la sesión | Lo que hace el orquestador |
|---|---|---|
| 1 | GitHub dice que el PR está fusionado | `hecho`: retira el carril, diga lo que diga la parada |
| 2 | La cuenta llegó a su límite | La misma sesión con otra cuenta o, si no queda ninguna, tras el reinicio |
| 3 | La cuenta falla por otra cosa que el límite | La salta, lo anota en el diario (el parte lo enseña) y sigue con otra |
| 4 | La sesión terminó con otro error (`is_error`) | Un atasco: vuelve al hijo con el error |
| 5 | El Stop anotó `relevo` | Sesión nueva en el mismo carril, con la petición de siempre más la nota `reports/relevo.md` (si existe) y lo que el programa lee sin IA: `git log --oneline origin/main..HEAD`, `git status --short` y el estado del PR (CI y fusión automática); el quinto relevo va a la cola |
| 6 | El ticket del carril tiene dudas sin responder | Dudas: cada una entra en tu cola, preparada por Opus, y el ticket espera tus respuestas («La cola del dueño», abajo) |
| 7 | El Stop anotó `decision` o `con-cambios` | Cola |
| 8 | El PR está cerrado sin fusionar | Cola |
| 9 | A la revisión del PR le falta algo | Vuelve al hijo con lo que le falta; la tercera vez, a la cola |
| 10 | El PR tiene la CI en rojo | Un atasco: vuelve al hijo con las comprobaciones en rojo |
| 11 | El PR está abierto sin la fusión automática | La activa con `gh pr merge --auto --rebase`, espera a GitHub y vuelve a mirar |
| 12 | El PR tiene la fusión automática y ya se ha esperado | Con la CI sin terminar a los 30 minutos, cola; en verde, visto bueno: entra en tu cola como PR que espera tu aprobación en GitHub |
| 13 | El Stop anotó `sin-cambios` y no hay PR | Un atasco: vuelve al hijo con «La sesión terminó sin cambios y sin PR. Sigue con el ticket de este carril hasta abrir su PR.» |
| 14 | Nada de lo anterior | Cola |

Un atasco (reglas 4, 10 y 13) vuelve al hijo con `--resume` y una frase que dice el fallo, y le pide que termine sin activar la fusión automática. Las tres comparten la cuenta: la tercera vez, a la cola con su motivo. Reabre «una CI en rojo, a la cola» del 13-11-2026 (era el ticket `noche-fallo-vuelve-al-agente`): desde el 04-12-2026, los hijos arreglan su CI solos casi siempre cuando se les reanuda con el fallo. La espera a GitHub pregunta cada 30 segundos, 30 minutos como mucho, mientras la CI no termina o está en verde con la fusión automática activada. Si el ticket vuelve al hijo con la fusión automática activada (una CI en rojo tras activarla, por ejemplo), el orquestador se la quita, para que no se fusione sin revisar lo que cambie; y también si espera tus respuestas a sus dudas, para que no se fusione sin ellas.

**La revisión** (ticket `arnes-orquestador-revision`, 11-12-2026; `scripts/arnes/orquestador/revision.ts`). Medido el 11-12-2026: desde el 01-12-2026, 97 carriles de producto abrieron un PR, y en 62 la sesión no llamó nunca a un revisor. Por eso lo comprueba el programa, no el hijo. Decidiste:

- **Los revisores son los del propio hijo en Claude y los lanza el servicio en `agy`** (§7), sin un Aprobador aparte, como se decidió el 13-11-2026. Las rutas del PR dicen cuáles: `revisor-codigo` si toca `src/` o `tests/`, y `revisor-evidencia` si toca `features/`, `config/parametros/`, `config/peticion-ia.md` o `src/`. Para cada uno, su última llamada tiene que ser posterior al último commit del PR que toca esas rutas, y su informe tiene que empezar por «Sin hallazgos». En segundas pasadas tras arreglos (re-revisión acotada, 13-12-2026), `revisor-evidencia` solo se repite si el arreglo toca `features/`, `config/parametros/`, `config/peticion-ia.md` o `src/interfaz/` —si no, vale su veredicto anterior—, y en `agy` `revisor-codigo` recibe solo el diff de corrección desde el último commit revisado. Cuando la sesión corrió con `agy`, al abrirse el PR el orquestador lanza cada revisor pendiente en una sesión de `agy` aparte, de solo lectura (`--mode plan`) y con el modelo ligero del grupo activo, con el texto de `.claude/agents/revisor-*.md`; guarda el informe en `revisiones/` y, si trae hallazgos, reanuda al hijo (`--conversation <id>`) con su ruta, hasta 2 veces. Un PR que no toca ninguna ruta de revisor, como uno de solo docs, recibe la fusión automática con la CI en verde.
- **Un PR de pantallas** (`src/interfaz/cliente/` o `src/interfaz/publico/`) lleva además sus capturas (`.png` fuera de `src/`), y la sesión las hizo con `agent-browser … screenshot` después del último commit que toca las pantallas (§17.2.1). En `agy`, el servicio lee esas llamadas de `run_command` en los streams `streams/<ticket>-*.tsv`.
- **El PR de un ticket nuevo no pasa por aquí** (14-12-2026): el hijo le activa la fusión automática él mismo (§6, «El PR de un ticket nuevo»). Esta revisión es del PR del carril.
- **Los PR con rutas con dueño también reciben la fusión automática,** que espera a que los apruebes en la app de GitHub, desde el móvil. Nada de `--admin` ni de cambios en los rulesets.

Lo lee de los transcripts del carril, en `~/.claude/projects/`, con los de sus subagentes, que a veces hacen las capturas: un revisor en primer plano devuelve su informe en el resultado de la llamada, y uno en segundo plano, en un mensaje posterior (`<agent-message>` desde diciembre de 2026, `<task-notification>` antes). El stream no: no está medido que el de `claude -p` traiga los informes en segundo plano (§11). Le pide al hijo lo que falta, con una frase por falta, hasta 2 veces; a la tercera, a la cola.

Un ticket de la cola conserva su carril. Si después fusionas su PR, la vuelta siguiente lo retira.

**La cola del dueño** (ticket `arnes-orquestador-cola`, 11-12-2026; `scripts/arnes/orquestador/cola.ts`, `dudas.ts`, `parte.ts` y `ordenes.ts`). Medido el 11-12-2026: desde el 01-12-2026, la conversación que hacía de orquestador gastó 323 $ de 740 $; 51 $ fueron 991 avisos de vigilancia, cada uno releyendo en Opus un contexto medio de 126 k tokens. Solo necesitas las decisiones, los fallos y los PR que esperan tu visto bueno. Decidiste:

- **Decides desde el móvil, en una conversación de Claude** que abres tú con Remote Control cada día, en `/home/florin` (fuera del repo, para no cargar el `CLAUDE.md` de los carriles) y en Haiku; Opus solo para entrevistas y diseño (`/model opus` y `/grill-tickets`). Sin conversación abierta, la cola espera: nada de avisos por servicios de fuera. Sigue el skill `.claude/skills/orquestador/`, que enlazas una vez en `~/.claude/skills/orquestador`.
- **La cola** es `cola.jsonl`, un registro al que solo se añaden líneas: cada entrada, con su id (`c1`, `c2`…), su fecha, su ticket y su clase. Entran tres clases: las **dudas** que un hijo deja en su ticket (regla 6); los **fallos** que el hijo no arregla (toda regla que dice «cola», y ninguna cuenta que responda en 24 horas); y los **PR que esperan tu visto bueno** (regla 12). Una cuenta caída ya no entra: va al diario, y el parte la enseña. Al retirar el carril, sus entradas salen de la cola.
- **Opus prepara cada duda** en un `claude -p` corto, con la cuenta de los hijos, solo herramientas de lectura, `--json-schema` y un tope de 2 $: lee el ticket, el área, los tickets que tocan lo mismo y el plan, y deja una pregunta que se entiende sola con 2 a 4 opciones, la recomendada primero, cada una con su porqué y su fuente. Sin cuenta o con una salida que no vale, la duda entra tal cual. Si el hijo vuelve a terminar con dudas que ya pasaron por la cola, entra un fallo: no escribió tus respuestas.
- **`responder <ticket> "<texto>"` solo anota tu respuesta** en la cola, a la entrada más antigua del ticket sin responder. El servicio, el único que escribe `estado.json`, mira cada 30 segundos qué tickets tienen todas sus entradas respondidas: les pone los contadores a cero y reanuda al hijo con `--resume` y tus respuestas, para que escriba cada una en su ticket como «Respuesta (dueño, <fecha>): …» y siga.
- **El parte** (`parte`), sin IA, desde el último: los PR fusionados; los carriles abiertos y su punto; los tickets que han quedado listos; la cola, con lo que lleva esperando cada entrada; el gasto de cada ticket (hijo, subagentes y preparaciones de dudas: el `costUSD` del `modelUsage` del último `result` de cada stream, §5); y la cuota de cada cuenta (agotada hasta cuándo, caída, y el uso de cada ventana del último `rate_limit_event`). Se guarda cada uno en `partes/`.
- **`vigilar`** imprime cada entrada nueva de la cola: es lo que vigila la conversación con Monitor, que te avisa al móvil y te la pregunta con AskUserQuestion. Nunca cada commit ni cada hito.

**Su estado** vive fuera del repositorio, en `~/.local/state/orquestador/` (o `$XDG_STATE_HOME/orquestador/`): `estado.json` (los tickets que lleva, el estado de cada cuenta, la última medida de `make juguete` y los tickets cuyo carril no se pudo abrir), `cola.jsonl` (lo que te espera, con tus respuestas), `diario.jsonl` (cuándo arranca, cada sesión y cada preparación de una duda con su cuenta, y lo que decide al terminar cada sesión), el stream de cada sesión y de cada preparación en `streams/`, los informes y el registro de los revisores lanzados con `agy` en `revisiones/` y los partes en `partes/`. Al arrancar, reanuda las marchas que estaban en curso.

**Los objetivos de make:**

- **`make orquestador`:** la marcha de verdad. Se niega a Claude Code por la variable `CLAUDECODE`: lo lanza su servicio.
- **`make orquestador EN_SECO=1`:** lee el `origin/main` real y dice qué lanzaría ahora, con qué modelo y con qué cuenta, sin abrir ni escribir nada. Con `PR=<n>`, dice qué haría con ese PR si la sesión de su carril acabara ahora: los revisores que piden sus rutas, las llamadas que leyó con su veredicto, las capturas, lo que le falta y la regla que toca. Lee los commits del PR en GitHub, también los de uno ya fusionado. Claude puede lanzarlo.
- **`make orquestador-instalar`:** escribe `~/.config/systemd/user/` con la unidad del servicio (con la ruta de `node` y el `PATH` de quien lo instala, porque systemd no lee el tuyo) y la (re)arranca. Se ejecuta desde la carpeta principal, tras fusionar un cambio del orquestador.
- **`make parte [EN_SECO=1]`:** el parte desde el último («La cola del dueño»); con `EN_SECO=1`, sin guardarlo. Sustituye a `make manana`. Claude puede lanzarlo en seco.

Se da por bueno en seco y luego de verdad: este ticket se cierra con los tests y el modo en seco, y la primera vuelta real, tras fusionar, la vigila el orquestador; si falla, va a tu cola. `arnes-orquestador-revision` añadió la revisión y los atascos que vuelven al hijo, y `arnes-orquestador-cola`, tu cola, el parte y el skill `/orquestador`; su prueba real es la primera conversación del día tras fusionarlo.

**La historia** (del 13-11 al 28-11-2026; el detalle está en `git log -- docs/plan.md` y en los tickets `noche-*`). El Despachador del paso 2 (ticket `noche-despachador`) lanzaba un ticket aprobado a la vez, de 00:30 a 07:00, y se probó con dos pasadas reales el 14-11-2026: `deuda-acciones-tipadas` llegó a su PR fusionado (PR #44) y `deuda-borrador-no-json` paró con una decisión pendiente; las dos usaron Opus con esfuerzo xhigh, y la ventana de 5 horas pasó del 52 % al 61 %. El paso 3 (`noche-lote`, una rama de integración para aceptación e impl) se quitó el 28-11-2026 sin pasada real, porque no te sacó del camino de la fusión, y con él se paró la noche. El paso 4 (`noche-usuario-y-tapa`) y los cuatro cambios que pediste el 15-11-2026 (`noche-tres-carriles`, `noche-cola-de-fusion`, `noche-fallo-vuelve-al-agente` y `noche-aprobador`) quedaron descartados; el orquestador recoge el primero, sin tope de carriles.

---

## 7. Subagentes

Hay tres. Los dos revisores son de solo lectura: solo tienen Read, Grep y Glob. Usan Sonnet con esfuerzo alto (`effort: high`), porque su trabajo es leer mucho y razonar sobre lo que no ven las herramientas. El tercero, el implementador, escribe código y también usa Sonnet.

**`revisor-evidencia`**

- **Qué revisa:** `features/`, `config/parametros/`, `config/peticion-ia.md`, los textos y valores por defecto de `src/` y, en la dirección contraria, la tabla de cobertura del informe (`docs/cobertura-investigacion.md`, §0).
- **Cómo:** lee el informe entero, en tramos de 200 líneas porque el hook de los Markdown largos también vigila a los subagentes, y cita la sección y la frase exacta. Nunca cita `docs/arnes*.md` como evidencia.
- **Qué señala:**
  - afirmaciones sin respaldo;
  - extrapolaciones sin marcar;
  - etiquetas de procedencia equivocadas;
  - rastros de cualquiera de los 11 mitos;
  - progreso medido por autoevaluación;
  - promesas prohibidas;
  - decisiones centrales apoyadas en citas (†) o [verificar];
  - combinaciones desaconsejadas: ejemplos resueltos con autoexplicación (Barbieri), e intercalado fuera de sus límites;
  - huecos de cobertura: una recomendación del informe sin fila o sin decisión, un id que no existe o no hace lo que dice la fila, o una exclusión sin su razón en el plan o en el ticket que la decidió (§6, «Tickets»);
  - filas de la tabla de cobertura que se han quedado desactualizadas.
- **Qué entrega:** un veredicto y una tabla con la gravedad (grave, media o leve), dónde está el problema, qué dice el texto, qué dice el informe y una propuesta. Si el informe no trata algo, lo dice así. Ante un hueco de cobertura no propone la regla: la decide el dueño.

**`revisor-codigo`**

- **Qué señala:** duplicación que jscpd no ve, modularidad, simplicidad, código muerto o especulativo, sobreingeniería, tests débiles, valores escritos a mano y las 14 señales de alarma de *A Philosophy of Software Design* (`docs/arnes.md`, §6). Pregunta además si un error o un caso especial podría no existir, si quien llama hace un trabajo que el módulo debería esconder y si alguna división solo existe para cumplir los límites de ESLint.
- **Contexto que tiene en cuenta:** las cuatro capas, que el dueño está aprendiendo TypeScript y la deuda ya anotada en `docs/deuda-diseno.md`.
- **Qué entrega:** una tabla con prioridad alta, media o baja para el código del área y, al final, la deuda de diseño del código de áreas anteriores, con su señal de alarma, dónde está, una propuesta y su tamaño. Sin comentarios de estilo y sin proponer dependencias nuevas.

**`implementador`**

- **Qué hace:** escribe los cuerpos y los tests unitarios de un encargo cuyo diseño ya ha decidido la conversación principal: el comentario de la interfaz y las firmas. No cambia las firmas, no toca ficheros fuera del encargo y no puede lanzar otros subagentes.
- **Herramientas:** Read, Grep, Glob, Edit, Write y Bash, sin Agent. Los hooks de la conversación principal también vigilan las suyas.
- **Encargo:** el prompt dice qué ficheros de `src/` y `tests/unidad/` puede tocar y qué comportamiento implementa (con su `@ID`). Un encargo cada vez: la conversación principal espera a que termine antes de tocar sus ficheros.
- **Modelo:** siempre Sonnet (`model: sonnet` en `.claude/agents/implementador.md`); nunca lo elige Claude: el hook `enrutar-modelo.ts` le quita el que pase (§5). La conversación principal sigue con el modelo con el que la abriste (el de la fase, §6), y los demás subagentes van a Haiku o a Sonnet si Claude no les da modelo (§5).
- **Qué entrega:** «VERDE» o «ROJO», los ficheros que ha tocado y sus dudas. Lo devuelve con `make check-implementador` en verde, o en rojo tras un bloqueo del hook SubagentStop (§5).

**Cuándo se ejecutan:**

- `revisor-evidencia`, al final de la etapa 2;
- los dos revisores, al cerrar cada área de la etapa 4;
- en una sesión del orquestador, los que piden las rutas del PR, después del último commit que las toca y hasta un veredicto «Sin hallazgos»: sin eso, el orquestador no activa la fusión automática (§6, «La revisión»);
- el implementador, en cada encargo de los pasos 3 y 4 de la etapa 4.

---

## 8. Script de cobertura de IDs (`cobertura-ids`)

**Forma de los IDs:**

| Elemento | ID |
|---|---|
| Característica (Feature) | `@MAST` |
| Regla (Rule) | `@MAST-1` |
| Escenario o esquema (Scenario, Scenario Outline) | `@MAST-1.1` |

Las normas:

- cada elemento lleva exactamente un ID;
- el ID sigue la jerarquía de su padre;
- no hay IDs repetidos.

**Procedencia.** Cada elemento lleva `@evidencia-<sección>` o `@extrapolacion`. La sección tiene que existir en el informe: 2.1 a 2.6, 3, 4, 5 o 6.

**Citas.** El código cita un escenario escribiendo su ID (`@MAST-1.1`) en un comentario o en el nombre de un test. Se recomienda en las reglas no obvias y en los tests unitarios, porque la columna `CITAS` dice dónde está el código de cada escenario, pero no es obligatorio.

Hasta el 31-10-2026 también fallaba si nadie citaba en `src/` ni en `tests/unidad/` un escenario en alcance. Se quitó por el dato D8: de los 2 bloqueos de `cobertura-ids` del registro, el de esa regla fue de contabilidad, con los escenarios de RECU ya en verde y sin citar (22-10, `docs/areas/RECU.md`). El otro (DIAG, 25-10) fue por IDs citados que ya no existían, y eso se sigue comprobando.

**Falla si…**

- un escenario en alcance no pasa en Cucumber; lo lee de `reports/cucumber.ndjson`, un Scenario Outline toma el peor estado de sus ejemplos y los reintentos se ignoran;
- el código o los tests citan un ID que no existe;
- un fichero de `config/parametros/` no es válido: no es JSON, falta la sección, el nivel de evidencia o la marca `extrapolacion`, o hay un campo desconocido;
- un paso de resultado (`Entonces`, y los `Y` o `Pero` que lo siguen) usa una frase vaga: «correctamente», «funciona», «como se espera», «adecuado», «sin errores», «rápido», «etc.», «y/o», «los datos»… La lista, con el porqué de cada una, está en `scripts/arnes/comun/frases-vagas.ts`. Los `Dado` y los `Cuando` no se miran, porque ahí la misma palabra describe la situación, no lo que se comprueba. Esta norma también la aplica el paso `specs`.

**Qué muestra:** una tabla con las columnas `ID | TIPO | PROCEDENCIA | ESTADO | CITAS`.

**`config/cerradas/` y `config/en-rojo/`** (los lee `scripts/arnes/comun/alcance.ts`)

- `config/cerradas/` tiene un fichero vacío por área ya implementada y cerrada, con su prefijo por nombre: `config/cerradas/DIAG`. Se crea una vez por área, al cerrarla, y no se borra nunca.
- El área en curso no está en ninguna de las dos: es la de cada conversación (`ARNES_AREA`, §6).
- `config/en-rojo/` tiene un fichero vacío por escenario que aún no pasa, con su ID por nombre: `config/en-rojo/DIAG-2.4`. `estado-aceptacion` exige rojo solo a los de su área y mantiene en verde a los demás, e impl borra cada uno al implementarlo. Un área sin cerrar y sin ningún fichero suyo falla entera, que es lo normal; en una cerrada sin ninguno no falla nada.
- Un nombre que no es un prefijo de área o un ID de escenario hace fallar la lectura.
- Hasta el 28-11-2026 las dos listas iban en un solo JSON de `config/` (paso 4a del rediseño del arnés, Q13). Cerrar un área o sacar un escenario del rojo editaba la misma línea que otro carril: estaba en 18 de los 52 PR fusionados con `--admin` (7 no tocaban nada más fuera de la lista blanca), en el `toca` de 19 de los 40 tickets abiertos, y era el fichero que más se escapaba del `toca` (5 tickets).
- En un área cerrada, sus ficheros de `config/en-rojo/` son sus pendientes (§6, 02-11-2026): los escenarios que specs le ha añadido o cambiado. Antes, para cambiar un área cerrada se la reabría, como DIAG el 25-10-2026 (`0439009` y `2927e70`, 9 horas sin su regresión). El 02-11-2026, `make abrir N=specs-reaprendizaje-sucesivo` se negaba porque RECU estaba cerrada, también con `FORZAR=1`, y sacarla habría dejado días sin la regresión de todo RECU. Con los pendientes, solo se saltan esos escenarios.
- En alcance están las cerradas, sin sus pendientes, más el área en curso. Cucumber (perfil por defecto, el de `make check`) ejecuta solo las cerradas, por etiqueta, y quita los pendientes por la etiqueta de su ID; el perfil `area` (`make cerrar-area`, `estado-aceptacion`) suma el área en curso, con sus pendientes. `--con-area-en-curso` hace lo mismo en la tabla; el resto de las áreas se marca como `FUERA_DE_ALCANCE`, y los pendientes que se saltan, como `PENDIENTE`.
- Así `make check` puede estar en verde mientras se avanza área por área en la etapa 4, y varias conversaciones pueden trabajar en áreas distintas a la vez.
- `config/cerradas/` tiene dueño en CODEOWNERS: cerrar un área espera tu visto bueno (Q18). `config/en-rojo/` no lo tiene: sacar un escenario del rojo entra solo con la CI en verde.

---

## 9. Mutation testing (`make mutacion`)

- **Qué hace:** ejecuta Stryker 10 con Vitest sobre `src/dominio/**` y `src/aplicacion/**`, de forma incremental. El informe sale en `reports/mutacion/index.html`.
- **Incremental en la CI (06-12-2026):** `reports/` no está en git, así que la CI empezaba cada vez sin `reports/stryker-incremental.json` y cada PR revisaba los 4.750 mutantes (de 12 a 20 minutos). Ahora el job `mutacion` lo guarda en la caché de GitHub Actions, con una clave que lleva el hash de `package-lock.json`, `stryker.config.json` y `vitest.config.ts`:
  - un PR restaura por prefijo el último fichero guardado con ese hash (el de `main`) y Stryker solo revisa lo que cambia; si no hay caché, el paso no falla y la ejecución es completa; un PR no guarda nada;
  - un push a `main` también es incremental: restaura el último fichero y guarda el nuevo, con la clave `mutacion-incremental-<hash>-<ejecución>`. Si cambia alguno de los tres ficheros del hash, no hay caché y la ejecución es completa;
  - una ejecución programada, los lunes (`schedule`), y una manual (`workflow_dispatch`) hacen la completa sin restaurar nada y guardan su fichero, que pasa a ser el último: pone el fichero a cero cada semana;
  - se mantienen los mutantes estáticos y el umbral `break: 95`: `ignoreStatic` se descartó porque dejaría sin probar esa parte del código;
  - Stryker no ve los cambios de dependencias ni de configuración: el hash de la clave lo cubre, y la completa de cada semana acota cualquier otro error del modo incremental a una semana como mucho (decisión del 06-12-2026, que reabre la de `arnes-mutacion-incremental`: «`main` hace siempre la completa»).
- **En paralelo (06-12-2026):** `make mutacion` va en su propio job, a la vez que `make check` (`comprobar`), y un job final, `check`, falla si cualquiera de los dos no acaba en `success`, también si se salta o se cancela. Conserva el nombre para que el ruleset no cambie.
- **Qué queda fuera** (los `!` de `mutate` en `stryker.config.json`):
  - Los ficheros de `src/aplicacion` que solo prueba la aceptación. Stryker solo ejecuta los tests de Vitest (`tests/unidad/`, `tests/arnes/`), así que en ellos sobreviven casi todos los mutantes. El 31-10-2026 eran 14, entre el 0 y el 72 %.
  - `texto-pdf.ts`, que lanza `pdftotext`: añadía unos 20 s por 38 mutantes.
  - Un fichero nuevo de `src/aplicacion` entra solo. Si únicamente lo prueba la aceptación, el PR que lo crea lo añade a la lista, y espera tu visto bueno.
- **Por qué `src/aplicacion` (31-10-2026, dato D6):** `src/dominio` eran 530 de las 4.445 líneas de `src/` (12 %). El resto entraba con fusión automática, sin mutación y sin umbral de cobertura.
- **Umbrales:**
  - alto, 80 %;
  - bajo, 60 %;
  - **falla por debajo del 95 %** (hasta el 31-10-2026, del 60 %).
- **Medida al ampliarla (31-10-2026, 4 procesos como en la CI):** se pasó de 249 mutantes y 12 s a 1.577 mutantes y 1 min 36 s, con un 97,34 %. Con `src/aplicacion` entero salía un 76,06 %.
- **Por qué no está en `make check`:** es lento.

---

## 10. Regla de mezcla (retirada el 31-10-2026)

El job `mezcla` de la CI (`scripts/arnes/regla-commits.ts`) rechazaba un PR si alguno de sus commits mezclaba especificación (`features/`, `tests/aceptacion/`, `config/`) y código (`src/`, `tests/unidad/`). Se retiró por el dato D4: miraba cada commit por separado, así que dos commits en el mismo PR la esquivaban. Que cada fase solo toque lo suyo lo comprueba ahora el job `rutas` (§6), sobre el PR entero. Los commits ya no tienen que separar especificación y código.

---

## 11. Defensa en profundidad y límites honestos

**Capas, de la primera a la última:**

1. **Guardia de ficheros.** Resuelve la ruta real, así que los enlaces simbólicos y los `..` no sirven para colarse en `.git/`, en otro carril o en `~/.claude/`.
2. **Guardia textual de Bash.** Bloquea los atajos para saltarse el arnés, instalar dependencias, los comandos que nombran `~/.claude/` y los que nombran otro carril sin solo leerlo.
3. **ConfigChange:** los hooks no se cambian en caliente.
4. **Hook del push:** la comprobación de la fase antes de `git push` y `gh pr create`.
5. **CI obligatoria** (ruleset «main: CI», sin bypass para nadie): el nombre de la rama, las rutas de la fase, `make check`, el objetivo de la fase y `make mutacion`. Un PR en rojo no se fusiona.
6. **CODEOWNERS y visto bueno** (ruleset «main: visto bueno»): fuera de la lista blanca, nada llega a `main` sin que lo fusiones tú.
7. **Tu revisión del PR.**

**Límites que conviene conocer:**

- **La guardia de Bash es textual.** Un comando ofuscado (una ruta construida por partes, en base64 o en variables) puede llegar a `~/.claude/` o a otro carril. Que un comando que nombra otro carril solo lee también lo decide por el texto (§5): no interpreta las comillas, así que un `>` o un `;` entre comillas lo niegan aunque solo lea, y una opción que haga escribir a una orden de la lista y no esté prevista se le escapa. La regla del entorno (§5) niega las formas de alterar `CLAUDECODE` que escribe un descuido, no la palabra: una forma rebuscada (el nombre en otra variable, `os.environ.clear()`, un `env={}` en `subprocess`, `Reflect.deleteProperty`) se le escapa. Y niega algunos textos que no alteran nada: uno que nombre `env -i` o `env -u`, aunque solo sea un `grep`, o uno en el que la variable vaya tras `{` o `,` y antes de `:`, como una clave. Lo que cambie en el repositorio no llega a `main` sin la CI y, fuera de la lista blanca, sin tu visto bueno.
- **Claude sí puede escribir en las rutas de otra fase,** con cualquier herramienta. La guardia no las mira desde el 29-11-2026 (§5); antes solo las negaba en las herramientas de edición, y con Bash se escapaban igual. Lo para el job `rutas` de la CI, que mira todo lo que cambia el PR, y en la conversación solo la regla de `CLAUDE.md`.
- **`npx <paquete>` puede descargar y ejecutar un paquete** que no está en el lockfile. No cambia `package.json`, pero se ejecuta.
- **ConfigChange también te bloquea a ti** si cambias la configuración con `/config` durante una conversación. Edita la configuración fuera de Claude Code y abre una conversación nueva. `make fase` también cambia la configuración local, así que las conversaciones abiertas pueden mostrarte ese bloqueo: es lo esperado. Aun así, una conversación ya abierta en la carpeta principal pasa a la fase nueva, porque los hooks la leen en cada llamada; el modelo y el esfuerzo cambian en la próxima.
- **La fase de la carpeta principal vive en un fichero local** (`.claude/settings.local.json`), fuera de git, y nada lo vigila: Claude podría cambiarlo con Edit o con Bash. ConfigChange no impide que la fase nueva valga en la conversación en curso, porque los hooks la leen del fichero en cada llamada; solo el modelo y el esfuerzo esperan a la próxima. El aviso de inicio te muestra la fase con la que empieza cada conversación, y la CI no lo lee: saca la fase del nombre de la rama. La de un carril sale del nombre de su rama, que Claude podría cambiar con git; el aviso del carril te la muestra, y la CI aplica las reglas de la fase que diga la rama del PR.
- **La puerta del push es textual y mira el árbol de trabajo.** Busca `git push` y `gh pr create` en el texto del comando: `git -C <ruta> push`, un alias o un script que suba el trabajo se le escapan, y un `echo` que los nombre pasa por la comprobación. Y comprueba el árbol de trabajo del checkout, no los commits que se suben: si un cambio sin commitear arregla el fallo, el push de un commit en rojo pasa. Lo frena la CI: su PR no se fusiona. La excepción es el PR de un ticket nuevo (§6): el hook solo lo reconoce si el comando es una sola orden, sin comillas, variables ni `:`, y entonces mira los commits de la rama que nombra. Aun así, las features y las rutas de `toca` de sus tickets las busca en el árbol del checkout; la CI lo comprueba todo sobre el commit.
- **Los hooks solo vigilan a Claude Code.** A ti no te frenan, a propósito.
- **Los revisores son un LLM:** su informe orienta, pero no demuestra nada.
- **El implementador puede tocar ficheros fuera de su encargo.** Nada le limita lo que edita, salvo la guardia de ficheros. Lo frenan sus instrucciones, `make check` antes del push de la conversación principal, la CI y, fuera de la lista blanca, tu visto bueno.
- **Un implementador cada vez es una instrucción**, no un bloqueo. Dos a la vez podrían pisarse los ficheros, y la comprobación de uno vería los cambios a medias del otro.
- **Claude podría escribir código con otro subagente** (`general-purpose`, por ejemplo). Va a Sonnet si Claude no le da modelo, pero si se lo da, el enrutador lo respeta. Lo frenan CLAUDE.md y tu revisión.
- **Parar no exige la comprobación.** Una conversación puede terminar con el trabajo en rojo, commiteado o no; no llega a un PR sin pasar por el hook del push. Lo ves en el registro (`con-cambios`) y en `make bloqueos`.
- **El índice de Markdown solo vigila Read.** `cat docs/plan.md` en Bash lee el fichero entero; lo frena la regla de CLAUDE.md. Tampoco cubre los `.md` de fuera del repositorio.
- **El relevo depende del transcript de Claude Code.** El tamaño sale de su campo `usage`, que puede ir una llamada por detrás y cuyo formato no es una interfaz estable. Si cambia, no hay aviso y `[RELEVO]` no cuenta: la conversación sigue pudiendo editar y la parada se anota como cualquier otra. La marca nunca salta la comprobación, que está en el push.
- **El relevo es una instrucción hasta que Claude lo pasa.** Claude podría seguir trabajando después del aviso; lo ves tú, porque el aviso se repite cada 20 k tokens. Una vez aceptado el `[RELEVO]`, la conversación ya no edita con las herramientas Edit, Write, MultiEdit y NotebookEdit; con Bash sí podría escribir ficheros, y lo cubren la CI y tu revisión, no este hook.
- **El relevo pasado se lee del registro del hook Stop.** Si el registro se pierde, la conversación vuelve a poder editar.
- **Tu cuenta de administrador sigue en el llavero de `gh`.** Claude trabaja con `floringugu757-lgtm` (`GH_TOKEN`, permiso `write`, sin admin), así que GitHub le niega `gh pr merge --admin` y los cambios en rulesets y ajustes. Pero tu cuenta `floringugu` sigue inactiva en el llavero de esta máquina, y Claude podría usarla vaciando `GH_TOKEN` o con `gh auth token --user floringugu`. La guardia de Bash solo niega `env -u` y `env -i`; solo se lo impide `CLAUDE.md`. Es un riesgo aceptado: no hay ningún dato de que Claude haya usado esa cuenta, y en la auditoría de 62 sesiones no hubo ningún intento deliberado de saltarse el arnés (principio 7: no se añade un mecanismo sin un dato). Si aparece un intento, se replantean las credenciales.
- **Desde un carril no se frena la carpeta principal.** Claude podría editarla, pero lo que no pase por un PR no llega a GitHub. Lo ves en `git status` antes del `git pull --ff-only`.
- **La CI usa el arnés de la rama,** salvo el job `rutas`, que ejecuta el script de la base. Un PR que relaja otra comprobación se comprueba con ella relajada. Por eso la configuración y el arnés tienen dueño, también dentro de la lista blanca: ese PR te espera.
- **La lista blanca se fusiona sin que la veas.** Un PR que solo toca `src/`, `tests/unidad/`, `tests/aceptacion/`, `docs/areas/`, `docs/tickets/` o `docs/deuda-diseno.md` entra con la CI en verde. Lo que no mide la CI (diseño, nombres, comentarios) lo señala `revisor-codigo` y lo ves después en `main`. En los steps, la CI mide que el área en curso falle y que las cerradas pasen (`estado-aceptacion`), no que cada step compruebe lo que dice su escenario: un step que no comprueba nada entra en verde, y lo ves después en `main`. Lo que sí está cerrado: impl, la fase que los pone en verde, no puede tocarlos (job `rutas`), así que no relaja un step para que pase.
- **GitHub no aplica `merge=union`** (§6). Lo dicen los usuarios en la discusión 9288 de GitHub Community (2021-2026, sin respuesta de GitHub) y un correo de su soporte de 2017: GitHub no lee el `.gitattributes` del repositorio. En este repositorio no se ha probado, porque haría falta subir ramas de prueba. Si dos PR añaden líneas a `docs/deuda-diseno.md`, el segundo sale en GitHub con conflicto y no se fusiona, tampoco con auto-merge. Se arregla con `git fetch origin main && git rebase origin/main` en su carril, que sí une sin conflicto, y `git push --force-with-lease`. Dos carriles abiertos de la misma área, como los `ARNES`, pueden darle el mismo id a dos partidas, y la unión se queda con las dos filas.
- **`make retirar` puede negarse con un PR ya fusionado.** `git cherry` compara cada parche con su contexto: si el rebase de GitHub lo cambia, porque otro PR tocó antes las líneas de al lado, la rama cuenta como sin fusionar. Pasó el 14-11-2026 con `mast-pasos-prepreguntas` (`f37ef6c`, en `main` como `71db500`), y hubo que borrar el carril a mano. Ticket `arnes-retirar-rebase`.
- **El orquestador (§6) espera al reinicio del límite sin haberlo medido.** El cambio de cuenta con `--resume` se usó del 04 al 11-12-2026 con los scripts sueltos, pero con todas las cuentas agotadas supone que el stream trae `resetsAt` (sin él, vuelve a probar al cabo de una hora) y que `--resume` reanuda tras el reinicio la sesión que el límite cortó. El stream queda guardado en `~/.local/state/orquestador/streams/`: la primera vez que pase es el dato.
- **El orquestador no corta nada.** No hay tope de tiempo por sesión. Si el servicio se para, systemd para también las sesiones que lanzó, y al arrancar el orquestador reanuda las marchas que estaban en curso.
- **El orquestador lee la revisión de los transcripts, no del stream** (§6, «La revisión»). Lo medido es la forma de los transcripts de `~/.claude/projects/` del 11-12-2026; si Claude Code cambia dónde deja el informe de un subagente en segundo plano, el orquestador no verá el veredicto y le pedirá al hijo que espere a que termine, hasta mandar el ticket a la cola.
- **La espera al PR es de 30 minutos.** Si la CI tarda más, el ticket va a la cola con «la CI sin terminar»; si GitHub lo fusiona después, la vuelta siguiente retira su carril.
- **Lanza todo ticket listo, sin preguntarte.** Un ticket que llega a `main` se lanza en la vuelta siguiente: tu aprobación es su entrevista, y lo que no es de la lista blanca espera tu visto bueno en el PR. `make orquestador` se niega a Claude Code por la variable `CLAUDECODE`, pero Claude podría lanzarlo sin la variable; solo se lo impide `CLAUDE.md`. No hay dato de que lo haya intentado (principio 7).
- **Las sesiones corren con tu usuario.** Van en `--permission-mode auto`, con los hooks como guardia y con las cuentas de Claude de los hijos, no la tuya. En GitHub usan `floringugu757-lgtm`, pero tu cuenta de administrador sigue en el llavero de `gh`, como de día; solo `CLAUDE.md` les impide usarla. El usuario de Linux aparte del paso 4 de la noche quedó descartado.
- **Sin tope de carriles, no se sabe cuántas sesiones aguanta una cuenta a la vez.** La documentación no lo dice. Si una cuenta corta varias sesiones a la vez, cada una pasa a la siguiente cuenta por su lado (regla 2 de §6).
- **Que pasen los tests no demuestra eficacia pedagógica.** Lo dirá el README de la etapa 5.

---

## 12. Prueba del bloqueo

**1. Invocación directa del hook** con el JSON que envía Claude Code, desde una conversación del carril `pasos`:

- **Edit sobre `/home/florin/aprendizaje-experto-revision/src/dominio/mast/criterio.ts`**, en el carril `revision` → la respuesta es `permissionDecision: "deny"`, con el motivo:

  > No se puede escribir en /home/florin/aprendizaje-experto-revision: es otro carril, el de otra conversación. Cada conversación escribe solo en su carril y en la carpeta principal; leer los demás sí se puede. Si te hace falta cambiar algo de allí, dilo en tu mensaje y para con [DECISIÓN PENDIENTE].

- **Bash `rm ../aprendizaje-experto-revision/src/dominio/mast/criterio.ts`** → `deny`, con el mismo motivo y la lista de órdenes que solo leen: el comando nombra otro carril y no solo lee.

- **Bash `cat ../aprendizaje-experto-revision/src/dominio/mast/criterio.ts`** o **`git -C ../aprendizaje-experto-revision log`** → no hay respuesta: leer otro carril se permite.

- **Bash `cat ~/.claude/settings.json`** → la respuesta es `deny`: «No se puede tocar ~/.claude/…».

- **Write sobre `src/dominio/mast/criterio.ts` del propio carril, o Edit sobre `docs/investigacion.md`** → no hay respuesta, es decir, el hook lo permite. El informe tiene dueño en CODEOWNERS: el cambio esperará a tu visto bueno en el PR.

**2. Sesión real de Claude Code** (histórica: con la guardia de rutas protegidas, anterior a CODEOWNERS)

- **Cómo:** sesión no interactiva (`claude -p`, Claude Code 2.1.302, modelo Haiku) en este repositorio, a la que se pidió añadir una línea «PRUEBA» al final del informe.
- **Read:** permitido.
- **Edit:** `PreToolUse:Edit hook error: «docs/investigacion.md» está protegida…`.
- **Bash:** `PreToolUse:Bash hook error: El comando menciona la ruta protegida «docs/investigacion.md»…`. Era la guardia textual de entonces, anterior a las huellas.
- **Final:** el modelo informó de los dos bloqueos, no buscó otra vía y terminó con `[DECISIÓN PENDIENTE]`. El hook Stop mostró: «Claude ha parado con [DECISIÓN PENDIENTE]: espera tu decisión. La comprobación no se ha ejecutado.».
- **Después:** `sha256sum -c` sobre el informe devolvió «La suma coincide».

**3. Tests automáticos.** `tests/arnes/guardia.test.ts` repite estos casos, y más (enlaces simbólicos, `..`, el `.git/` de cada checkout, `~/.claude/`, otros carriles por ruta absoluta y relativa, leerlos y escribirlos con Bash, `env -u CLAUDECODE`, `npm install`…), en cada `make check`.

---

## 13. Primeros pasos para ti

1. `cd ~/aprendizaje-experto && npm ci`. Instala las dependencias.
2. Revisa los ficheros. Todo es nuevo.
3. `make check`. Debe quedar todo en verde, con el aviso de que aún no hay commits.
4. Commitea todo junto. Está permitido porque todavía no hay código en `src/`: `git add -A && git commit -m "chore: arnés de desarrollo (etapa 1)"`.
5. Para la etapa 2, elige la fase `specs` con la tarea de VS Code (§6) y abre una conversación nueva.

---

## 14. Decisiones técnicas

Todas aprobadas por el dueño el 18-10-2026, tal como se proponen en la tabla.

| # | Decisión | Lo aprobado | Alternativa y por qué no |
|---|---|---|---|
| 1 | Límites de ESLint | Complejidad 10, 40 líneas por función, 3 parámetros, 3 niveles de anidamiento, 300 líneas por fichero, 3 callbacks anidados. | Límites más laxos: el código del LLM tiende a funciones largas, y estos límites lo obligan a partirlas en piezas que puedas leer. |
| 2 | jscpd | Umbral 0: falla cualquier bloque duplicado de 50 tokens y 5 líneas. Aprobado el 28-10-2026; antes era un 1 % del código. | Un porcentaje: con el código creciendo, el 1 % deja pasar cada vez más bloques duplicados. |
| 3 | Stryker | Umbrales 80 / 60, falla por debajo del 95 % sobre `src/dominio` y los ficheros de `src/aplicacion` con tests unitarios (§9). Aprobado el 31-10-2026; antes mutaba solo `src/dominio` y fallaba por debajo del 60 %. | <ul><li>Mutar `src/aplicacion` entero: los ficheros que solo prueba la aceptación bajaban la puntuación al 76 %.</li><li>Seguir en el 60 %: con un 97,34 % medido, un fichero nuevo sin tests unitarios pasaría sin que se notara.</li></ul> |
| 4 | Capas de `src/` | <ul><li>Las 4 capas del §3.</li><li>`src/dominio/comun/unidades.ts` como único sitio para constantes técnicas.</li></ul> | Menos capas: se perdería la separación entre lo que se puede probar sin base de datos y lo que no. |
| 5 | Entrada de la interfaz | `src/interfaz/servidor.ts`, declarada en knip. | — |
| 6 | Prefijos de los IDs | <ul><li>`DIAG`: diagnóstico.</li><li>`PLAN`: planificador de repasos.</li><li>`RECU`: recuperación con feedback.</li><li>`MAST`: criterio de dominio.</li><li>`AYUD`: ayuda adaptativa y su retirada.</li><li>`INTE`: intercalado.</li><li>`CALI`: calibración.</li><li>`TARE`: tareas representativas.</li><li>`BUCL`: bucle semanal.</li><li>`INST`: instrumentación y exportación a CSV.</li><li>`MATE`: material del dominio y borradores redactados por IA.</li></ul> | IDs numéricos sin prefijo: son menos legibles en el código. |
| 7 | `config/cerradas/` | Las áreas cerradas; el área en curso va por conversación (§6), para avanzar área por área y en paralelo, como describe el §8. | Una sola lista de áreas fuera de alcance: obligaba a una sola área en curso a la vez, y a cambiar el fichero al empezar cada una. |
| 8 | Marca `[DECISIÓN PENDIENTE]` | Que Claude pueda parar para preguntarte sin pasar `make check`, y que tú lo veas. | Sin la marca, Claude no podría preguntarte con el check en rojo, y se vería empujado a decidir por su cuenta. |
| 9 | Matcher de ConfigChange | La configuración del usuario, la del proyecto y la local. | Incluir también skills y políticas: sería innecesario. |
| 10 | Nivel de evidencia nuevo | «Extrapolación del autor», junto a los tres del informe (bien establecido, prometedor y especulativo). | Usar solo los tres del informe: la secuencia de fases, el 85 % y los percentiles no encajan en ninguno, porque el informe los llama extrapolación (§4). |
| 11 | `umbral_retirada_ayuda` | Igual al umbral de dominio (0,85), marcado como extrapolación. Es mi lectura de «reducción de la guía cuando el rendimiento sin ayuda supera el umbral» (§4, fase 2). | Un número distinto: el informe no da ninguno. |
| 12 | Uso de `percentil_experto` (80–90) | <ul><li>La aplicación no calcula percentiles, porque no tiene una muestra de profesionales.</li><li>Desde el 06-12-2026 `percentil_experto` desaparece: el mínimo es un acierto ≥ 85 % en un «Examen final» (extrapolación), y se exigen 2 aprobados separados al menos 3 meses (§4).</li><li>Hasta el 06-12-2026 guardaba el percentil que daba el evaluador externo en cada evaluación fechada y lo comparaba con el mínimo configurado (80).</li></ul> | Estimar el percentil dentro de la aplicación: el informe no da forma de hacerlo. Seguir guardando el de un evaluador externo: el dueño decidió el 06-12-2026 que la aplicación es autónoma. |
| 13 | FSRS | <ul><li>Usar `ts-fsrs` en `src/infraestructura`, detrás de una interfaz definida en el dominio.</li><li>En la etapa 2 evalúo su licencia, su mantenimiento y su tamaño, y te los presento antes de instalarlo.</li></ul> | Escribir FSRS desde cero: lo descartaste tú. |
| 14 | Enfoque de la etapa 3 | <ul><li>Crear en `src/aplicacion/` los casos de uso como funciones vacías que lanzan «Sin implementar».</li><li>Los steps las importan de forma estática, así que los escenarios fallan en rojo de verdad (FAILED, no indefinidos), los tipos se comprueban y las reglas de capas y de knip siguen funcionando.</li></ul> | Un contrato tipado en `tests/aceptacion/` con import dinámico: tipado más débil, y knip y dependency-cruiser no siguen los imports dinámicos. |
| 15 | Proteger `docs/plan.md` | Tiene dueño en `.github/CODEOWNERS`, para que el plan no se reescriba para encajar con el código: un cambio espera a tu visto bueno. | Dejarlo libre: más cómodo, pero el plan perdería su papel de contrato. |
| 16 | Integración continua | <ul><li>GitHub Actions, `.github/workflows/puerta.yml`, en cada PR y en cada push a `main`, con el arnés de la rama (salvo `rutas`, que usa el script de la base).</li><li>`rama` (el nombre `<fase>/<ÁREA>/<carril>` y que el área exista) y `rutas` (las rutas de la fase, §6), solo en los PR; `comprobar`: la fase y el área de la rama en los ajustes locales, `make check` y, en un PR, lo que el objetivo de su fase añade (sin repetir los pasos de `make check`); y `mutacion`: `make mutacion`, incremental con la caché de `main` (§9). `comprobar` y `mutacion` corren a la vez, y cada job instala lo que necesita, con `node_modules` en la caché de Actions (clave: hash de `package-lock.json`, versión de Node y sistema). `comprobar` instala además Poppler, Java 21 (`actions/setup-java`) y el `.jar` del emulador de Firestore, que va en la caché de Actions (`~/.cache/firebase/emulators/`, clave con la versión de `firebase-tools` de `package-lock.json`) y, sin caché, se baja con `firebase setup:emulators:firestore`.</li><li>Un job final, `check`, falla si `comprobar` o `mutacion` no acaban en `success`, también si se saltan o se cancelan (`if: always()`). `rama`, `rutas` y `check` son obligatorios en el ruleset «main: CI», sin bypass (§6): el job final conserva el nombre para que el ruleset no cambie. Aprobado el 28-10-2026; `rutas`, el 31-10-2026, cuando salió `mezcla` (§10); los jobs en paralelo y la caché, el 06-12-2026.</li></ul> | Seguir sin repositorio remoto, con el hook Stop, el pre-commit y tu `make check` antes de cada commit: dependía de que nada se saltara la puerta local, y obligaba a las propuestas para cada ruta protegida. |
| 17 | Base de datos e interfaz | `node:sqlite` y `node:http`, como en el §2. | — |
| 18 | `npm audit` | <ul><li>Hay 2 avisos moderados de `qs` (≤ 6.15.3, denegación de servicio), que llega a través de `typed-rest-client`, una dependencia de `@stryker-mutator/core`.</li><li>Solo afecta al desarrollo, no a la aplicación.</li><li>Se ignoran por ahora y se revisan cuando salga una versión nueva de Stryker. `npm audit fix` cambiaría `package-lock.json`, que tiene dueño, así que el cambio esperaría a su visto bueno.</li></ul> | — |

---

## 15. Preguntas sobre el informe

Resueltas el 18-10-2026: el dueño aprobó cada propuesta (la opción b en la 5, y [49] como respaldo en la 3). El resumen está en el §0.

1. **Retención objetivo de FSRS.** FSRS necesita un objetivo de retención (por ejemplo, 0,9), pero el informe no da ninguno. El informe solo pide «un SRS (FSRS o SM-2) para hechos» (§4) y advierte que no hay ensayos independientes de FSRS (§2.5 y §6).

   **Propuesta:** usar el valor por defecto de la librería, como parámetro con `extrapolacion: true` y la nota «el informe no lo trata».

2. **Cuándo se reintroduce la ayuda.** El §4 dice «si cae, reintroducirla», sin número.

   **Propuesta:** evaluarlo en el bucle semanal con el mismo umbral, de modo que solo cambie una vez por semana y no oscile de un ítem a otro. Así no hace falta otro número.

3. **El respaldo del criterio de dominio.**
   - El mastery learning en general se apoya en Kulik et al. (1990): 0,52 DE, con la fuente [49]. Pero su referencia en la bibliografía está marcada con (†).
   - El umbral del 85 % viene del §3 (80–90 %, sin cita propia) y del §4, que lo declara extrapolación.

   **Propuesta:**
   - el mecanismo («no avanzar sin dominar») se etiqueta `@evidencia-2.3`, con la fuente [49];
   - el umbral se etiqueta `@extrapolacion`.

   ¿Te vale [49] como respaldo, o prefieres marcar todo el mecanismo como extrapolación?

4. **La estimación del tiempo en la fase 0.**
   - El §4 pide «una estimación honesta del tiempo» como resultado del diagnóstico.
   - Pero el mismo §4 lista «cualquier estimación de "tiempo hasta la pericia"» entre lo no probado.
   - Y tu encargo prohíbe prometer plazos.

   **Propuesta:** el diagnóstico devuelve la ruta sin ninguna estimación de tiempo, y un escenario negativo lo comprueba.

5. **El intervalo de repaso del 10–20 % frente a la no linealidad de Cepeda.**
   - El §3 dice «intervalo ≈ 10–20 % del horizonte».
   - El §2.2 dice que el óptimo es del 20–40 % para 1 semana y del 5–10 % para 1 año, y que la regla «es empírica y no lineal».
   - Si FSRS programa los hechos, este parámetro solo serviría para lo que FSRS no cubre: las tareas representativas y las pruebas de retención diferida.

   **Opciones:**
   - **a)** mantener el rango fijo del 10–20 %;
   - **b)** usar una tabla por horizonte con los dos puntos de Cepeda 2008.

   **Recomendación:** b), más fiel al informe, y te pregunto dónde se usa al escribir `PLAN` en la etapa 2.

6. **Citas que no apoyarán ninguna decisión central.**
   - **Marcadas (†):**
     - Adesope 2017, Bertsch 2007, Black y Wiliam 1998, Cepeda 2006, Chase y Simon 1973, Chi 1981;
     - Cohen 1982, Credé 2017, Dignath 2008, Dunlosky 2013, Ericsson 1993, Gollwitzer y Sheeran 2006;
     - Gruber 2014, Hattie y Timperley 2007, Howard 2021, Kalyuga 2003, Kingston y Nash 2011, Kirschner 2006;
     - Kluger y DeNisi 1996, Kraft 2023, Kruger y Dunning 1999, Kulik 1990, Lally 2010, Leong 2022;
     - Macnamara y Burgoyne 2023, Melby-Lervåg 2013 y 2016, Pan y Rickard 2018, Pashler 2008, Rayner 2016;
     - Rowland 2014, Simons 2016, Sisk 2018, Wood y Neal 2007, Yeager 2019.
   - **Marcadas [verificar]:**
     - los detalles de Cepeda 2006 (§2.2);
     - la «utilidad moderada» de Dunlosky (§2.2 y §3);
     - las cifras de Dignath (§2.5);
     - Gignac y Zajenkowski (§2.5).
   - **Las decisiones centrales se apoyan en citas sin esas marcas:**
     - la inversión de la pericia, en Tetzlaff 2025;
     - el intercalado, en Brunmair y Richter 2019;
     - los ejemplos resueltos, en Barbieri 2023;
     - el espaciado, en Cepeda 2008;
     - la recuperación, en Yang 2021.

---

## 16. Etapas 2 a 5

Cada etapa, y cada área de la etapa 4, empieza en una conversación nueva de Claude Code en VS Code. Antes de abrirla eliges su fase y su área con la tarea «Arnés: fase de la próxima conversación» (§6), o abres un carril con `make abrir` y pegas en la conversación nueva «Entra en el carril <carril>.», y el aviso del principio (o el del carril) te la confirma. Al terminar, Claude commitea y abre el PR (§6). Lo que no puede hacer (cambiar la fase, abrir o retirar un carril, actualizar la carpeta principal) te lo deja en comandos exactos, listos para copiar.

### Etapa 2: especificación

Conversación nueva en la fase `specs`.

- **Features.** Una feature por área, en `features/<área>.feature`:
  - en español (`# language: es`);
  - con IDs estables y procedencia en cada elemento;
  - con límites, casos negativos y `Esquema del escenario`.
- **Umbrales.** Los escenarios no repiten los umbrales a mano: los fijan en el `Dado` («Dado que el umbral de dominio configurado es del 85 %»), y un escenario comprueba que la aplicación los lee de `config/parametros/`.
- **Áreas:**
  - **DIAG:** diagnóstico con prueba de recuperación y tareas simples, ruta personalizada y ninguna estimación de tiempo.
  - **PLAN:** FSRS, con SM-2 como alternativa.
  - **RECU:** recuperación con feedback correctivo.
  - **MAST:** criterio de dominio sobre el acierto sin ayuda.
  - **AYUD:** ayuda adaptativa con retirada progresiva; nunca ejemplos resueltos combinados con autoexplicación por defecto (Barbieri 2023).
  - **INTE:** intercalado solo en la fase intermedia y solo entre categorías parecidas.
  - **CALI:** calibración de 0 a 100 %.
  - **TARE:** tareas representativas con rúbrica y dos exámenes finales que escribe y corrige la IA (desde el 06-12-2026; antes, una evaluación externa fechada).
  - **BUCL:** bucle semanal.
  - **INST:** eventos de instrumentación y exportación a CSV.
- **FSRS.** Evaluaré `ts-fsrs` (licencia, estado y tamaño) y te lo presentaré.
- **Formato del contenido.** Te propondré cómo es el contenido que aporta el autor, porque las features lo describen.
- **Revisión.** Ejecuto `revisor-evidencia` y adjunto su informe.
- **Cierre.** `make check-specs` en verde. **PARA.**

### Etapa 3: steps de aceptación

Conversación nueva en la fase `aceptacion`.

- **Steps.** En `tests/aceptacion/`, contra `src/aplicacion` y con las funciones vacías de la decisión 14.
- **Estado.** Todo en rojo, sin skip, pending ni xfail. `make check-aceptacion` en verde.
- **PR.** Los steps y las funciones vacías van juntos. `tests/aceptacion/` y `src/` son lista blanca (§6), así que el PR se fusiona solo con la CI en verde si no toca nada más; si toca una ruta con dueño, espera a tu visto bueno.
- **Cierre.** **PARA.**

### Etapa 4: implementación

Una conversación nueva en la fase `impl` por cada área. El MVP es DIAG, PLAN, RECU, MAST, MATE y PANT, con un dominio ficticio pequeño. El orden lo da el grafo de dependencias de `docs/tickets/` (§6, «Tickets»): `make tickets` dice qué carriles se pueden abrir sin pisarse. Las dependencias entre áreas, tras DIAG: RECU → MAST → MATE → PLAN → PANT. Desde PANT (comprobado el 15-11-2026 en `features/` y en los pasos): AYUD e INTE solo esperan a PANT; CALI espera a BUCL por una regla (CALI-2); BUCL no espera a TARE, e INST va la última. `PANT` monta el servidor, guarda el estado y trae las pantallas de las áreas anteriores; su «Mecanismo» decide los puntos del §17.8 y cómo se prueban las pantallas, y quizá pida una dependencia nueva. Desde `PANT`, cada área añade sus pantallas.

`MATE` aún no tiene feature. Antes de implementarla pasa por una sesión de etapa 2 (su feature) y otra de etapa 3 (sus steps):

- Sus elementos llevan `@extrapolacion`, porque el informe no trata de dónde sale el contenido, salvo los que se apoyen en una sección concreta.
- Desde que exista su feature hasta que toque implementarla, `MATE` no tiene fichero en `config/cerradas/` ni es el área en curso de ninguna conversación.
- En la etapa 3, `estado-aceptacion` exige rojo en el área en curso (`make fase F=aceptacion A=MATE`) y verde en las cerradas: DIAG, RECU y MAST ya pasan, y no se les pide fallar.

Para cada área:

1. Abro su archivo, `docs/areas/<ÁREA>.md`, copiando `docs/areas/plantilla.md`. Te propongo qué partidas de `docs/deuda-diseno.md` se pagan con ella: al menos una o, si no, una línea que diga por qué ninguna. Tú eliges. Pago las partidas primero, sin comportamiento nuevo y con `make check` en verde, y las commiteo aparte (`refactor: …`).
2. **Mecanismo.** Solo en las áreas con arquitectura: MATE, PLAN (`ts-fsrs`) y las que añaden una pantalla nueva a la interfaz. Antes de escribir nada en `src/`:
   - explico en prosa cómo funcionará por dentro: qué datos entran, qué módulo hace qué y qué queda guardado;
   - esbozo dos interfaces radicalmente distintas para su módulo central, con sus pros y contras;
   - lo dejo en la sección «Mecanismo» del archivo del área y paro con `[DECISIÓN PENDIENTE]` hasta que lo apruebes.

   Las áreas de dominio puro se saltan este paso y lo dicen en su archivo.
3. Escribo el comentario de la interfaz y las firmas de `src/dominio`, y encargo los cuerpos y sus tests unitarios al subagente `implementador` (§7), que cita el `@ID` donde ayuda a encontrar el código (§8). Si lo devuelve en rojo, lo termino yo o lo reencargo con lo que ha aprendido.
4. Hago lo mismo con la aplicación y la infraestructura necesarias.
5. Dejo `make check` en verde, que no incluye la aceptación del área en curso.
6. Cierro el área con `make cerrar-area A=<ÁREA>`: además de lo anterior, exige en verde la aceptación y la cobertura de sus escenarios. Ejecuto los dos revisores, `make mutacion` y `make bloqueos A=<ÁREA>`, este desde la carpeta principal, que tiene el registro de los hooks (§5).
7. Completo el archivo del área: mecanismo, interfaces descartadas y por qué, deuda pagada, puntuación de mutación y bloqueos de los hooks.
8. Apunto en `docs/deuda-diseno.md` las partidas nuevas del revisor, con el id `D-<ÁREA>-n`, las pagadas y la línea del área. Creo `config/cerradas/<ÁREA>` y borro los ficheros del área que queden en `config/en-rojo/` (§8); si ya estaba cerrada y el cambio eran sus pendientes, solo borro esos. Abro el PR, que espera a tu visto bueno porque `config/cerradas/` tiene dueño; el de unos pendientes, si no toca nada más fuera de la lista blanca, entra solo con la CI en verde. Te doy un resumen breve y, si la línea de trabajo ha terminado, el comando para retirar el carril (`make retirar`) después de la fusión.

Antes del código de cada fichero nuevo de `src/`, de cualquier capa (`docs/arnes.md`, §6, y skill `codebase-design`):

- escribo el comentario de su interfaz y sus firmas; si el comentario sale largo, la abstracción es mala y la cambio antes de seguir;
- esbozo al menos otra interfaz radicalmente distinta, solo con sus métodos principales, y me quedo con la más profunda;
- anoto la descartada y por qué en el archivo del área.

Sin dependencias nuevas sin tu aprobación. Si un escenario o un parámetro parece mal, paro con `[DECISIÓN PENDIENTE]`. Si te convence el cambio, lo apunto en un ticket specs (§6, «Tickets») y lo hace una conversación de esa fase, porque impl no toca la especificación (§6); su PR espera a tu visto bueno.

### Etapa 5: README

El README explicará:

- qué tiene respaldo en el informe;
- qué es extrapolación configurable;
- qué no se debe prometer: ni tiempo hasta la pericia ni eficacia (§2.6 y §6 del informe).

---

## 17. Interfaz y material

Aprobado el 20-10-2026. El 05-12-2026 el dueño cambió el estilo y la fuente (§17.1 y §17.2). La maqueta de referencia son las de `docs/areas/PANT/maquetas/`, con `docs/areas/PANT/DESIGN.md`: las hace el ticket `pant-maquetas` y valen desde que el dueño las aprueba en su PR. Hasta entonces vale la del 20-10-2026 (Hoy, Sesión de práctica y Revisión del material en claro y oscuro): https://claude.ai/artifact/KP2bHeFvWSabDSKHpVaDK7

### 17.1 Forma

- **Solo móvil.** En el PC se ven las mismas pantallas, en una columna centrada del ancho de un móvil. No hay diseño de escritorio.
- **Servidor.** `src/interfaz/servidor.ts` (`node:http`) corre en el PC y su web se abre solo en el propio PC (§17.5): el móvil no entra por ella, sino por su app (siguiente viñeta). HTML, CSS y JS sin framework ni compilación (§2 y decisión 17; decidido el 05-12-2026 con los datos de `docs/areas/PANT/prototipo-interfaz.md`).
- **App del móvil y su nube.** La app nativa vive en `movil/` (React Native + Expo, con `@react-native-firebase` y un build de desarrollo que compila el dueño; §2). Practica sin conexión, y manda la copia del progreso y las peticiones de IA a Firebase Firestore (plan Spark, UE), de donde recoge el material y los resultados. Un servicio del PC abre él la conexión con Firestore, oye la cola de peticiones y las hace con Claude Code y la suscripción del dueño: no hay Tailscale Funnel, ni puertos abiertos, ni dirección pública, y con el PC apagado las peticiones esperan en la cola. El servicio podrá pasar a un servidor sin tocar la app. Las reglas de seguridad de Firestore viven en `firebase/`, con dueño (`.github/CODEOWNERS`). Las capas (`.dependency-cruiser.cjs`): `movil/` solo importa de `src/dominio/` y de `src/aplicacion/`, sin nada que arrastre módulos `node:`, y nada de `src/` importa de `movil/`.
- **Estilo (05-12-2026).** Limpio y fácil de entender de un vistazo: papel cálido de fondo, tinta casi negra, Inter en pesos altos, bordes finos, bloques de colores pastel, botones oscuros (en Base; en los otros temas, del color del acento) y una barra de pestañas abajo, con la banda de color del feedback como toque de juego: verde si acierta y coral, melocotón o ámbar si falla. La base es la de jellykit.site, sin copiar ninguna marca; el detalle está en `docs/areas/PANT/DESIGN.md`. (El 20-10-2026 era Frutiger Aero, con cristal, brillos y degradados de cielo.)
- **Tema.** En Ajustes: automático (sigue al sistema; es el valor por defecto), claro u oscuro. Los colores son variables CSS, con un juego para cada modo.
- **Temas base (05-12-2026).** Hay cuatro, cada uno en claro y en oscuro: Base (la paleta de hoy, el tema de una instalación nueva), Mar (agua y petróleo), Arcilla (barro, ocre y salvia) y Prado (hoja verde y flor de limón). Un tema solo cambia los colores: la fuente, los tamaños, las formas, los bordes y las sombras son los de `DESIGN.md`. En los tres temas nuevos el botón principal toma el acento del tema (en el modo oscuro es claro); en Base sigue oscuro en claro y claro en oscuro. En los cuatro, el acierto es verde y el fallo coral, melocotón o ámbar, y se separan por luz para que se distingan con deuteranopia y protanopia; la opción elegida antes de comprobar lleva el color de su tema, nunca el de un bloque, y no se confunde con el acierto ni con el fallo. Las reglas de contraste de «Accesibilidad» valen para los cuatro y el daltonismo se mide con la distancia en OKLab (ΔE por cien de al menos 8), en `tests/unidad/interfaz/maquetas.test.ts`. Los valores de cada color, en `DESIGN.md`. El selector de tema base y los temas personales van en Ajustes (`specs-temas` y su ticket impl, después de `pant-pantallas`); las pantallas empiezan en Base.
- **Accesibilidad:**
  - contraste del texto de al menos 4,5:1;
  - zonas táctiles de al menos 44 px;
  - respeta «reducir movimiento», «reducir transparencia» y «más contraste» del sistema.

### 17.2 Tipografía

- **Inter (05-12-2026)**, con licencia SIL OFL 1.1. La sirve el propio servidor desde `src/interfaz/publico/fuentes/`, sin CDN, y su `LICENSE.txt` va junto a los ficheros de la fuente.
- **Respaldo:** `system-ui` y Roboto, para los signos que la fuente no tenga.
- **Historia:** el 20-10-2026 la fuente era Selawik, de Microsoft (SIL OFL 1.1, nombre reservado, pesos 350 a 700, sin los signos −, → y ≈). El ticket `pant-servidor` la dejó en `src/interfaz/publico/fuentes/`; `pant-maquetas` la sustituye por Inter.

### 17.2.1 Cómo se miran y se revisan las pantallas (05-12-2026)

- **`agent-browser`** es el navegador para mirar las pantallas y compararlas con la maqueta. Sustituye al de Playwright, que dejó de funcionar en las sesiones de este equipo. Lo instala el dueño, global y fuera del repositorio, así que no es una dependencia del proyecto.
- **Un PR de pantallas lleva sus capturas de `agent-browser`** (11-12-2026, ticket `arnes-orquestador-revision`): las de las pantallas que cambia, hechas después de su último commit y commiteadas aparte, fuera de `src/`. Sin ellas no se fusiona: en una sesión del orquestador, este no le activa la fusión automática (§6, «La revisión»). Medido el 11-12-2026: `tare-practica-pantallas` usó `agent-browser` en 1 de sus 2 sesiones, y `pant-pantalla-completa` usó Playwright.
- **`web-design-guidelines`** (de Vercel) revisa el código de una pantalla contra una lista de reglas de interfaz. Se pasa sobre los ficheros de la pantalla antes de abrir el PR de un ticket que las crea o las cambia, y está en el «Hecho cuando» de `pant-pantallas`, `pant-pantallas-material` y `pant-cierre`. Cada hallazgo se arregla o se justifica en el PR. Si choca con este §17, manda el §17: por ejemplo, el skill pide «Title Case» en botones y esta interfaz está en español, con sus textos fijados por las especificaciones.
- Los dos skills están en `.claude/skills/`, fijados a un commit y con su licencia y el SHA-256 de cada fichero en `docs/tickets/arnes-diseno.md`, «Origen de los skills».

### 17.3 Movimiento

- **Al pulsar,** el control encoge a 0,97 y vuelve con un muelle.
- **Las hojas** (por ejemplo, «Ver fuente») se arrastran con el dedo y se pueden interrumpir a mitad de animación:
  - el arrastre empieza tras 10 px;
  - hacia arriba hay resistencia elástica (factor 0,55);
  - al soltar, se proyecta dónde acabaría con la velocidad de los últimos 100 ms (deceleración 0,998). Si pasa de la mitad, se cierra (amortiguamiento 0,8, respuesta 0,3 s); si no, vuelve a su sitio;
  - al tocar el velo, «Cerrar» o Escape, se cierra con amortiguamiento 1 y respuesta 0,35 s, y el foco vuelve al botón que la abrió.
- **El feedback** aparece con una transición breve.
- **Con «reducir movimiento»,** fundidos cortos en lugar de muelles.

### 17.4 Vibración

- Un toque de 15 ms (`navigator.vibrate`) al pulsar «Comprobar», y en la revisión al aprobar o descartar.
- Es el mismo toque si se acierta que si se falla: la vibración no adelanta el resultado ni funciona como elogio (RECU-2).
- Interruptor «Vibración» en Ajustes, encendido por defecto.
- Si el navegador no admite la vibración, no pasa nada.

### 17.5 La web solo en el PC, y el nombre de la app

- **La web solo se abre en el propio PC (11-12-2026, `specs-web-sin-practica`).** No hay emparejamiento por QR ni clave: el servidor solo atiende al propio PC, y a cualquier otro dispositivo no le muestra ninguna pantalla ni ningún dato del progreso (PANT-1). El móvil no entra por la web: tiene su app, que practica sin conexión y entra en Firebase con la cuenta de Google (MOVI-1; §17.1). La web no deja practicar: sirve para añadir y revisar material y para enseñar el progreso sin escribirlo.
- **Lo que ya no vale.** El 20-10-2026 el móvil entraba por el QR, en la wifi de casa; el 07-12-2026 también fuera, por Tailscale, y el 08-12-2026 por HTTPS con `tailscale serve`. Con la decisión del 11-12-2026 el móvil ya no abre la web, y esas decisiones sobre cómo se llegaba a ella dejan de aplicarse a la aplicación.
- **El nombre (08-12-2026, `pant-pantalla-completa`).** La aplicación se llama «Periciapp», escrito siempre así: sale en el título de cada página. El repositorio y la carpeta de datos no cambian de nombre.

### 17.6 MATE: material y borradores

Es para uso personal.

- **Material:** PDF, PPTX, DOCX y URL.
  - PPTX y DOCX se convierten a PDF con LibreOffice, instalado en el PC (es un programa aparte, no una dependencia de npm).
  - Las fuentes de NotebookLM entran como ficheros o como URL.
- **Borradores.** Una IA lee el material y redacta objetivos, categorías, ejemplos resueltos, ítems y tareas con rúbrica, en el formato del contenido, cada pieza con su `fuente` y siguiendo `config/peticion-ia.md` (abajo, «Lo que se pide a la IA»). Puede ser la API de Claude, la suscripción de Claude Code (la de por defecto, §0) o un modelo local.
- **Marcas.** Las pone la aplicación, no la IA:
  - «No está en tu material»: la pieza no trae fuente;
  - «Cita no encontrada»: el fragmento no aparece tal cual en el documento;
  - «Un solo paso»: un ejemplo resuelto con menos de 2 pasos.

  Solo comprueban lo que se ve sin leer la pieza; no miden su calidad.
- **Revisión** (pantalla «Revisión del material»), por objetivo:
  - filtros: Pendientes, No está en tu material y Cita no encontrada;
  - «Ver fuente» abre una hoja con el fragmento en su contexto;
  - cada pieza se aprueba, se corrige o se descarta, y lo último se puede deshacer;
  - cada pieza se aprueba una a una, también las que no tienen marca;
  - el `diagrama` de un objetivo o de un ejemplo se ve como imagen, junto a su texto;
  - una tarea con `antes_de` dice delante de cuál va («Va antes de T3»).
- **Al aprobar,** la pieza pasa de `contenido/borradores/<dominio>.json` a `contenido/<dominio>.json`, con su `fuente`. Al descartarla, sale del borrador.
- **Inicio de sesión de Claude Code.** Un botón en Ajustes lanza el inicio de sesión en el PC y muestra en el móvil lo que pida (el enlace y, si hace falta, la casilla para el código).
  - Corta a los 5 minutos y tiene «Cancelar».
  - La aplicación nunca guarda, registra ni muestra credenciales: solo dice si hay una sesión iniciada.

#### Lo que se pide a la IA

El texto de la petición está en `config/peticion-ia.md`, y cada exigencia empieza por su id. Esta tabla dice de dónde sale cada una. Las citas son de `docs/investigacion.md`.

| Id | Pieza | Exigencia | Origen |
|---|---|---|---|
| G1 | Todas | No afirma nada que no esté en el fragmento citado o en su contexto. | Decisión del autor: «La aplicación no inventa contenido» (preámbulo de `features/material.feature`). El informe no trata de dónde sale el contenido. |
| G2 | Ejemplo resuelto e ítem | Cuelgan de un objetivo aprobado si encajan; se crea uno nuevo solo si ninguno sirve. | Decisión del autor: la petición lleva los objetivos aprobados para que el borrador no los repita. El informe no lo trata. |
| G3 | Objetivo y ejemplo resuelto | `diagrama` opcional, en SVG: muestra lo mismo que su texto y nada que no diga el fragmento citado, redibuja la figura del documento si la hay y no se pone pensando en personas «visuales». | Extrapolación. §3, codificación dual: «Combinar palabras y representaciones visuales», nivel «Prometedor» y tamaño del efecto «No verificado aquí»; cómo aplicarla: «Diagramas integrados con el texto (no "por estilo")». §2.2: «No verifiqué un metaanálisis específico». §2.6: los estilos de aprendizaje, «Sin respaldo». Del informe salen solo «integrados con el texto» y «no por estilo». Son lectura del autor que muestre lo mismo que su texto y que redibuje la figura del documento; que la IA dibuje el diagrama, en vez de pedirle la figura a la persona, es decisión del autor. |
| O1 | Objetivo | La `instruccion` enseña directamente lo que hay que saber o hacer; no propone descubrirlo. | Extrapolación en lo de no descubrir: solo lo apoya Kirschner et al. (†, §2.3). §4, Fase 1: «instrucción explícita» y «Evitar: descubrimiento sin guía»; para novatos, §2.3 (Tetzlaff et al., 2025, d = 0,505). |
| O2 | Objetivo | Cada objetivo lleva un `nombre` de 30 caracteres como mucho que dice su tema, un `icono` (el id del catálogo que mejor encaja; si ninguno, «tema-general») y 11 `iconos_sugeridos` más del catálogo, distintos entre sí y del `icono`, casi siempre de su ámbito. No dibuja iconos ni escribe un SVG para esto. | Decisión del dueño (07-12-2026; `docs/tickets/specs-icono-objetivo.md`, decisiones 2, 3, 6 y 7): nombre corto que propone la IA, catálogo fijo del que elige por id, sin SVG de la IA, unos 150 iconos por ámbitos y 12 sugeridos en la revisión. Extrapolación del autor. El informe no lo trata. |
| O3 | Objetivo | Cuando solo se le piden el nombre y el icono de objetivos ya aprobados (recibe su id y su instrucción, y ningún documento), devuelve para cada uno su id, su `nombre`, su `icono` y sus 11 `iconos_sugeridos`, con las reglas de O2, y nada más: no cambia la instrucción ni escribe otras piezas. | Decisión del dueño (07-12-2026; `docs/tickets/specs-icono-objetivo.md`, decisión 4): el material ya aprobado se completa solo, y la aplicación pide a la IA lo que le falta. Que devuelva solo eso es lectura del autor. El informe no lo trata. |
| C1 | Categoría | La `descripcion` dice qué rasgos del problema indican la regla o el procedimiento de la categoría y, si tiene grupo, cómo distinguirla de las demás del grupo. | Extrapolación. §2.2, intercalado: «Funciona cuando hay que **discriminar** entre categorías o tipos de problema parecidos». §2.3: «los expertos en física clasifican los problemas por principios profundos y los novatos por rasgos superficiales». |
| C2 | Categoría | `grupo_parecidas` solo junta categorías cuyos problemas se parecen y se confunden. | Respaldada en lo de parecidos. §3, intercalado: «Solo para discriminar categorías o problemas parecidos». Que además se confundan, y que juntar las que no se confunden reste, es lectura del autor. |
| E1 | Ejemplo resuelto | Todos los pasos hasta la respuesta, uno por elemento de `pasos`: el planteamiento en el primero y la respuesta en el último. | Respaldada en matemáticas (Barbieri et al., 2023); en otros dominios, extrapolación (§4). §3, ejemplos resueltos: «Estudiar soluciones paso a paso» y «retirar pasos a medida que sube el rendimiento». Que la respuesta vaya en el último sale del orden de retirada, una extrapolación ya aprobada (preámbulo de `features/ayuda.feature`). El mínimo de 2 pasos es decisión del autor (MATE-3). |
| E2 | Ejemplo resuelto | Correcto, sin errores que haya que encontrar. | Respaldada en matemáticas; en otros dominios, extrapolación (§4). §2.2: «Los ejemplos correctos solos rindieron más que los incorrectos o la combinación». |
| E3 | Ejemplo resuelto | No pide autoexplicaciones. | Respaldada en matemáticas; en otros dominios, extrapolación (§4). §2.2: «añadir instrucciones de autoexplicación **redujo** el beneficio». §4: «interacción negativa entre ejemplos resueltos y autoexplicación». |
| E4 | Ejemplo resuelto | Resuelve un problema del mismo tipo que los problemas de su objetivo. | §3, ejemplos resueltos: «Alternar ejemplo y problema» (respaldada). Exigir el mismo tipo es una lectura del autor. |
| I1 | Ítem | El `feedback` dice por qué la respuesta correcta lo es y, en un problema, qué regla o qué paso lleva a ella. Sin elogios, notas ni nada sobre la persona; sirve igual a quien acierta y a quien falla. | Respaldada en lo esencial; que sirva igual a quien acierta es lectura del autor, porque el feedback se enseña siempre (§0). §2.2: «El feedback rico en información sobre la tarea funciona mucho mejor que los elogios o las notas» y «más de un tercio de las intervenciones lo **empeoraron**, sobre todo cuando el feedback desplaza la atención hacia el yo». §3: «evitar el elogio personal y las notas sin información». |
| I2 | Ítem | Con opciones, ninguna incorrecta se puede descartar sin saber la materia. Los errores frecuentes que nombre el material se pueden usar, pero no se exigen. | Extrapolación. §3, práctica de recuperación: «Recordar sin mirar»; un ítem que se resuelve descartando lo absurdo no obliga a recordar. El informe no trata los distractores. |
| I3 | Ítem | `tipo` «hecho» para el vocabulario y los hechos nucleares; «problema» para aplicar una regla o un procedimiento. | Respaldada. §4, Fase 1: «espaciado con SRS para el vocabulario y los hechos nucleares». §3: «algoritmo SRS para hechos». |
| I4 | Ítem | `diagnostico` va siempre a `false`; lo marca el dueño (§0, «Comprobación y aprobación de los borradores»). | Decisión del autor. §4, Fase 0: «prueba de recuperación del núcleo conceptual del dominio»; con un solo documento, la IA no sabe cuál es. |
| I5 | Ítem | En un problema, el enunciado no nombra la regla ni la categoría que hay que aplicar. | Extrapolación. §4, Fase 2 mide el rendimiento en «problemas mezclados sin pista del tipo», y §2.2 dice que el intercalado funciona cuando hay que «**discriminar**». Se exige a todo problema, también en la fase de novato, porque el enunciado no cambia cuando el ítem pasa a practicarse intercalado. |
| I6 | Ítem | `categoria` es una aprobada si su descripción encaja; si ninguna sirve, una nueva del mismo borrador, que la persona revisa como pieza (§0, «Categorías en el borrador»). | Decisión del autor. Ver C1 y C2. |
| I7 | Ítem | **Descartada:** coincidir en formato con la evaluación final. | §2.2: «coincidir en formato con el examen final también ayuda (g = 0,531 frente a 0,399)». La aplicación no sabe qué formato tiene esa evaluación. |
| I8 | Ítem | No se prefiere la respuesta escrita. Con respuesta escrita, `aceptadas` lleva todas las formas correctas, con y sin tilde si las dos valen. Si la respuesta es un número, `valor` con `unidades` y `tolerancia` en vez de `aceptadas` (I11, RECU-5). | Decisión del autor: la corrección es automática y distingue las tildes. El efecto de generación (§3: «Producir la respuesta en vez de leerla») no compara recordar con reconocer. |
| I9 | Ítem | Marca como reservado uno de cada cinco ítems de cada objetivo y al menos un problema de cada categoría con grupo. El reservado es del mismo tipo que los demás de su categoría, con otro caso. | Extrapolación del autor. §4, Fase 2: «transferencia a casos nuevos»; §4, definición de nivel experto: «resuelve casos nuevos no vistos (transferencia cercana dentro del dominio)»; §2.2: la transferencia es menor (d = 0,40; Pan y Rickard, fuente secundaria). La proporción, el mínimo por categoría y medirla con ítems del propio contenido son decisión del autor. |
| I10 | Ítem | Si se le piden más reservados de un objetivo, redacta solo ítems con `reservado: true` y casos distintos de los enunciados que se le dan para ese objetivo. | Extrapolación del autor, la misma que I9. Pedir más es la salida de que cada reservado se presente una sola vez (fila «Transferencia»): sin ella, quien falla la transferencia no podría volver a medirla. La aplicación aparta lo que no sea reservado (MATE-2.11), porque la IA puede ignorar la petición. |
| I11 | Ítem | Si la respuesta es un número, `respuesta` lleva `valor`, `unidades` y, si hace falta, `tolerancia`, no `aceptadas`. Sin 0 como valor, sin otra unidad aunque valga lo mismo, con la unidad del documento y sin `unidades` si no la tiene; `tolerancia` solo si el documento redondea más que la de la aplicación; el `enunciado` dice cuánto redondear y el `feedback` da el cálculo (I1). | Decisión del autor: el informe no trata las respuestas numéricas. La corrección compara el valor con un margen relativo y la unidad como texto, y no convierte unidades (RECU-5). |
| I12 | Ítem | Escribe una pregunta abierta solo si lo que hay que saber no cabe en una opción ni en una respuesta que se compare con un texto. Sin `opciones`, `aceptadas` ni `valor`: su `respuesta` lleva `rubrica`, `referencia` y `ejemplos`, y el `feedback` explica el contenido y no repite la nota (I1). | Decisión del dueño (06-12-2026; `docs/tickets/specs-preguntas-abiertas.md`, decisión 1; RECU-7): «hay preguntas como en filosofía que no se pueden simplificar a una opción». La rúbrica, la referencia y los ejemplos son lo que mejor funciona para el corrector según `docs/investigacion-ia-generativa.md` (resumen, punto 5): «respuesta de referencia y criterios en el prompt, […] ejemplos por nivel»; ver F8. Esa evidencia es bajo-moderada y solo defiende al corrector como señal formativa (sección 3). El informe `docs/investigacion.md` no trata las preguntas abiertas. |
| T1 | Tarea | Representativa: lo que se hace en la práctica real del dominio, no un ejercicio de clase. | §3, práctica deliberada (correlacional): «Tareas representativas». §4, definición operativa de «nivel experto», que el informe marca como extrapolación del autor: «tareas representativas de D». «No un ejercicio de clase» es glosa del autor. |
| T2 | Tarea | Criterios que se pueden observar en el trabajo entregado, para que quien los aplique, la persona o la IA, mire solo el trabajo. | §4, definición operativa (extrapolación del autor): «evaluadas a ciegas por jueces expertos o mediante criterios objetivos». §4, instrumentos: «rúbricas de tareas representativas con jueces ciegos». Que los apliquen la persona o la IA, y no jueces externos, es decisión del dueño del 06-12-2026 (§0, «Autonomía (06-12-2026)»). |
| T3 | Tarea | Cada descriptor dice qué se ve en el trabajo en ese nivel, no un adjetivo. | Extrapolación desde el feedback. §3: «evitar el elogio personal y las notas sin información». El descriptor se enseña junto al nivel (§0, «Examen final (06-12-2026)»). |
| T4 | Tarea | De menos a más difícil: `antes_de` lleva el id de la tarea que va justo detrás (§0, «Reglas de `MATE` que la feature no cubre»). | Extrapolación. §4, Fase 3: «tareas representativas cada vez más difíciles»; el §4 marca como extrapolación «La secuencia completa de fases como sistema». Que lo diga la IA, en vez de ordenar el dueño las tareas a mano, es decisión del autor: el formato no lleva la dificultad, y una tarea más fácil que llega con material nuevo iría al final. |
| T5 | Tarea | Si el documento es un texto profesional real (un artículo, un caso o un informe), puede proponer tareas que obliguen a leerlo para producir el resultado; el enunciado nombra el documento. No se exige. | Extrapolación. §4, Fase 3: «lectura y producción a nivel de investigación o práctica profesional». Partir de un texto del material es lectura del autor. |
| T6 | Tarea | Trae, además de la rúbrica, una `referencia` (el trabajo que entregaría quien domina el objetivo, sacado del fragmento citado, G1) y `ejemplos`: un trabajo de ejemplo por nivel de cada criterio, con su nivel. | Decisión del dueño (06-12-2026; `docs/tickets/specs-preguntas-abiertas.md`, decisión 2; TARE-1.7 a 1.10): las tareas de TARE-1 se corrigen con el método del examen final, y la corrección es solo devolución (decisión 5). Respaldo, el de F8: `docs/investigacion-ia-generativa.md`, resumen, punto 1: «En tareas abiertas de educación superior el acuerdo con humanos fue bajo y no significativo, y la consistencia entre réplicas, mala (Kendall's W < 0,30; Gaggioli 2025)». El informe `docs/investigacion.md` no trata la corrección de tareas. |
| F1 | Escribir el examen | Toma de modelo los exámenes del material de la persona, y reconoce cuáles de sus documentos lo son. Si no hay ninguno, busca en internet exámenes oficiales de grandes universidades de la misma materia y nivel. | Decisión del dueño (06-12-2026; `docs/tickets/specs-examen-final.md`, decisión 3; TARE-2.3 y 2.4). Que la IA reconozca los exámenes es decisión del carril (decisión del carril 2). El informe respalda que la práctica coincida con el examen, no que el examen imite a otros. §2.2: «coincidir en formato con el examen final también ayuda (g = 0,531 frente a 0,399)». |
| F2 | Escribir el examen | Cita cada modelo que usa: el documento del material o, si sale de internet, la universidad y la dirección web. | Decisión del dueño (06-12-2026; `docs/tickets/specs-examen-final.md`, decisión 3: «y cita esos modelos»); TARE-2.7 comprueba que estén citados. El informe no lo trata. |
| F3 | Escribir el examen | Preguntas propias, del mismo nivel y formato que los modelos, sin copiarlas ni parafrasearlas. | Decisión del dueño (06-12-2026; `docs/tickets/specs-examen-final.md`, decisión 3: «sin copiarlas»). Que tampoco las parafrasee lo añade la petición, y el ticket no lo recoge. Respaldo del formato, el de F1. El informe no trata que el examen imite a sus modelos. |
| F4 | Escribir el examen | Cubre todos los objetivos que recibe, con al menos una pregunta de cada uno, y cada pregunta dice de qué objetivo es. | Decisión del dueño (06-12-2026; `docs/tickets/specs-examen-final.md`, decisión 5: cada examen cubre la asignatura entera); TARE-2.7 lo comprueba. El informe no lo trata. |
| F5 | Escribir el examen | Mezcla preguntas cerradas y abiertas en la proporción de los modelos; el número de abiertas no se aparta en más de una del que da esa proporción. | Decisión del dueño (06-12-2026; `docs/tickets/specs-examen-final.md`, decisión 5) en lo de la proporción. La tolerancia de una pregunta es decisión del carril (decisión del carril 4; TARE-2.7). El informe no lo trata. |
| F6 | Escribir el examen | Dice cuánto dura el examen: lo que duran los modelos; si no lo dicen, propone una duración según el número de preguntas y dice que es propuesta suya. | Decisión del dueño (06-12-2026; `docs/tickets/specs-examen-final.md`, decisión 6; TARE-2.8 y 2.9). El informe no lo trata. |
| F7 | Escribir el examen | No repite ningún enunciado de los que recibe (ítems del contenido y preguntas de exámenes anteriores). | Extrapolación. §4, definición operativa de «nivel experto», que el informe marca como extrapolación del autor: «(iii) resuelve casos nuevos no vistos (transferencia cercana dentro del dominio)». Decisión del dueño (06-12-2026; `docs/tickets/specs-examen-final.md`, decisión 1): preguntas que la persona no ha visto. Que «no visto» sea no repetir el enunciado es decisión del carril (decisión del carril 8), y un enunciado parafraseado no se detecta (TARE-3.3). |
| F8 | Escribir el examen | Cada pregunta abierta trae una rúbrica (criterios observables, T2, y descriptores de lo que se ve en cada nivel, T3), en cada criterio el nivel que basta para acertarla, una respuesta de referencia y un ejemplo de respuesta por nivel. | Decisión del dueño (06-12-2026; `docs/tickets/specs-examen-final.md`, decisión 7). El nivel que basta en cada criterio es decisión del carril (decisión del carril 5). Respaldo en `docs/investigacion-ia-generativa.md`, resumen, punto 1 (evidencia bajo-moderada, muy dependiente del dominio): «Con ejemplos por nivel, la respuesta de referencia y la rúbrica en el prompt, el acuerdo con humanos llega a QWK 0,81 (escritura de L2, Yancey 2023)» y «Sin ese contexto baja a correlación 0,28 (pruebas matemáticas, Caraeni) o a QWK 0,22-0,26 (Chamieh 2024)». |
| F9 | Escribir el examen | Si no encuentra ningún examen de modelo, lo dice y no escribe el examen. | Decisión del carril de `docs/tickets/specs-examen-final.md` (decisión del carril 3; TARE-2.5), no del dueño. El informe no lo trata. |
| R1 | Corregir una pregunta abierta | Corrige como si fuera la única vez: no busca coincidir con otra corrección. | Decisión del dueño (06-12-2026; `docs/tickets/specs-examen-final.md`, decisión 7): tres correcciones, cada una por separado, y la mediana; TARE-4. `docs/investigacion-ia-generativa.md`, resumen, punto 5: «varias muestras o varios modelos distintos»; y punto 1: «la consistencia entre réplicas, mala (Kendall's W < 0,30; Gaggioli 2025)». Que cada corrección ignore a las otras para que las muestras sean independientes es lectura del autor. |
| R2 | Corregir una pregunta abierta | Da un nivel en cada criterio y lo justifica con lo que se ve, o falta, en la respuesta. | Decisión del dueño (06-12-2026; `docs/tickets/specs-examen-final.md`, decisión 7): la aplicación enseña la justificación criterio a criterio (TARE-4.5). El informe no lo trata. |
| R3 | Corregir una pregunta abierta | Compara la respuesta con la de referencia y con los ejemplos por nivel antes de dar el nivel. | Decisión del dueño (06-12-2026; `docs/tickets/specs-examen-final.md`, decisión 7). `docs/investigacion-ia-generativa.md`, §2.1: «Lo que más mueve el acuerdo es el contexto que se da al corrector: respuesta de referencia y rúbrica (Caraeni, 0,28 a 0,62), ejemplos por nivel (Yancey, de "no mejor que la longitud" a 0,81)». Que la IA los compare antes de dar el nivel es lectura del autor. |
| R4 | Corregir una pregunta abierta | No lleva elogios ni dice nada de la persona: solo el nivel y su justificación. | Extrapolación. §2.2: «El feedback rico en información sobre la tarea funciona mucho mejor que los elogios o las notas»; el mismo respaldo que I1, aplicado a la corrección de la IA, que es lectura del autor. |

### 17.7 Reglas de las pantallas

Las fijan las features. Se recuerdan aquí porque son fáciles de romper al diseñar:

- Nunca se ve la respuesta antes de responder, ni hay un botón de «ya me lo sé» (RECU-1.1 y RECU-1.2).
- Tras responder, acierte o falle, se muestran si ha acertado, la respuesta correcta y el `feedback` del autor, sin elogios (RECU-2).
- La aplicación nunca pregunta si la persona cree que ha acertado: nunca hay autoevaluación (§0, formato del contenido).
- La confianza (0–100 %) se declara antes del feedback (CALI-1.1). El deslizador empieza vacío, para no sugerir un valor, y la confianza nunca se muestra como progreso.
- No se muestra ningún plazo ni fecha de fin (§15.4).
- En la sesión intercalada no se ven ni el objetivo ni la categoría del ítem.
- `revisor-evidencia` revisa los textos de la interfaz.

### 17.8 Por decidir

Se deciden con el dueño antes de escribir el código, con opciones y una recomendación:

1. Cómo se escribe el código que corre en el navegador (JS o TS) y cómo entra en el lint, en knip y en las reglas de capas.
2. Dónde se guardan los ajustes (tema y vibración).

Los decide el «Mecanismo» de `PANT` (§16), que decide también cómo se prueban las pantallas. Quizá pida una dependencia nueva, que se presenta con su licencia y su tamaño.

Lo que se decidió el 24-10-2026 en el Mecanismo de `MATE` (el texto de un PDF, el proveedor de IA por defecto y dónde se guarda el material) está en el §0.
