---
fase: specs
area: RECU
depende: []
toca: [docs/investigacion.md, docs/investigacion-ia-generativa.md, docs/cobertura-investigacion.md, docs/tickets/specs-escritura-oral-diseno.md, docs/tickets/specs-examen-final.md, docs/tickets/specs-descarga.md, docs/tickets/specs-preguntas-abiertas.md, docs/tickets/specs-parametros-adaptativos.md]
estado: hecho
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

## Lo que hizo este ticket (12-12-2026)

- **`docs/investigacion.md`:** la sección 2.8 («Escritura larga, explicación oral y criterio de diseño»), tres filas al final de la tabla de §3, una laguna en §6 y 58 referencias nuevas en §7. La sección separa siempre lo medido sobre aprendizaje, lo medido sobre la nota o la calidad del texto o del diseño, y lo medido sobre la satisfacción.
- **`docs/investigacion-ia-generativa.md`:** la sección 2.6 («Fiabilidad del modelo al corregir un texto largo, una explicación oral transcrita y una crítica de diseño»), la laguna 12 en §5 y un grupo nuevo en la bibliografía. Casi todo lo que mide es acuerdo con personas correctoras; ningún estudio mide el aprendizaje de quien recibe la corrección.
- **`docs/cobertura-investigacion.md`:** las filas 63 a 65, una por cada fila nueva de §3, y los olvidos O17 a O19.
- **Líneas movidas:** la sección 2.8 desplaza 53 líneas la tabla de §3, y 56 el §4 y lo que sigue, por las tres filas nuevas; la 2.6 desplaza 76 líneas el §3 del informe de IA. `docs/tickets/specs-examen-final.md` apuntaba a `docs/investigacion.md:271-279` (la definición operativa de nivel experto) y ahora a `:327-335`; `docs/tickets/specs-descarga.md` apuntaba a `:247` y `:336` y ahora a `:300` y `:392` (el `:176` no se mueve); `docs/tickets/specs-parametros-adaptativos.md` apuntaba a `:295` y ahora a `:351` (el `:178` no se mueve). Ninguna referencia a líneas de `docs/investigacion-ia-generativa.md` estaba por encima de la 172. `docs/plan.md:44` y `docs/tickets/arnes-plan-ref-nivel-experto.md` no se tocan (el segundo es el ticket que lo arregla); en `docs/tickets/specs-investigar-rachas-grupo.md` la referencia es texto histórico de lo que hizo ese ticket, y se deja.
- **No encontré.** Ningún ensayo en adultos que compare un texto largo con la recuperación corta con una misma prueba diferida; ninguno que mida el efecto de revisar un borrador sobre el aprendizaje del contenido; ninguno que corrija explicaciones orales de contenido técnico con transcripción automática, con acento y con personas que estudian; ninguno que entrene el criterio de diseño con feedback y mida después el criterio en un diseño nuevo. Las fuentes que solo pude leer por su resumen o por una fuente secundaria lo dicen en §7.

## Propuestas para el dueño

Son propuestas, no decisiones: cada una que se acepte va a un ticket specs aparte. Las citas están en `docs/investigacion.md` §2.8 y en `docs/investigacion-ia-generativa.md` §2.6 (las referencias, en sus bibliografías).

### 1. Escritura larga

