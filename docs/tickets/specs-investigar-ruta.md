---
fase: specs
area: MAST
depende: [specs-investigar-diagramas]
toca: [docs/investigacion.md, docs/cobertura-investigacion.md, docs/tickets/specs-investigar-ruta.md, docs/tickets/specs-grafo-prerrequisitos.md]
estado: abierto
---
# El informe dice qué forma debe tener la ruta de un dominio y cuánta libertad da para elegir el objetivo siguiente

**Qué:** investigar en fuentes primarias cómo se ordenan los objetivos de un dominio y añadir lo encontrado a `docs/investigacion.md`, en una sección 2.11 nueva (la 2.9 es de `specs-investigar-dosis-estudio` y la 2.10 de `specs-investigar-diagramas`), con su fila en la tabla de §3, sus lagunas en §6 y sus referencias en §7. Cuatro preguntas. 1) Qué estructura recoge mejor lo que hay que saber antes de cada objetivo: una lista, un árbol, un grafo de prerrequisitos (con requisitos que se suman, «y», y alternativos, «o») o un espacio de conocimiento con su frontera (lo que ya se puede aprender), y qué dicen los sistemas adaptativos que los usan. 2) Cuánta libertad conviene: elegir entre los objetivos desbloqueados o seguir una ruta fija, en novatos y en avanzados; qué hace en lo que se aprende, en la constancia y en el abandono; y si no avanzar sin dominar sigue valiendo con varios caminos abiertos. 3) De dónde salen los prerrequisitos (expertos, el orden del material, los datos de aciertos o la IA) y cuán fiables son. 4) Niveles y solapes: un objetivo avanzado que abarca uno básico, si practicar el avanzado repasa el básico, y cómo se trata en la repetición espaciada. Cada hallazgo lleva su tamaño del efecto y su calidad, y separa lo medido días o semanas después de lo medido al terminar. Las mecánicas de los videojuegos (elegir entre caminos que se ramifican, varios objetivos desbloqueados a la vez, capas que se reinician con una ventaja) entran como hipótesis que contrastar con la evidencia, sin nombrar ningún juego. Resume lo encontrado en «## Evidencia» de `docs/tickets/specs-grafo-prerrequisitos.md` y termina con «## Propuestas para el dueño» en este ticket. No cambia `features/` ni `config/`: lo que se decida va a `specs-grafo-prerrequisitos`.

**Hecho cuando:** la §2.11 responde a las cuatro preguntas con fuentes primarias citadas en §7 (metaanálisis o ensayos antes que estudios sueltos, y «según fuente secundaria» cuando lo sea); dice dónde la evidencia es débil o contradictoria y qué mecánica de juego no tiene respaldo; la tabla de §3 y `docs/cobertura-investigacion.md` tienen sus filas; toda referencia a una línea de `docs/investigacion.md` que se haya movido apunta a la línea nueva; la «Evidencia» de `specs-grafo-prerrequisitos` resume lo encontrado y enlaza la §2.11; «## Propuestas para el dueño» dice, para cada pregunta, qué haría la aplicación y qué no (la forma de la ruta, cuántos objetivos abiertos a la vez, quién escribe los prerrequisitos, qué hacer con los niveles), con la cita, y con qué choca de lo ya decidido (MAST-2, DIAG-2.1 y el camino en orden de «Progreso»); y `make check-specs` da verde.

**Leer primero:** `docs/investigacion.md` por partes, nunca entero: `git grep -n "^#" -- docs/investigacion.md` para el índice; la nota metodológica; lo que ya dice del aprendizaje para el dominio, la autonomía y los sistemas adaptativos (`git grep -n -i -E "Kulik|mastery|autonom|adaptativ|secuenci" -- docs/investigacion.md`); las §2.9 y §2.10, como modelo y para no repetirlas; `git grep -n "Chung" -- docs/investigacion-ia-generativa.md` (una secuencia adaptativa por dificultad, no por dependencias); `features/dominio.feature:114` («No se avanza sin dominar»); `features/diagnostico.feature:42` («El diagnóstico da una ruta personalizada»); `features/pantallas.feature:576` («Progreso» enseña el dominio como un camino en orden); y `docs/tickets/specs-grafo-prerrequisitos.md`.

## Por qué

El 12-12-2026, al añadir material de varios documentos que se solapan, el dueño encontró cinco huecos:
1. la IA solo recibe los objetivos aprobados, con su id y su instrucción (`config/peticion-ia.md:5`), y no los pendientes ni las preguntas ya hechas, así que redacta repetidos;
2. los repetidos solo los ve la persona al revisar;
3. un objetivo nuevo va siempre al final de la lista (`src/aplicacion/mate/revision.ts:398`) y no se puede reordenar;
4. dos niveles, como el de primaria y el avanzado, se mezclan en el mismo objetivo;
5. la ruta es una lista (`features/pantallas.feature:576`), y quizá debería ser un grafo.

Los dos primeros van a `specs-material-repetido`. Los otros tres dependen de qué forma tiene la ruta, y el informe no lo trata: no habla de grafos de prerrequisitos ni de la libertad de elegir (`docs/tickets/specs-grafo-prerrequisitos.md`, «Evidencia»). El dueño propuso fijarse en cómo los videojuegos dejan elegir qué objetivo perseguir antes que otro, y estudiar qué grafo conviene.

Nombres para empezar a buscar, sin verificar aquí (si no se encuentran o no dicen eso, se descartan): la teoría de los espacios de conocimiento de Doignon y Falmagne; las jerarquías de aprendizaje de Gagné; Kulik et al. (1990), aprendizaje para el dominio; Patall, Cooper y Robinson (2008), metaanálisis de la elección y la motivación intrínseca; y la investigación sobre el control del aprendiz en la instrucción por ordenador.

## Decisiones del dueño (12-12-2026)

1. **Investigar antes de diseñar el grafo.** Es la respuesta a «El respaldo» de `specs-grafo-prerrequisitos`, que espera a esta sección.
2. **Las cuatro preguntas en un solo ticket.** Comparten fuentes: la secuenciación por prerrequisitos, los sistemas adaptativos y la elección.
3. **Los videojuegos, como hipótesis.** Se nombran sus mecánicas y nunca un juego, y una mecánica solo pasa a «Propuestas para el dueño» si la respalda la evidencia de aprendizaje.
4. **Va detrás de `specs-investigar-diagramas`.** Las tres investigaciones escriben `docs/investigacion.md`: esta sección es la 2.11.
5. **Es del área MAST.** La ruta y el avance entre objetivos son de `features/dominio.feature` (MAST-2). Lo que se decida del grafo se especifica en `specs-grafo-prerrequisitos` (MATE), que espera a este ticket.
6. **Las líneas movidas se arreglan en este PR**, como en las dos secciones anteriores: `git grep -n "investigacion\.md" -- docs/ features/ config/`, y se añade a `toca` lo que haga falta. `docs/plan.md` no se toca.
7. **Lo fusiona el dueño:** el informe tiene dueño en `.github/CODEOWNERS`.
