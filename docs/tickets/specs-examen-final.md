---
fase: specs
area: TARE
depende: [specs-quitar-hora]
toca: [features/tareas.feature, features/dominio.feature, features/instrumentacion.feature, features/recuperacion.feature, features/diagnostico.feature, features/material.feature, config/peticion-ia.md, config/parametros/, config/en-rojo/TARE-*, config/en-rojo/MAST-*, config/en-rojo/INST-*, docs/cobertura-investigacion.md, docs/tickets/specs-examen-final.md, docs/tickets/tare-pasos-examen*.md, docs/tickets/tare-examen*.md, docs/tickets/mast-pasos-examen*.md, docs/tickets/mast-examen*.md, docs/tickets/inst-pasos-examen*.md]
estado: hecho
---
# El nivel experto lo dan dos exámenes finales que escribe y corrige la IA

**Qué:** reescribir TARE-2 y TARE-3, que hoy registran evaluaciones externas y deciden con ellas el nivel experto, para que lo den dos «Examen final» de la propia aplicación, con las decisiones del dueño del 06-12-2026 (abajo). La característica pasa a llamarse «Tareas representativas y exámenes de nivel». Quita las demás menciones a la evaluación externa: MAST-6.5 y el texto de `features/dominio.feature:408-410`, INST-1.4, el texto de RECU-4 (`features/recuperacion.feature:81`) y la cabecera de `features/diagnostico.feature:8`. En `features/material.feature`, la cabecera («la IA solo redacta borradores que la persona revisa, y nunca interviene en las sesiones», línea 9) y MATE-5 (cada pieza se aprueba una a una) ganan una excepción para el examen final, que la IA escribe sin revisión y corrige. Añade a `config/peticion-ia.md` lo que la IA cumple al escribir y al corregir un examen, y rehace los parámetros del nivel experto en `config/parametros/`. MAST está cerrada: sus escenarios cambiados son pendientes de un área cerrada (plan §6), con su fichero en `config/en-rojo/`. TARE-1 no cambia aquí: la corrección de las tareas es de `specs-preguntas-abiertas`.