**Lo que dice la evidencia, en corto.** Escribir para aprender mejora las pruebas de contenido en escolares (g = 0,30; Graham et al., 2020), pero no hay ensayo en adultos que compare un texto largo con la recuperación corta con la misma prueba diferida. Con tareas de escritura más largas el efecto fue menor en un metaanálisis (Bangert-Drowns et al., 2004), y en el otro las características de la tarea no lo moderaron (Graham et al., 2020); ambos son de escolares. Combinar tareas generativas y de recuperación superó a las generativas solas en retención y a la recuperación sola en comprensión (Obergassel et al., 2025, un estudio); qué tarea ayuda depende de la cohesión del texto (Roelle y Nückles, 2019). Las rúbricas suben la nota de la tarea (g = 0,57, o 0,33 a 0,45 corregido por sesgo de publicación, con intervalo de predicción de −0,56 a 1,70; Panadero et al., 2023) y el feedback entre pares sobre un texto, su calidad (g = 0,91; Huisman et al., 2019); nada de eso mide el aprendizaje. Una revisión posterior al feedback no tiene medida aislada sobre el aprendizaje. La IA como corrector: acuerdo con personas de −0,04 a 0,62 (QWK) según el modelo y el prompt, 0,758 con unos 100 ensayos humanos de calibración (un solo conjunto escolar, preimpresión) y repetibilidad baja (`docs/investigacion-ia-generativa.md` §2.6).

**Lo que haría la aplicación:**

- **Mantener la recuperación corta como base** y no sustituirla por texto largo.
- **Si hay escritura larga, una tarea de integrar o transformar** (explicar con las propias palabras un conjunto de objetivos, o aplicarlos a un caso) con un criterio claro, combinada con recuperación (Obergassel et al., 2025, el único que encontré que mide la combinación). Un cuasiexperimento con ensayo, revisión entre pares y metacognición (Mynlieff et al., 2014) da apoyo indirecto para el ensayo con revisión, no para combinar: no se comparó con recuperación y no benefició a quienes partían de la puntuación más baja.
- **La IA solo como primera lectora de una rúbrica**: un borrador de señales por criterio, que la persona ve y puede discutir, sin nota única ni decisión sobre el dominio.

**Lo que no haría:**

- **No prometer que la rúbrica, el feedback o la revisión suban el aprendizaje**: solo está medido que el feedback mejora la calidad del texto y que la rúbrica sube la nota de la tarea; el efecto de revisar no está aislado.
- **No usar la nota de la IA para decidir el dominio** de un objetivo: ninguna de las tres tareas cumple sin calibración local (`docs/investigacion-ia-generativa.md` §2.6.6).
- **No sustituir la prueba de recuperación del examen final** por un texto largo.

**Propuesta (recomendada):** un ticket specs que añada una tarea opcional de integrar con rúbrica de criterios comprobables, en una fase por decidir (la §3 la pone en «Intermedio–experto»; extrapolación del autor), sin cuenta para el dominio, con la IA como primera lectora. Antes de que cuente para algo, medir el acuerdo de la IA con dos correctores humanos sobre trabajos de la propia población.

### 2. Explicación oral

**Lo que dice la evidencia, en corto.** En explicar sin notas, parte del beneficio parece ser recuperar de memoria (Koh et al., 2018, un laboratorio); enseñar o prepararse para enseñar tiene g = 0,35 a 0,56 (Kobayashi, 2019) y la autoexplicación g = 0,55 (Bisra et al., 2018, sin análisis de la modalidad). Hablar frente a escribir: oral mejor en conocimiento conceptual (g = 0,34 frente a −0,07; Lachner et al., 2021, casi todo de los mismos laboratorios), y escrito mejor al autoexplicarse leyendo (McCrudden et al., 2024): especulativo, en direcciones opuestas. La transcripción automática tiene un WER de 3 % en español leído y, con acento africano y vocabulario clínico en inglés, de 37 % en general y 45 % en términos médicos (Afonja et al., 2024); para español técnico hablado no hay medida. Cerca del 1 % de las transcripciones contenía frases inventadas (Koenecke et al., 2024). Ningún estudio corrige con transcripción y rúbrica la explicación oral de contenido técnico de adultos que estudian.

**Lo que haría la aplicación:**

