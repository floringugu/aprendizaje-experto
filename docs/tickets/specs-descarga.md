---
fase: specs
area: MATE
depende: []
toca: [features/material.feature, config/en-rojo/MATE-*, docs/tickets/specs-descarga.md]
estado: abierto
---
# Lo aprobado de un dominio se descarga para leerlo y para Anki

**Qué:** la persona puede sacar de la aplicación lo que aprobó de un dominio, de dos formas: un documento para leer o imprimir, que el navegador guarda como PDF y que vale para NotebookLM, y un fichero de texto que Anki importa como tarjetas. Es una regla nueva de MATE, que está cerrada, así que va como pendiente suyo (plan §6, «Pendientes de un área cerrada»): este ticket escribe la regla y sus escenarios y crea un fichero en `config/en-rojo/` por cada uno; `mate-pasos-descarga` pone los pasos y `mate-descarga` lo implementa. Lo que entra y lo que no, en «## Decisiones del dueño (05-12-2026)».

**Hecho cuando:** los escenarios de la regla nueva dicen, con su ID `MATE-n.m`: qué lleva el documento y en qué orden (por objetivo: la instrucción con su diagrama, los ejemplos resueltos, las preguntas sin su respuesta y las tareas sin su rúbrica; las respuestas y las rúbricas, al final), que cada pieza dice el documento y la página de su fuente, qué lleva cada tarjeta de Anki, que no entran el borrador ni los ítems reservados, y que antes del diagnóstico del dominio no se puede descargar; cada escenario lleva su respaldo de `docs/investigacion.md` o `@extrapolacion`; hay un fichero en `config/en-rojo/` por escenario; y `make check-specs` da verde.

**Leer primero:** `features/material.feature` (la cabecera, la regla «Lo aprobado conserva su fuente» y la del inicio de sesión, la última); `docs/plan.md:35` y `:50` (filas «Diagnóstico» y «Transferencia» del §0); `docs/investigacion.md:176`, `:198` y `:283` (recuperación frente a releer); el plan §6, «Pendientes de un área cerrada» (`git grep -n "Pendientes de un área cerrada" -- docs/plan.md`).

## Por qué

El dueño lo pidió el 05-12-2026: quiere leer o imprimir lo que aprobó y usarlo en Anki y en NotebookLM. Hoy lo aprobado solo vive en `contenido/<dominio>.json` (plan §17.6), que no se lee cómodo ni se importa en otra aplicación.

## Decisiones del dueño (05-12-2026)

1. **Se descarga lo aprobado, no el borrador.** Es lo que la persona ya revisó; el borrador puede llevar errores.
2. **Dos formas: para leer y para Anki.** Para leer, una página que el navegador guarda como PDF («Imprimir», «Guardar como PDF»), sin dependencias; ese PDF vale también para NotebookLM, que acepta PDF. Para Anki, un fichero de texto separado por tabuladores que Anki importa como tarjetas; el paquete `.apkg` pediría una dependencia, y no se hace.
3. **En el documento, las respuestas van al final, como un solucionario.** Cada objetivo trae sus preguntas sin la respuesta, y las respuestas (y las rúbricas de las tareas) van al final, para que el papel sirva para ponerse a prueba. *Por qué:* releer da sensación de dominio sin dominio, y recordar sin mirar es lo que funciona (`docs/investigacion.md:176`, `:198` y `:283`). *Descartado:* cada respuesta debajo de su pregunta, que invita a releer.
4. **Cada pieza dice el documento y la página de su fuente** («apuntes.pdf, p. 12»), sin el fragmento, para no inflar el documento.
5. **Anki: una tarjeta por pregunta.** Delante, el enunciado y, si las tiene, las opciones; detrás, la respuesta; una etiqueta con el dominio y el objetivo. Los ejemplos resueltos y las tareas se quedan en el documento, porque no son pregunta y respuesta.
6. **Se descarga después del diagnóstico del dominio.** Antes, la pantalla dice «Se puede descargar después del diagnóstico». *Por qué:* si la persona lee las preguntas y sus soluciones antes, el diagnóstico la da por dominada de lo que solo ha leído y se salta la instrucción y los ejemplos. *Descartado:* quitar del documento las preguntas del diagnóstico (queda incompleto) y descargar sin restricción.
7. **Los ítems reservados no entran, ni en el documento ni en Anki.** La práctica, los repasos y el diagnóstico nunca los presentan (plan §0, fila «Transferencia», 24-10-2026): verlos antes estropea la prueba de transferencia.
8. **El diagrama va como imagen** (`pant-pantallas-material`, decisión 8 del 05-12-2026).

Dónde está el botón (Material, junto a cada dominio con contenido aprobado: «Descargar para leer» y «Descargar para Anki») es de la pantalla y lo fija `mate-descarga`; los escenarios hablan de lo que la persona obtiene, no de la pantalla.