**Hecho cuando:** las reglas reescritas de TARE dicen, con sus IDs `TARE-n.m` y su respaldo (`docs/investigacion.md` o `@extrapolacion`), las decisiones 1 a 10 de abajo; `git grep -n -i -E "evaluaci.n(es)? externa|evaluador|percentil" -- features/` solo da textos que explican el cambio; los parámetros nuevos están en `config/parametros/`, cada uno con su nivel de evidencia, y `percentil_experto` ya no está; hay un fichero en `config/en-rojo/` por cada escenario nuevo o cambiado; están escritos los tickets de aceptación e impl que siguen («## Tickets que siguen»); y `make check-specs` da verde.

**Leer primero:** `features/tareas.feature` entera; `features/dominio.feature:248-255` y `:408-412`; `features/instrumentacion.feature:70-80`; `features/recuperacion.feature:52-56` y `:79-83`; `features/diagnostico.feature:6-9`; `features/material.feature:1-16` y la regla MATE-5 (`git grep -n "MATE-5" -- features/material.feature`); `config/peticion-ia.md`; `config/parametros/percentil_experto.json`, `evaluaciones_experto_requeridas.json` y `separacion_minima_evaluaciones_experto_meses.json`; `docs/investigacion.md:81` (formato del examen final) y `:218-226` (definición operativa de nivel experto); `docs/investigacion-ia-generativa.md:15` y `:19` (corrector con rúbrica); el plan §6, «Pendientes de un área cerrada» (`git grep -n "Pendientes de un área cerrada" -- docs/plan.md`); `docs/tickets/specs-descarga.md`, un specs vecino en un área cerrada.

## Por qué

El dueño, el 06-12-2026, al ver la maqueta de TARE: «No debería ser parte de la app las evaluaciones de expertos. La app debería ser completamente autónoma, pero avisar de que no permite obtener ningún título o conocimientos reglamentados, y que para ello se debe ir a examinarse por externos». Hoy TARE-2 y TARE-3 (`features/tareas.feature:72` y `:97`) dejan el nivel experto a un evaluador externo que la aplicación no tiene, y MAST-6.5 (`features/dominio.feature:250`) remite a él. Sobre el nivel experto, el dueño: «lo puede decidir haber respondido correctamente a exámenes de un nivel parecido a los cuestionarios oficiales de las grandes universidades».

## Decisiones del dueño (06-12-2026)

1. **El nivel experto lo dan dos «Examen final» aprobados con un 85 % o más, separados al menos 3 meses, con preguntas que la persona no ha visto.** Es la definición operativa del informe (`docs/investigacion.md:218-226`: dos evaluaciones separadas al menos 3 meses y casos no vistos), con la aplicación como evaluador. El 85 % ocupa el lugar del percentil 80–90, que pide una muestra de profesionales que la aplicación no tiene. Las dos cifras son extrapolación. Al conseguirlo, la aplicación dice «Nivel experto según los exámenes finales de la app» y, al lado, el aviso de que no da títulos (`specs-aviso-titulos`).
2. **En pantalla se llama «Examen final».** La idea de diseño es un «jefe final» que cierra la asignatura, pero el dueño prefirió el nombre sobrio.
3. **La IA escribe preguntas propias del mismo nivel que unos exámenes de modelo, sin copiarlas, y cita esos modelos.** Los modelos son primero los exámenes que la persona haya subido como material y, si no hay, exámenes oficiales de grandes universidades que la IA busca en internet. *Por qué:* coincidir en formato con el examen final mejora el efecto de la práctica (g = 0,531 frente a 0,399, `docs/investigacion.md:81`).
4. **Nadie revisa las preguntas del examen antes.** Es una excepción a MATE-5, elegida por el dueño frente a la recomendación de aprobar antes las fuentes. Aprobarlas una a una, además, obligaría a la persona a verlas antes del examen.
5. **Cada examen cubre la asignatura entera** (todos los objetivos del dominio) **y mezcla preguntas abiertas y cerradas en la proporción de sus modelos.**
6. **Dura lo que duran los modelos.** Si no se sabe, la IA propone una duración según el número de preguntas. Al acabarse el tiempo se entrega lo que haya.
7. **Corrección.** Las preguntas cerradas se corrigen solas, como en la práctica. Las abiertas las corrige la IA con la rúbrica, una respuesta de referencia y un ejemplo por nivel, escritos con el examen. Corrige tres veces y se queda con la nota del medio (la mediana). Si entre la nota más alta y la más baja de las tres hay más de un nivel de la rúbrica, la pregunta es «nota dudosa» y no cuenta para el 85 %. La aplicación enseña la justificación criterio a criterio y avisa de que la nota de la IA puede tener errores. *Por qué:* con referencia, criterios y ejemplos por nivel el acuerdo con humanos llega a QWK 0,81, y sin ese contexto baja a 0,22-0,28. En tareas abiertas universitarias la consistencia entre réplicas fue mala, W < 0,30 (`docs/investigacion-ia-generativa.md:15` y `:19`). De ahí las tres pasadas y la nota dudosa.
8. **El examen solo aparece al dominar todos los objetivos.** Es un freno más, y los demás (diagnóstico, bucle semanal, objetivos, confianza y autoexplicación) se quedan como hoy: no los toques.
9. **Si se suspende, la aplicación devuelve a la práctica los objetivos que falló, y el examen vuelve cuando los domina de nuevo, con preguntas nuevas.** Los 3 meses cuentan solo entre los dos aprobados. Qué es un objetivo fallado lo concretó el orquestador, y el dueño lo ve al fusionar: su acierto en el examen, sin las notas dudosas, queda por debajo del 85 %.
10. **No hay evaluador externo ni se registran sus notas.** Lo que registraba TARE-2 (fecha, tarea, nivel por criterio, percentil y si fue a ciegas) desaparece. El registro de un examen (fecha, preguntas, respuestas, notas de cada pasada, mediana, notas dudosas y resultado) sí queda, para la instrumentación (INST-1.4).

## Qué no entra

- La corrección con IA de las preguntas abiertas en la práctica y de las tareas de TARE-1: `specs-preguntas-abiertas`.
- El aviso de que la aplicación no da títulos: `specs-aviso-titulos`. Aquí solo se cita junto al nivel experto.
- El plan (§0, «Fases», «Evaluación externa», el proveedor de IA y las filas T1–T4): `arnes-examen-final`.

## Tickets que siguen

Escribe en este mismo PR los tickets de aceptación e impl de cada área que cambie (plan §6, «Pendientes de un área cerrada»). Sustituyen a `tare-evaluaciones`, `tare-pantallas` y `tare-cierre`, que `arnes-examen-final` descarta. Nómbralos con «examen» para que entren en el `toca` de este ticket, p. ej. `tare-pasos-examen`, `tare-examen`, `tare-examen-pantallas`, `tare-examen-cierre` y `mast-pasos-examen`, y si hace falta otro, añádelo al `toca` en el mismo PR. Cada uno lleva «Qué», «Hecho cuando», `depende` y `toca` exactos, y los que puedan ir a la vez no se solapan. El de pantallas espera una maqueta aprobada por el dueño, como decidió para TARE el 06-12-2026 («Maqueta antes»). El cierre de TARE sigue esperando a `arnes-quitar-hora`, como `tare-cierre`. El orquestador lleva esta división al dueño antes de lanzarla.

Escritos en este PR (06-12-2026). Los que salen de la misma fila pueden ir a la vez: sus `toca` no se solapan.

| Ticket | Fase y área | Qué | `depende` |
| --- | --- | --- | --- |
| `tare-pasos-examen` | aceptacion, TARE | Pasos de TARE-2 a TARE-5, firmas del examen y del puerto de la IA; quita los de la evaluación externa y cambia el aviso de MAST-6.5 | `specs-examen-final`, `arnes-quitar-hora` |
| `mast-pasos-examen` | aceptacion, MAST | Paso nuevo de MAST-6.5 y, si pasa, fuera de `config/en-rojo/` | `tare-pasos-examen` |
| `inst-pasos-examen` | aceptacion, INST | Pasos de `examenes_finales.csv` (INST-1.1, 1.4 y 2.1) | `tare-pasos-examen` |
| `tare-examen` | impl, TARE | La IA escribe el examen; la aplicación lo comprueba, lo presenta, cuenta el tiempo y lo entrega (TARE-2, TARE-3.3) | `tare-pasos-examen` |
| `tare-examen-correccion` | impl, TARE | Corrección (TARE-4), nivel experto (TARE-3), suspenso con el cambio del criterio de dominio (TARE-5) y `examenes_finales.csv` | `tare-examen`, `inst-pasos-examen` |
| `tare-examen-pantallas` | impl, TARE | Pantallas del examen y del nivel experto; espera la maqueta aprobada por el dueño | `tare-examen-correccion` |
| `tare-examen-cierre` | impl, TARE | Cierre de TARE (plan §16) | `tare-practica`, `tare-examen`, `tare-examen-correccion`, `tare-examen-pantallas`, `arnes-quitar-hora` |

No hay `mast-examen`: el cambio del criterio de dominio lo prueba TARE-5.2, y cuando `mast-pasos-examen` saca MAST-6.5 del rojo, MAST se queda sin pendientes y un ticket impl de MAST no se podría abrir (plan §6, estado «listo»). Por eso va en `tare-examen-correccion`. `docs/tickets/inst.md` no cambia: ya depende de que TARE esté cerrada.

## Decisiones del carril

Lo que el carril concretó sin el dueño (06-12-2026). Ninguna reabre las decisiones 1 a 10.

1. **TARE-1.3 se quita.** Enseñaba por criterio la nota que daba un evaluador externo a una tarea. Sin evaluador no tiene sentido; la descripción de TARE-1 lo explica. Cómo se corrigen las tareas es de `specs-preguntas-abiertas`.
2. **La IA reconoce qué documentos del material son exámenes.** La persona no los marca. Solo si no hay ninguno se le permite buscar en internet (TARE-2.3, 2.4).
3. **Si la IA no encuentra ningún examen de modelo, no hay examen**, y la aplicación invita a subir uno al material (TARE-2.5).
4. **La aplicación no presenta un examen que no cumple lo que se puede comprobar** sin leerlo, dice qué le falta y ofrece pedirlo otra vez (TARE-2.7): todos los objetivos, la proporción de abiertas ±1 pregunta, los modelos citados, la duración y, en cada abierta, la respuesta de referencia, un ejemplo por nivel y el nivel que basta en cada criterio.
5. **Una pregunta abierta está acertada si la mediana llega al nivel que basta en todos sus criterios.** El nivel que basta lo escribe la IA con el examen, criterio a criterio (TARE-4). Es lo que supone `specs-preguntas-abiertas`.
6. **La nota dudosa se mira criterio a criterio:** basta con que en uno la nota más alta y la más baja se separen más de un nivel. Un examen sin ninguna pregunta que cuente no se aprueba (TARE-4.4).
7. **El tiempo cuenta aunque la persona salga de la aplicación, y las preguntas sin responder cuentan como falladas** (TARE-2.10).
8. **Un caso no visto es una pregunta que no repite el enunciado de un ítem del contenido ni el de una pregunta de un examen anterior.** La petición lleva esos enunciados y la aplicación rechaza un examen que repita alguno (TARE-3.3). Un enunciado parafraseado no se detecta.
9. **Los suspendidos no cuentan para los 3 meses**, aunque caigan entre los dos aprobados (TARE-3.6), y tras el primer aprobado la aplicación dice desde qué fecha otro aprobado da el nivel experto (TARE-3.7).
10. **Tras suspender, de un objetivo fallado solo cuentan los intentos posteriores al examen**; si no, seguiría dominado con los de antes. Un objetivo con todas sus preguntas dudosas no está fallado, y la fase no retrocede (TARE-5; descripciones de `features/dominio.feature` y de MAST-4).
11. **`examenes_finales.csv` tiene una fila por pregunta cerrada y otra por criterio de cada abierta**, con las tres notas, la mediana, si es dudosa, si está acertada, el acierto del examen y si se aprobó (INST-1.1, 1.4).
12. **Parámetros.** `acierto_examen_final` (0,85), `examenes_finales_requeridos` (2) y `separacion_minima_examenes_finales_meses` (3) citan la sección 4. `correcciones_por_pregunta_abierta` (3) y `diferencia_maxima_nota_dudosa` (1) citan la sección 6 (lagunas) y, en la nota, `docs/investigacion-ia-generativa.md`. Los cinco son extrapolación del autor.
13. **Cobertura.** En `docs/cobertura-investigacion.md`, la fila 45 (rendimiento frente a profesionales) pasa de «cubierto» a «deliberado»: el 85 % sustituye al percentil.
14. **`config/peticion-ia.md`**: la parte «Examen final» va al final del mismo fichero, con ids propios (F1-F9 para escribir, R1-R4 para corregir) y la nota de que solo vale cuando se pide un examen. El fichero se manda entero a la IA (`src/infraestructura/mate/claude-code-en-pc.ts`).
15. **Revisión de la evidencia** (`revisor-evidencia`): la fila 56 de la cobertura (rúbricas con jueces ciegos) pasa también a «deliberado»; MAST-6.5 gana `@extrapolacion`; TARE-2, TARE-3 y TARE-4 dicen que el informe no respalda que el examen imite a sus modelos, que la definición entera es extrapolación y que la evidencia del corrector es bajo-moderada, sin persona en el circuito. INST-2.3 cambia `evaluaciones_externas.csv` por `examenes_finales.csv` (ya estaba en `config/en-rojo/`; sus pasos, en `inst-pasos-examen`). La fila 58 de la cobertura (horas, aún «cubierto» por HORA) es de `specs-quitar-hora` y no se toca aquí.