- **Tratar «explicar sin mirar» como una forma de recuperar**, que no cuenta para el dominio y lleva feedback (por ejemplo, la respuesta modelo para comparar), sin afirmar que hablar supere a escribir (enlaza con O16).
- **Si se corrige con IA, un piloto propio antes de decidir**: transcripción visible y corregible por la persona y dos correctores humanos, que es la medida que falta (`docs/investigacion-ia-generativa.md` §2.6.6). Medir además el WER sobre los términos clave del contenido y revisar las frases inventadas (Koenecke et al., 2024) es idea del autor del ticket, que el informe no trata.
- **La IA solo como primera lectora** con la transcripción a la vista, no como nota.

**Lo que no haría:**

- **No ofrecer la explicación oral como mejor que la escrita**, ni lo contrario: no hay base.
- **No corregir lo oral con nota** mientras el piloto no se haya hecho; el WER sube en términos técnicos y con acento, y puede inventar texto.

**Propuesta (recomendada):** que `specs-explicar-sin-mirar` (O16) admita la respuesta escrita u oral sin preferir ninguna y sin corrección automática de lo oral, y que la corrección con transcripción espere a un piloto con la población y el contenido reales (por ejemplo, 20 explicaciones con dos correctores humanos; el número es del autor del ticket y no sale del informe).

### 3. Criterio de diseño

**Lo que dice la evidencia, en corto.** Comparar casos buscando lo común y después el principio mejora la transferencia (d = 0,50 en 57 experimentos, según fuente secundaria, Alfieri et al., 2013; d = 0,46 a una semana, Schalk et al., 2016; con estudiantes de máster y mandos de ventas, 40 % frente a 22 % de contratos con la estrategia entrenada, p = 0,06, Loewenstein et al., 2003, y con consultores, 59 % frente a 33 %, Gentner et al., 2004). Es transferencia de un principio, no juicio de diseño. Las críticas guiadas, el juicio comparativo y la evaluación entre pares miden la tarea inmediata o la calidad del comentario que se escribe, no la transferencia (Bouwer et al., 2018; Bartholomew et al., 2020; Kulkarni et al., 2016; Ngoon et al., 2018). La evaluación entre pares sube el rendimiento académico (g = 0,31; Double et al., 2020), sin separar la prueba de la nota. Hay muy poca evidencia empírica sobre cómo se desarrolla el juicio evaluativo (Tai et al., 2018), y el juicio solo se entrena donde el feedback es rápido y preciso, que en un diseño suele llegar tarde y ruidoso (Kahneman y Klein, 2009; inferencia del autor). La IA como corrector: UML con una lista de puntos comprobables, Pearson de hasta 0,78 (un corrector de referencia, preimpresión); en crítica abierta, solo el 13,1 % de los comentarios del modelo se validó (UICrit; `docs/investigacion-ia-generativa.md` §2.6).

**Lo que haría la aplicación:**

- **Comparar casos contrastantes**: dos casos lado a lado, buscar lo común y enunciar después el principio, sin darlo antes (Alfieri et al., 2013; Schalk et al., 2016).
- **La IA solo como lista de puntos comprobables** contra criterios escritos, que la persona contrasta con su diseño.
- **Dar el feedback pronto**, por el riesgo del feedback lento (Kahneman y Klein, 2009; inferencia del autor), y con el criterio a la vista (idea del autor del ticket, el informe no la trata).

**Lo que no haría:**

- **No prometer que se entrena el criterio de diseño**: no hay estudio que lo mida con feedback y un diseño nuevo.
- **No añadir críticas abiertas de la IA**, juicio comparativo ni evaluación entre pares como técnica de aprendizaje: no hay transferencia medida, y el efecto de la evaluación entre pares en el rendimiento no separa la prueba de la nota.
- **No dar nota de diseño con IA.**

**Propuesta (recomendada):** un ticket specs que añada la comparación de dos casos contrastantes en una fase por decidir (la §3 la pone en «Intermedio–experto»; extrapolación del autor), con el principio después, y que deje el entrenamiento del criterio y la crítica con IA fuera hasta que haya evidencia con transferencia medida.
