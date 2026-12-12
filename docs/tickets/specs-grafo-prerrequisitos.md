---
fase: specs
area: MATE
depende: [mate-cierre, PANT, specs-investigar-ruta]
toca: [features/material.feature, features/diagnostico.feature, features/dominio.feature, features/instrumentacion.feature, features/pantallas.feature, config/peticion-ia.md, docs/tickets/specs-grafo-prerrequisitos.md]
estado: abierto
---
# Los objetivos llevan sus prerrequisitos, aprobados uno a uno, y un fallo señala el que flojea

**Qué:** hoy los objetivos forman una lista en el orden del contenido (dominio.feature, «El objetivo siguiente se abre al dominar el actual»; diagnostico.feature, DIAG-2.1), y la aplicación no sabe de cuáles depende cada uno. Especificar que un objetivo pueda llevar sus prerrequisitos («O4 depende de O1 y de O2»), redactados por la IA desde el material como borrador y aprobados uno a uno por la persona como el resto, cada uno con la cita del material que lo respalda. Con ellos, la ruta respeta las dependencias y, cuando un objetivo se falla, la aplicación enseña cuáles de sus prerrequisitos no están dominados. También es de este ticket colocar un objetivo nuevo en la ruta y reordenarla (hoy va siempre al final, `src/aplicacion/mate/revision.ts:398`), los niveles (un objetivo avanzado que abarca uno básico), cuánta libertad tiene la persona para elegir el objetivo siguiente y el camino de «Progreso», que tendrá que seguir la ruta. Espera a la §2.11 de `docs/investigacion.md`, que escribe `specs-investigar-ruta`. Aparcado hasta después del primer release (decisión del dueño del 15-11-2026): depende del área `PANT` para no salir listo antes.

**Hecho cuando:** los escenarios fijan el formato de un prerrequisito en el contenido, cómo se redacta y se aprueba, qué pasa con un ciclo o con un prerrequisito que apunta a un objetivo que no existe, cómo cambia el orden de la ruta, dónde entra un objetivo nuevo y cómo se reordena, qué se hace con un objetivo que abarca otro, cuántos objetivos puede tener abiertos la persona a la vez, cómo enseña «Progreso» la ruta, qué enseña la aplicación tras un fallo y qué se registra en los CSV; el dominio lo siguen decidiendo solo los aciertos; y `make check-specs` está en verde.

**Leer primero:** la §2.11 de `docs/investigacion.md` (`git grep -n "^### 2.11" -- docs/investigacion.md`) y las «Propuestas para el dueño» de `docs/tickets/specs-investigar-ruta.md`; features/dominio.feature («No se avanza sin dominar», línea 114); features/diagnostico.feature («El diagnóstico da una ruta personalizada», línea 42); features/pantallas.feature («Progreso» enseña el dominio como un camino en orden, línea 576); features/material.feature (MATE-2, borradores; el «antes de» de las tareas, línea 669; «Lo aprobado conserva su fuente, y la fuente no adelanta la respuesta»; revisión una a una); config/peticion-ia.md (G1, «Cita no encontrada»); docs/tickets/specs-troceo-material.md («Sin índice»: el orden de las páginas hace hoy de orden de prerrequisitos).

## De dónde sale la idea

De LearnHarness (github.com/amosblomqvist/learnharness, AGPL-3.0), visto el 13-11-2026. Guarda en ficheros JSONL proposiciones y cadenas de razonamiento (premisas → conclusión), cada una enlazada con la sesión donde nació, y planifica la lección como el árbol de dependencias más pequeño entre lo que la persona sabe y su objetivo.

Se toma la idea, no el código: su licencia obligaría a publicar bajo AGPL lo que derive de él.

El 12-12-2026 el dueño añadió otra fuente de ideas: cómo los videojuegos dejan elegir qué objetivo perseguir antes que otro. Entra como hipótesis en `specs-investigar-ruta`.

## En qué se diferencia de LearnHarness

- **Lo que se guarda.** Su grafo guarda lo que se enseñó, y su documentación dice que no es una evaluación de quien aprende. Aquí el estado de cada objetivo ya lo da el dominio medido (MAST); el grafo solo añade las relaciones entre objetivos.
- **Quién lo escribe.** Allí lo extrae la IA sin revisión. Aquí es un borrador que no entra en una sesión hasta que la persona lo aprueba (MATE, «Un borrador nunca aparece en una sesión»).
- **El grano.** Allí son proposiciones sueltas. Aquí la unidad es el objetivo, que ya existe; bajar a proposiciones multiplicaría lo que hay que revisar.

## Evidencia

`docs/investigacion.md` no trata los grafos de prerrequisitos ni la secuenciación por dependencias. Lo más cercano está en `docs/investigacion-ia-generativa.md` (Chung et al. 2026, Taipei: +0,15 DE con una secuencia adaptativa por dificultad frente a una fija), que mide otra cosa: dificultad, no dependencias. `specs-investigar-ruta` escribirá aquí el resumen de la §2.11.

## Decisiones del dueño (12-12-2026)

1. **Investigar antes de especificar.** Es la respuesta a «El respaldo»: lo investiga `specs-investigar-ruta`, en la §2.11 de `docs/investigacion.md`, y este ticket espera a esa sección.
2. **Este ticket absorbe tres huecos** que el dueño encontró al añadir material de varios documentos que se solapan: colocar y reordenar objetivos, los niveles mezclados en un mismo objetivo y la libertad de elegir el siguiente. Los repetidos van a `specs-material-repetido`.
3. **El camino de «Progreso» que siga la ruta es de este ticket**, como dice la «Nota» de `docs/tickets/specs-rangos.md`. Por eso `features/pantallas.feature` entra en `toca`.
4. **Lo que queda en «Por decidir» se decide con el dueño cuando salga la §2.11**, a partir de sus «Propuestas para el dueño». Si el ticket crece de más, se divide entonces.

## Por decidir

- **El respaldo.** Respuesta (dueño, 12-12-2026): se investiga antes, en `specs-investigar-ruta` (decisión 1).
- **Qué hace un prerrequisito no dominado.** O bloquea el objetivo que depende de él (más estricto que hoy, que solo exige el anterior de la lista), o solo se enseña como aviso tras un fallo.
- **El diagnóstico.** Si fallar un objetivo en el diagnóstico permite dar por no dominados los que dependen de él sin preguntarlos, o si se siguen midiendo todos (DIAG-1: «mide con pruebas»).
- **Sin prerrequisitos aprobados.** Si el orden del contenido sigue valiendo como hasta ahora (propuesta: sí).
- **Colocar y reordenar.** Dónde entra un objetivo nuevo (la IA podría decir delante de cuál va, como el «antes de» de las tareas) y si la persona puede reordenar la ruta.
- **Los niveles.** Si un objetivo que mezcla dos niveles se parte en dos con un prerrequisito, o si un objetivo avanzado puede «abarcar» uno básico, de modo que practicar el avanzado lo repase.
- **La libertad de elegir.** Si la persona elige entre los objetivos desbloqueados o sigue la ruta en orden, y cuántos puede tener abiertos a la vez.
- **Verlo.** Si la persona ve el grafo dibujado o solo la lista de prerrequisitos de cada objetivo. Dibujarlo es trabajo de PANT; que el camino de «Progreso» siga la ruta, de este ticket (decisión 3).
