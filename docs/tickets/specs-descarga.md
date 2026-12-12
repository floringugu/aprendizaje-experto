---
fase: specs
area: MATE
depende: []
toca: [features/material.feature, config/en-rojo/MATE-*, docs/tickets/specs-descarga.md]
estado: hecho
---
# Lo aprobado de un dominio se descarga para leerlo y para Anki

**Qué:** la persona puede sacar de la aplicación lo que aprobó de un dominio, de dos formas: un documento para leer o imprimir, que el navegador guarda como PDF y que vale para NotebookLM, y un fichero de texto que Anki importa como tarjetas. Es una regla nueva de MATE, que está cerrada, así que va como pendiente suyo (plan §6, «Pendientes de un área cerrada»): este ticket escribe la regla y sus escenarios y crea un fichero en `config/en-rojo/` por cada uno; `mate-pasos-descarga` pone los pasos y `mate-descarga` lo implementa. Lo que entra y lo que no, en «## Decisiones del dueño (05-12-2026)».

**Hecho cuando:** los escenarios de la regla nueva dicen, con su ID `MATE-n.m`: qué lleva el documento y en qué orden (por objetivo: la instrucción con su diagrama, los ejemplos resueltos y las preguntas sin su respuesta; después las tareas, en una sección aparte, sin su rúbrica; las respuestas, con todas las aceptadas y su feedback, y las rúbricas, al final), que cada pieza dice el documento y la página de su fuente, qué lleva cada tarjeta de Anki (delante, detrás con todas las aceptadas y el feedback, etiqueta, y sin la fuente), que no entran el borrador ni los ítems reservados, y que antes del diagnóstico del dominio no se puede descargar; cada escenario lleva su respaldo de `docs/investigacion.md` o `@extrapolacion`; hay un fichero en `config/en-rojo/` por escenario; y `make check-specs` da verde.

**Leer primero:** `features/material.feature` (la cabecera, la regla «Lo aprobado conserva su fuente» y la del inicio de sesión, la última); `docs/plan.md:35` y `:50` (filas «Diagnóstico» y «Transferencia» del §0); `docs/investigacion.md:176`, `:300` y `:392` (recuperación frente a releer); el plan §6, «Pendientes de un área cerrada» (`git grep -n "Pendientes de un área cerrada" -- docs/plan.md`).

## Por qué

El dueño lo pidió el 05-12-2026: quiere leer o imprimir lo que aprobó y usarlo en Anki y en NotebookLM. Hoy lo aprobado solo vive en `contenido/<dominio>.json` (plan §17.6), que no se lee cómodo ni se importa en otra aplicación.

## Decisiones del dueño (05-12-2026)

