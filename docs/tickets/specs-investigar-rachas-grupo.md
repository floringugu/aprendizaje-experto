---
fase: specs
area: PANT
depende: [specs-rangos, pant-rangos]
toca: [docs/investigacion.md, docs/cobertura-investigacion.md, docs/tickets/specs-examen-final.md, docs/tickets/specs-descarga.md, docs/tickets/specs-investigar-rachas-grupo.md]
estado: hecho
---
# El informe dice si las rachas, los puntos, los rangos y el estudio en grupo ayudan a aprender

**Qué:** investigar en fuentes primarias tres preguntas y añadir lo encontrado a `docs/investigacion.md`, en una sección nueva de §2 con su fila en la tabla de §3 y sus referencias en §7. 1) Si las rachas y los puntos ayudan o perjudican a aprender y a mantener la práctica: efectos sobre el aprendizaje, no solo sobre el uso, y efectos de perder una racha. 2) Si los rangos, niveles e insignias ligados al dominio real tienen respaldo, y en qué condiciones. 3) Si estudiar en grupo (explicarse unos a otros, compartir preguntas, estudiar a la vez) aporta frente a estudiar solo. Cada hallazgo lleva su tamaño del efecto y su calidad, como el resto del informe. Termina con «## Propuestas para el dueño» en este ticket. No cambia `features/` ni `config/`: lo que se decida irá en tickets specs aparte.

**Hecho cuando:** la sección nueva responde a las tres preguntas con fuentes primarias citadas en §7 (metaanálisis o ensayos antes que estudios sueltos, y «según fuente secundaria» cuando lo sea); dice dónde la evidencia es débil o contradictoria; la tabla de §3 tiene su fila; «## Propuestas para el dueño» dice, para cada pregunta, qué haría la aplicación y qué no, con la cita; y `make check-specs` da verde.

