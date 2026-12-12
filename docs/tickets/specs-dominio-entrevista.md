---
fase: specs
area: MATE
depende: [specs-material-repetido]
toca: [features/material.feature, config/peticion-ia.md, config/parametros/maximo_preguntas_entrevista.json, config/en-rojo/MATE-*, docs/tickets/specs-dominio-entrevista.md, docs/tickets/*-entrevista.md]
estado: abierto
---
# Al crear un dominio, una entrevista corta, y la app propone fuentes de calidad para aprobar

**Qué:** hoy un dominio nace del material que sube la persona, y de nada más (`features/material.feature:27`, MATE-1). Especificar una entrevista opcional al crear el dominio, en el PC, de como mucho 8 preguntas (`config/parametros/maximo_preguntas_entrevista.json`), todas saltables. Cuatro son fijas: qué parte de la materia, para qué, hasta dónde y cuánto sabe ya; las demás las añade la IA para esa materia. Con las respuestas, la IA busca en internet fuentes de acceso libre que cumplan los criterios de `config/peticion-ia.md`, y la app las propone. La app descarga cada fuente antes de enseñarla, y cada una dice su institución, su dirección web y qué aporta. La persona aprueba cada fuente y, aprobada, entra como cualquier material (MATE-1 a MATE-3). La persona puede pedir fuentes también más tarde. Si el material que sube deja fuera figuras o perspectivas (mujeres, personas negras, otros países y culturas), la app se lo dice y le propone fuentes que las cubran. Crea los tickets que le siguen, como `specs-rangos`.

**Hecho cuando:** los escenarios fijan cuándo se ofrece la entrevista y cómo se salta entera o pregunta a pregunta; las cuatro preguntas fijas y el tope; que el nivel declarado solo elige la primera fuente y que el dominio lo sigue midiendo el diagnóstico; qué fuentes se proponen (solo de acceso libre, descargadas antes de enseñarlas, con institución, dirección y aporte) y qué pasa si una no se descarga; que cada fuente se aprueba una a una y entra como material; y el aviso de las perspectivas que faltan. Además, `config/peticion-ia.md` lleva los dos juegos de criterios y el de diversidad, el parámetro dice su nivel de evidencia, los escenarios nuevos están en `config/en-rojo/`, los tickets que le siguen están escritos y `make check-specs` da verde.

**Leer primero:** `features/material.feature:27` (MATE-1, cómo se añade el material), `:84` (una URL se guarda como copia), `:138` (MATE-2) y `:574` (MATE-3, las marcas y las citas); `features/tareas.feature:133` y `:178` (la búsqueda de exámenes oficiales, el precedente); `config/peticion-ia.md:19` (G1: cada pieza solo afirma lo que dice su cita) y `:74-75` (F1 y F2); `features/dominio.feature:5-7` (el dominio no se mide con la autoevaluación); `features/diagnostico.feature:42`; `docs/plan.md:64` (las herramientas de red las concreta el ticket que implementa); `config/parametros/maximo_paginas_por_borrador.json`, como modelo del parámetro; y `docs/tickets/specs-material-repetido.md`.

## Por qué

El 12-12-2026, al diseñar `specs-material-repetido`, el dueño propuso dos cosas: que la app ayude a definir la materia al crear el dominio, y que busque ella fuentes de calidad, de instituciones de prestigio, para quien no las tiene. Hoy la calidad del material depende solo de lo que suba la persona.

El precedente está en el examen final. Si el material no trae exámenes, la IA busca exámenes oficiales de grandes universidades y cita cada uno con su universidad y su dirección (`config/peticion-ia.md:74-75`, `features/tareas.feature:178`).

El dueño añadió que las fuentes tengan riqueza investigadora: no solo la historia de grandes héroes masculinos, también grandes figuras femeninas, negras y de otros países, en todos los ámbitos. Cada pieza solo afirma lo que dice el fragmento que cita (G1, `config/peticion-ia.md:19`), así que la IA no puede añadirlas al redactar: tienen que llegar con las fuentes.

## Decisiones del dueño (12-12-2026)

1. **La entrevista es opcional.** Se ofrece al crear el dominio y se puede saltar entera. Quien trae su PDF crea el dominio como hoy, y puede pedir fuentes después.
2. **Se hace en el PC**, como el resto del material (`features/material.feature:29`).
3. **Como mucho 8 preguntas, todas saltables:** las cuatro fijas y hasta cuatro de la IA. El 8 va en `config/parametros/maximo_preguntas_entrevista.json` como decisión del autor.
4. **El nivel declarado solo elige la primera fuente.** El dominio no se mide con la autoevaluación (`features/dominio.feature:5-7`), y los juicios de lo que uno sabe están sesgados (`docs/investigacion.md:176`). Después mide el diagnóstico, como siempre. Si la fuente no encaja, la persona pide otras.
5. **Solo fuentes de acceso libre:** lo que se lee sin pagar ni iniciar sesión. La app lo descarga, comprueba que existe y guarda su copia, como con una URL (`features/material.feature:84`).
6. **Cada fuente se aprueba una a una.** Aprobada, entra como cualquier material: sus piezas pasan por MATE-2 y MATE-3, con sus citas comprobadas.
7. **Los criterios de calidad los escriben el dueño y el autor, y la IA los sigue al proponer.** Van en `config/peticion-ia.md`, como F1 y F2, y parten de los indicadores habituales: la aportación investigadora de la institución (artículos y descubrimientos), la calidad del escrito científico, la novedad y los últimos avances. Hay dos juegos:
   - para quien empieza, material didáctico de instituciones con esa aportación reconocida;
   - para quien ya sabe, además revisiones y artículos, y la novedad pesa más.
8. **La riqueza investigadora vale en los dos juegos.** El conjunto de fuentes propuestas cubre figuras y perspectivas diversas: mujeres, personas negras, otros países y culturas, en historia, ciencia, tecnología, economía y sociedad. Cada fuente dice qué aporta. Si el material que sube la persona las deja fuera, la app se lo dice y le propone fuentes que las cubran.
9. **Respaldo: `@extrapolacion`, decisión del autor**, como la búsqueda de exámenes (`specs-examen-final`, 06-12-2026). Lleva sus protecciones: los criterios escritos, la descarga, la aprobación de cada fuente y las citas comprobadas.
10. **Va detrás de `specs-material-repetido`.** Las fuentes nuevas se solapan con el material que ya hay, y sin aquel ticket la IA redactaría repetidos.
11. **Crea los tickets que le siguen**, como `specs-rangos`: la maqueta de la entrevista y de las fuentes propuestas, los pasos de aceptación y el impl, con ids acabados en `-entrevista`. Las herramientas de red las concreta el impl (`docs/plan.md:64`).
12. **Lo fusiona el dueño:** `features/` y `config/` tienen dueño en `.github/CODEOWNERS`.