1. **Se descarga lo aprobado, no el borrador.** Es lo que la persona ya revisó; el borrador puede llevar errores.
2. **Dos formas: para leer y para Anki.** Para leer, una página que el navegador guarda como PDF («Imprimir», «Guardar como PDF»), sin dependencias; ese PDF vale también para NotebookLM, que acepta PDF. Para Anki, un fichero de texto separado por tabuladores que Anki importa como tarjetas; el paquete `.apkg` pediría una dependencia, y no se hace.
3. **En el documento, las respuestas van al final, como un solucionario.** Cada objetivo trae sus preguntas sin la respuesta, y las respuestas (y las rúbricas de las tareas) van al final, para que el papel sirva para ponerse a prueba. *Por qué:* releer da sensación de dominio sin dominio, y recordar sin mirar es lo que funciona (`docs/investigacion.md:176`, `:300` y `:392`). *Descartado:* cada respuesta debajo de su pregunta, que invita a releer.
4. **Cada pieza dice el documento y la página de su fuente** («apuntes.pdf, p. 12»), sin el fragmento, para no inflar el documento.
5. **Anki: una tarjeta por pregunta.** Delante, el enunciado y, si las tiene, las opciones; detrás, la respuesta; una etiqueta con el dominio y el objetivo. Los ejemplos resueltos y las tareas se quedan en el documento, porque no son pregunta y respuesta.
6. **Se descarga después del diagnóstico del dominio.** Antes, la pantalla dice «Se puede descargar después del diagnóstico». *Por qué:* si la persona lee las preguntas y sus soluciones antes, el diagnóstico la da por dominada de lo que solo ha leído y se salta la instrucción y los ejemplos. *Descartado:* quitar del documento las preguntas del diagnóstico (queda incompleto) y descargar sin restricción.
7. **Los ítems reservados no entran, ni en el documento ni en Anki.** La práctica, los repasos y el diagnóstico nunca los presentan (plan §0, fila «Transferencia», 24-10-2026): verlos antes estropea la prueba de transferencia.
8. **El diagrama va como imagen** (`pant-pantallas-material`, decisión 8 del 05-12-2026).
9. **Las tareas van en una sección aparte,** después del último objetivo y antes del solucionario, en el orden del contenido, porque una tarea no cuelga de ningún objetivo (`src/aplicacion/comun/contenido.ts:110`). *Descartado:* cada tarea al final de su objetivo, que pide cambiar el formato del contenido y la petición a la IA.
10. **El solucionario y el reverso de cada tarjeta llevan todas las respuestas aceptadas y el feedback,** como al corregirse en la práctica (RECU-2.1); la tarjeta de Anki no lleva la fuente. *Descartado:* solo la respuesta, que deja a la persona sin la explicación al estudiar.

Dónde está el botón (Material, junto a cada dominio con contenido aprobado: «Descargar para leer» y «Descargar para Anki») es de la pantalla y lo fija `mate-descarga`; los escenarios hablan de lo que la persona obtiene, no de la pantalla.

## Dudas

**¿Dónde van las tareas en el documento, si no cuelgan de ningún objetivo?** Respuesta (dueño, 05-12-2026): la propuesta.
- **Hallazgo.** El «Hecho cuando» y la decisión 3 las listan «por objetivo», pero en el formato del contenido una tarea no lleva `objetivo` (`TareaContenido` en `src/aplicacion/comun/contenido.ts:110`, plan §0, fila «Formato del contenido»): las tareas son del dominio y se presentan en el orden del contenido (TARE-1.1). MATE-9.3 dice solo que van con su enunciado, en el orden del contenido, y con la rúbrica al final; no dice dónde están respecto a los objetivos.
- **Propuesta (recomendada).** Una sección «Tareas» después del último objetivo y antes del solucionario, en el orden del contenido. Es lo que cuelga del formato y mantiene el orden de las sesiones (instrucción, ejemplos y preguntas de cada objetivo, y las tareas de la fase avanzada después).
- **Alternativa.** Las tareas al final de cada objetivo: pide un campo `objetivo` en las tareas, es decir, cambiar el formato del contenido y la petición a la IA, y es otro ticket.

**¿Qué más llevan el reverso de la tarjeta y el solucionario: el feedback, la fuente, todas las respuestas aceptadas?** Respuesta (dueño, 05-12-2026): la propuesta.
- **Hallazgo.** La decisión 5 dice «detrás, la respuesta», y la 3, «las respuestas». Un ítem de respuesta escrita puede tener varias aceptadas (`aceptadas`, RECU) y todo ítem lleva `feedback`. MATE-9.7 fija la respuesta de un ítem de opciones («b») y la de uno numérico («9,81 m/s²»), y no dice nada del feedback, de la fuente en Anki ni de qué respuesta sale de un ítem escrito con varias aceptadas (I2 de los Antecedentes).
- **Propuesta (recomendada).** El reverso y el solucionario llevan la respuesta, todas las aceptadas de un ítem escrito, y el feedback del contenido, que es lo que la persona ve al corregirse en la práctica (RECU-2.1); sin fuente en Anki, porque la tarjeta no la pide. Un escenario más en MATE-9 por cada cosa.
- **Alternativa.** Solo la respuesta, la primera aceptada: el documento y las tarjetas salen más cortos y quedan como dicen las decisiones al pie de la letra, a costa de perder la explicación al estudiar.