**Leer primero:** `docs/investigacion.md` por partes, nunca entero: `git grep -n "^#" -- docs/investigacion.md` para el índice; `:13-21` (nota metodológica, cómo se citan las fuentes); `:105-112` (feedback); `:160-172` (§2.4, motivación y constancia); `:194-217` (§3, la tabla); `:301-310` (cómo empieza la bibliografía); `docs/tickets/specs-rangos.md` («## Decisiones del dueño»); `docs/plan.md:34` (una persona por instalación, sin cuentas).

## Por qué

El dueño, el 06-12-2026, propuso rachas, puntos, rangos y salas de estudio en grupo para que cueste menos mantener la práctica. El informe es la única fuente pedagógica (`docs/plan.md:7`) y no dice nada de rachas, puntos ni estudio en grupo. Los rangos salieron como extrapolación del autor (`specs-rangos`), y la racha y los puntos esperan a esta investigación (`docs/areas/PANT/DESIGN.md:222`, tras `pant-maqueta-rangos`).

## Decisiones del dueño (06-12-2026)

1. **Investigar antes de decidir rachas y puntos.** No entran en la aplicación hasta ver qué dice la evidencia.
2. **Un solo ticket con el estudio en grupo.** La comunidad y las salas de estudio esperan, porque chocan con «una persona por instalación, sin cuentas ni perfiles» (`docs/plan.md:34`). Esta investigación dice si merece la pena cambiar eso más adelante.
3. **Al final de los rangos.** Se lanza cuando estén hechas las pantallas de los rangos (`pant-rangos`, que `specs-rangos` añade a `depende`).
4. **Lo fusiona el dueño:** el informe tiene dueño en `.github/CODEOWNERS`.

## Lo que hizo este ticket (11-12-2026)

- **`docs/investigacion.md`:** la sección 2.7 («Rachas, puntos, rangos y estudio en grupo»), cuatro filas al final de la tabla de §3, una laguna en §6 y 49 referencias nuevas en §7. La sección separa siempre lo medido sobre aprendizaje de lo medido sobre uso, motivación y satisfacción.
- **`docs/cobertura-investigacion.md`:** las filas 59 a 62, una por cada fila nueva de §3, con su estado y su razón. Las filas de §3 nuevas obligan a ellas («cada técnica de la tabla del §3»), y por eso el `toca` las lleva.
- **Líneas movidas:** la sección nueva desplaza 53 líneas el §4. `docs/tickets/specs-examen-final.md` apuntaba a `docs/investigacion.md:218-226` (la definición de nivel experto) y ahora apunta a `:271-279`; `docs/tickets/specs-descarga.md` apuntaba a `:198` y `:283` y ahora a `:247` y `:336`. `docs/plan.md:44` tiene la misma referencia y solo la cambia un carril `ARNES`: va en el ticket `arnes-plan-ref-nivel-experto`.
- **Fuentes que no pude abrir.** Hanus y Fox (2015), Huang et al. (2020), Kyndt et al. (2013), Fiorella y Mayer (2013), Hamari (2017), Landers y Landers (2014) y Bandura y Schunk (1981) no están en el informe: no leí su resumen y no cito cifras suyas. Si el dueño quiere afinar la magnitud de la gamificación en aprendizaje, el primer paso es abrir Huang et al. (2020) y Bai et al. (2020) completos.

## Propuestas para el dueño

Son propuestas, no decisiones: cada una que se acepte va a un ticket specs aparte. Las citas están en `docs/investigacion.md` §2.7 (las referencias, en §7).

### 1. Rachas y puntos

**Lo que dice la evidencia, en corto.** Destacar una racha intacta aumentó la continuación en decisiones y en un ensayo (efecto prometedor sobre el uso; Silverman y Barasch, 2023; Aulagnon et al., 2025), pero no hay prueba de que mejore el aprendizaje: el único ensayo lo midió en el 2,3 % de su muestra, con selección distinta entre brazos. Los puntos por actividad suben la cantidad, no la calidad (Mekler et al., 2017), y las recompensas contingentes a la tarea redujeron la elección libre de la tarea (Deci et al., 1999, sobre todo recompensas tangibles). Destacar una racha rota baja la continuación (45,2 % frente a 60,9 %; Silverman y Barasch, 2023). Sobre la ansiedad por perderla no hay estudios cuantitativos.

**Lo que haría la aplicación:**

- **Cero puntos por actividad** (sesiones, intentos, tiempo). Es lo que ya hacen los rangos de `specs-rangos`: premian dominio y retención.
- **Apoyar la constancia con lo que sí tiene respaldo:** las intenciones de implementación del bucle semanal (d = 0,27 a 0,66 en conducta general, según fuentes secundarias y marcadas (†); Gollwitzer y Sheeran, 2006; actualización de 2024, §2.4) y ver el progreso hacia la meta (d+ = 0,40; Harkin et al., 2016), que ya enseña «Progreso».
- **Si el dueño quiere una racha de todos modos,** una variante de menor riesgo, que es extrapolación del autor sin ensayo propio: que cuente semanas con la sesión hecha y no días, que se pueda reparar (Silverman y Barasch, 2023; Sharif y Shu, 2017), que se enseñe solo mientras está intacta y que un fallo aislado no pese (Lally et al., 2010, de hábitos cotidianos y marcado (†) en el informe). Antes de decidirlo, mirar los registros de uso de la propia aplicación: si la gente ya vuelve sin racha, la racha no resuelve nada.

**Lo que no haría:**

- Puntos o insignias por cantidad: más insignias se asociaron a más evitación del rendimiento, sobre todo con bajo rendimiento (Abramovich et al., 2013; correlacional, n = 51, prometedor-débil).
- Destacar una racha rota (Silverman y Barasch, 2023; Ingalls et al., 2026 lo apoya en cualitativo). Avisar de que «se pierde» es extrapolación: ninguna de las dos citas lo mide.
- Tablas de clasificación: ya las descarta `specs-rangos` (decisión 11), y el estudio de Mekler et al. (2017) no las encuentra mejores en calidad.
- Citar el g = 0,49 de la gamificación como lo esperable: bajo diseño riguroso es 0,42 y solo en aprendizaje (Sailer y Homner, 2020), y los metaanálisis no separan la racha del resto.

### 2. Rangos, niveles e insignias ligados al dominio

**Lo que dice la evidencia, en corto.** No encontré ningún experimento que compare un nivel ligado al dominio con uno ligado al tiempo o a los intentos: lo que respalda los rangos de `specs-rangos` es indirecto. Ver el progreso hacia una meta y registrarlo ayuda al logro (d+ = 0,40; Harkin et al., 2016), una meta específica y difícil rinde más (Epton et al., 2017; Locke y Latham, 2002), el mastery learning exige un criterio claro de dominio (Kulik et al., 1990) y la información sobre la tarea funciona mejor que la dirigida al yo (Kluger y DeNisi, 1996). Las insignias no elevaron la motivación intrínseca medida (Facey-Shaw et al., 2020).

**Lo que haría la aplicación:**

- **Mantener los rangos como están:** salen del dominio y de la retención, enseñan la barra hacia el umbral en Bronce y la fecha de la próxima prueba en Plata y Oro, y el paso 1 los dice como información sobre la tarea.
- **Escribir los textos de los rangos como estado del objetivo** («O1 baja a Bronce II»), no como juicio de la persona (Kluger y DeNisi, 1996).
- **Marcarlo como extrapolación en el informe,** como ya hace `specs-rangos`, y medirlo en la propia aplicación antes de añadir más niveles.

**Lo que no haría:**

- Niveles por días, por intentos o por cantidad de insignias (Abramovich et al., 2013; Deci et al., 1999). Ligar el nivel al dominio tampoco está libre de riesgo: las recompensas contingentes al rendimiento también redujeron la elección libre (d = −0,28; Deci et al., 1999; 2.7), y no hay prueba de que sea inocuo.
- Esperar que los rangos suban la motivación intrínseca: la evidencia solo da más competencia percibida con gráficos de rendimiento e insignias (Sailer et al., 2017).
- Más rangos por encima de Diamante ni insignias sueltas: no hay respaldo para multiplicarlos.

### 3. Estudio en grupo

**Lo que dice la evidencia, en corto.** Tutoría entre iguales y aprendizaje cooperativo mejoran el logro (d = 0,33, g = 0,40), pero con alumnado escolar y estructura (Rohrbeck et al., 2003; Tenenbaum et al., 2020). Enseñar a otros ayuda (g = 0,35 a 0,56; Kobayashi, 2019), y parte del beneficio parece ser de recuperación: enseñar sin notas equivalió a practicar la recuperación en un estudio de laboratorio (Koh et al., 2018). Compartir preguntas tiene solo evidencia correlacional (Hardy et al., 2014; Kay et al., 2019) y generarlas uno mismo sí tiene experimental (Rosenshine et al., 1996; Ebersbach et al., 2020). Estudiar a la vez tiene evidencia de satisfacción, no de aprendizaje, y frena las tareas complejas (Bond y Titus, 1983). Un compañero de responsabilidad no mejoró el estudio en un ensayo (Li et al., 2025) y subió los registros bajando el tiempo real en otro estudio (Zhang et al., 2025).

**Lo que haría la aplicación:**

- **No cambiar «una persona por instalación, sin cuentas ni perfiles»** (`docs/plan.md:34`): la evidencia no justifica una comunidad, y lo que sí tiene respaldo se consigue en solitario.
- **Estudiar dos tickets specs,** a decidir por el dueño, que llevan al individuo lo que funciona del grupo: (a) «explica el objetivo con tus palabras, sin mirar» como formato de recuperación, que capta parte del beneficio de enseñar (Koh et al., 2018; antes de escribirlo, ver si RECU ya lo recoge). Iría sobre la instrucción, no sobre un ejemplo resuelto: la 2.2 desaconseja combinar autoexplicación y ejemplos resueltos; (b) pedir que la persona escriba una pregunta propia sobre el objetivo antes de la prueba (Rosenshine et al., 1996; Ebersbach et al., 2020).
- **Si algún día se abre al grupo,** las condiciones con respaldo son grupos pequeños, tutoría estructurada, aportación identificable de cada persona (Karau y Williams, 1993) y la prueba colaborativa en parejas como complemento (Cortright et al., 2003; Marion y Thorley, 2016). Habría que probarlo con adultos antes: casi todo está en alumnado escolar.

**Lo que no haría:**

- Salas de estudio simultáneas: sin evidencia de aprendizaje; Bond y Titus (1983) miden facilitación social en tareas, con efecto pequeño o negativo en las complejas, y aplicarlo a las salas es extrapolación.
- Compañero de responsabilidad: efectos mixtos o negativos sobre el estudio real (Li et al., 2025; Zhang et al., 2025).
- Compartir o puntuar preguntas entre personas, ni clasificaciones: solo hay asociaciones, con autoselección.
- Sustituir la práctica de recuperación por actividad social: la adherencia por apoyo social está en salud y ejercicio (DiMatteo, 2004; Carron et al., 1996), no en estudio.

### Tickets que saldrían, si el dueño acepta

Ninguno se crea en este PR.

- `specs-explicar-sin-mirar` y `specs-pregunta-propia` (specs, RECU): las dos propuestas del apartado 3, tras ver si RECU ya las recoge.
- `specs-racha-reparable` (specs, PANT, opcional): solo si el dueño quiere una racha pese a lo anterior, con las condiciones del apartado 1 y la medida de uso previa.
