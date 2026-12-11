---
fase: specs
area: RECU
depende: []
toca: [docs/investigacion.md, docs/investigacion-ia-generativa.md, docs/cobertura-investigacion.md, docs/tickets/specs-escritura-oral-diseno.md, docs/tickets/specs-examen-final.md, docs/tickets/specs-descarga.md, docs/tickets/specs-preguntas-abiertas.md]
estado: abierto
---
# El informe dice si practicar la escritura larga, la explicación oral y el criterio de diseño ayuda a aprender, y cómo corregirlos

**Qué:** investigar en fuentes primarias tres preguntas. Lo que se aprende va a `docs/investigacion.md`, en una sección 2.8 nueva, con su fila en la tabla de §3, sus lagunas en §6 y sus referencias en §7. Lo de si la IA corrige bien va a `docs/investigacion-ia-generativa.md`, en su §2 y su bibliografía. Las tres preguntas: 1) Si escribir textos largos (explicaciones, argumentos, informes) hace aprender y transferir más que recuperar con preguntas cortas, y qué hace falta: rúbrica, feedback, revisión. 2) Si explicar en voz alta (a uno mismo o a otro) ayuda frente a escribir o a solo recuperar, y si una transcripción automática más una rúbrica corrigen bien. 3) Si el criterio de diseño (juzgar soluciones, comparar casos, criticar con criterios) se entrena con práctica y feedback, y con qué tipos de ejercicio. Cada hallazgo lleva su tamaño del efecto y su calidad, como el resto del informe, y separa lo medido sobre el aprendizaje de lo medido sobre la nota o la satisfacción. Las destrezas físicas (laboratorio, instrumento, deporte) quedan fuera. Termina con «## Propuestas para el dueño» en este ticket. No cambia `features/` ni `config/`: lo que se decida irá en tickets specs aparte.

**Hecho cuando:** la §2.8 responde a las tres preguntas con fuentes primarias citadas en §7 (metaanálisis o ensayos antes que estudios sueltos, y «según fuente secundaria» cuando lo sea); dice dónde la evidencia es débil o contradictoria; la tabla de §3 y `docs/cobertura-investigacion.md` tienen sus filas; el informe de IA dice con qué fiabilidad corrige un modelo un texto largo, una transcripción oral y una crítica de diseño; toda referencia a una línea de los dos informes que se haya movido apunta a la línea nueva; «## Propuestas para el dueño» dice, para cada pregunta, qué haría la aplicación y qué no, con la cita; y `make check-specs` da verde.

**Leer primero:** los dos informes por partes, nunca enteros: `git grep -n "^#" -- docs/investigacion.md docs/investigacion-ia-generativa.md` para los índices; `docs/investigacion.md:13-21` (nota metodológica, cómo se citan las fuentes); la §2.7 de `docs/investigacion.md` como modelo de sección nueva; la §2.1 de `docs/investigacion-ia-generativa.md` (el modelo como corrector con rúbrica), que ya cubre parte de la pregunta 1; y «## Lo que hizo este ticket» de `docs/tickets/specs-investigar-rachas-grupo.md`, que dice cómo se arreglaron las líneas movidas.

## Por qué

El 11-12-2026 el dueño señaló que «el diseño, la escritura larga y lo oral quedan fuera, y en muchas carreras son la mitad». El informe es la única fuente pedagógica (`docs/plan.md:7`) y no los trata:
- `docs/investigacion.md` no contiene «escritura» ni «en voz alta»;
- sus coincidencias de «oral» son palabras como «temporal».

Lo que sí hay es lo del modelo como corrector con rúbrica, en `docs/investigacion-ia-generativa.md` §2.1.

## Decisiones del dueño (11-12-2026)

1. **Investigar antes de diseñar.** La escritura larga, lo oral y el diseño no entran en la aplicación hasta ver qué dice la evidencia.
2. **Un solo ticket para las tres.** Comparten la forma de corregir: una rúbrica, con la IA como primera lectora.
3. **Las destrezas físicas quedan fuera.**
4. **Las líneas movidas se arreglan en este PR.** La sección nueva desplaza el §3 y lo que sigue. Hay que buscar toda referencia a una línea de los dos informes con `git grep -n -E "investigacion(-ia-generativa)?\.md" -- docs/ features/ config/`, y también las que solo dicen `:NNN` tras nombrar el informe. Cada una se pone al día, añadiendo su fichero a `toca` si no está.
   - `docs/plan.md:44` no se toca: lo arregla `arnes-plan-ref-nivel-experto`.
5. **Detrás va la investigación de la dosis de estudio** (`specs-investigar-dosis-estudio`), que escribe en los mismos ficheros.
6. **Lo fusiona el dueño:** los informes tienen dueño en `.github/CODEOWNERS`.
