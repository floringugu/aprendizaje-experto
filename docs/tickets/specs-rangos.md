---
fase: specs
area: MAST
depende: [specs-examen-final, bucl-cierre]
toca: [features/dominio.feature, features/pantallas.feature, features/bucle.feature, config/parametros/, config/en-rojo/MAST-*, config/en-rojo/PANT-*, config/en-rojo/BUCL-*, docs/cobertura-investigacion.md, docs/tickets/specs-rangos.md, docs/tickets/pant-maqueta-rangos.md, docs/tickets/*-pasos-rangos.md, docs/tickets/*-rangos.md, docs/tickets/specs-investigar-rachas-grupo.md]
estado: hecho
---
# Cada objetivo tiene un rango, de Bronce a Diamante, y cada dominio el color de su fase

**Qué:** especificar los rangos de progreso con las decisiones del dueño del 06-12-2026 (abajo). En `features/dominio.feature` (MAST), una regla nueva da el rango de cada objetivo a partir de lo que la aplicación ya mide: sin rango, Bronce I a III, Plata, Oro y Diamante. En `features/pantallas.feature` (PANT), van tres cosas: Hoy pinta cada dominio con el color de su fase; la pantalla nueva «Progreso» enseña el camino de los objetivos y su lista; y una tarjeta explica los rangos al empezar. En `features/bucle.feature` (BUCL), el paso 1 dice los cambios de rango. Los cortes de Bronce van a `config/parametros/`, y cada escenario nuevo o cambiado lleva su fichero en `config/en-rojo/`. Después escribe los tickets que siguen («## Tickets que siguen») y añade el ticket de pantallas al `depende` de `specs-investigar-rachas-grupo`.

**Hecho cuando:** las reglas nuevas dicen las decisiones 1 a 12 de abajo con sus IDs `<ÁREA>-n.m` y la etiqueta `@extrapolacion`, citando `docs/investigacion.md:111` y `:162` donde apoyan; ningún texto nombra una aplicación o una marca; los cortes de Bronce están en `config/parametros/`, cada uno con su nivel de evidencia; hay un fichero en `config/en-rojo/` por cada escenario nuevo o cambiado; los tickets que siguen están escritos y `npm run tickets` los da por buenos; y `make check-specs` da verde.

**Leer primero:** `features/dominio.feature:29-50` (dominio con el umbral), `:111-128` (MAST-2, el orden de los objetivos), `:148-172` (MAST-4, perder el dominio), `:190-210` (MAST-5, la fase no retrocede) y `:370-416` (MAST-7, retención diferida, y MAST-8, ítems reservados); `features/pantallas.feature:474-510` (PANT-9, el aviso de inicio); `features/bucle.feature:48-60` (los cinco pasos); `config/parametros/umbral_dominio.json` y `retencion_diferida_semanas.json`; `docs/investigacion.md:111` y `:162`; `docs/areas/PANT/DESIGN.md:222`; `docs/tickets/pant-maquetas.md:49` (decisión 15); `docs/tickets/tare-pantallas.md` (cómo espera unas pantallas a su maqueta aprobada); `docs/tickets/specs-examen-final.md` («## Tickets que siguen», un specs vecino que reabre áreas cerradas); el plan §6, «Pendientes de un área cerrada» (`git grep -n "Pendientes de un área cerrada" -- docs/plan.md`).

## Por qué

El dueño, el 06-12-2026, quiere que el progreso real se vea con rangos, con colores por objetivo y un mapa del dominio, para que la gente que use la aplicación no pierda la motivación. Hoy la aplicación sabe qué objetivos están dominados (`features/dominio.feature:29`), cuáles se recuerdan en diferido (`:370`) y en qué fase está cada dominio (`:190`), pero no lo enseña junto. El informe da el respaldo: la información rica sobre la tarea funciona mejor que los elogios o las notas, también para la motivación (`docs/investigacion.md:111`, d = 0,33), y la regulación introyectada se asocia con peor rendimiento (`:162`). Por eso el rango informa del dominio real, sin premiar la actividad ni comparar con nadie. La racha y los puntos que esperaban su ticket specs (`docs/areas/PANT/DESIGN.md:222`) no entran aquí: el dueño los deja para después de `specs-investigar-rachas-grupo`.

## Decisiones del dueño (06-12-2026; extrapolación del autor)

1. **El rango de un objetivo sale del dominio y de la retención.** Ningún intento, ningún objetivo sin rango; con intentos y sin dominar, Bronce; dominado, Plata; sigue dominado tras la primera prueba de retención configurada (hoy, 1 semana), Oro; sigue dominado tras la última (hoy, 4 semanas), Diamante. Premia recordar, que es lo que apoya el informe, y usa datos que ya se registran: el rango se calcula, no se guarda, y no hay CSV nuevo.
2. **Bronce tiene tres niveles por el acierto sin ayuda.** Bronce I por debajo del 50 %, II desde el 50 % y III desde el 70 %; con el umbral de dominio (85 %) pasa a Plata. Los cortes van a `config/parametros/` como extrapolación del autor. Es el tramo más largo, y así se ve avanzar. Plata y Oro no tienen niveles: enseñan la fecha de su próxima prueba de retención. Niveles por días o por número de intentos premiarían esperar o practicar, no aprender.
3. **Si el objetivo deja de estar dominado, vuelve a Bronce**, con el nivel que dé su acierto. El rango dice siempre la verdad de hoy y señala qué repasar. Al dominarlo otra vez, vuelve a Plata y sus pruebas de retención se programan de nuevo (MAST-7.1).
4. **Un objetivo sin practicar no tiene rango y va en gris; uno cerrado (MAST-2.1) lleva además un candado.**
5. **Los rangos se llaman Bronce, Plata, Oro y Diamante, sin frase al lado.** Nombres genéricos de metales, sin copiar ninguna marca.
6. **El rango de un dominio es su fase:** Novato, Intermedio, Avanzado y Experto, cada una con su color. Ya existe, no retrocede (MAST-5) y no añade ningún cálculo. Experto llega con los dos «Examen final» (`specs-examen-final`).
7. **Hoy pinta cada dominio con el color de su fase**, y al tocarlo se abre la pantalla nueva **«Progreso»**.
8. **Progreso enseña el dominio como un camino en orden:** cada objetivo es una parada con el color de su rango, y los cerrados van en gris con candado. Debajo, la lista de objetivos con su rango y, en Bronce, la barra hacia el umbral con el porcentaje; en Plata y Oro, la fecha de la próxima prueba.
9. **Una tarjeta breve explica los rangos al empezar**, una sola vez, justo después del aviso de títulos (PANT-9), y se puede volver a ver siempre desde un «?» en Progreso.
10. **El paso 1 del bucle semanal dice los cambios de rango y de nivel desde el bucle anterior**, junto al acierto de cada objetivo («O2 sube a Oro», «O1 vuelve a Bronce II»). Es información sobre la tarea una vez por semana, sin bucle de recompensa. No hay aviso al terminar una sesión.
11. **Sin clasificaciones, sin comparar con otras personas y sin comunidad.** Choca con «una persona por instalación, sin cuentas ni perfiles» (`docs/plan.md:34`). La comunidad la estudia `specs-investigar-rachas-grupo`.
12. **Maqueta antes de las pantallas.** El ticket de pantallas espera a que el dueño apruebe la maqueta en su móvil, como `tare-pantallas` («## Maqueta aprobada»).
13. **Textos de BUCL-4.1 aprobados.** El dueño aprueba los textos «O1 empieza en Bronce I» y «O1 baja a Bronce II» de BUCL-4.1 (07-12-2026).

## Tickets que siguen

Los escribe este ticket, con `depende` y `toca` exactos, uno por área donde el arnés lo pide («tocar un área es tocar su carpeta», `docs/tickets/arnes-src-por-area.md`). El orden lo decidió el dueño el 06-12-2026: especificación, maqueta, pasos, código y pantallas.

- `pant-maqueta-rangos` (impl, PANT; depende de `specs-rangos`): las maquetas estáticas de Hoy con el color de cada fase, de Progreso (con objetivos en todos los rangos, cerrados y sin practicar), de la tarjeta de explicación y de la ficha del paso 1 del bucle, en claro y en oscuro, en `docs/areas/PANT/maquetas/`, siguiendo `docs/areas/PANT/DESIGN.md`. Cambia `DESIGN.md:222` para que diga que la racha y los puntos esperan a `specs-investigar-rachas-grupo`. El dueño la aprueba antes del ticket de pantallas.
- Los tickets de pasos de aceptación de los escenarios nuevos de MAST, PANT y BUCL (`<área>-pasos-rangos`).
- `mast-rangos` (impl, MAST): el cálculo del rango y del nivel de cada objetivo.
- `bucl-rangos` (impl, BUCL): los cambios de rango en el paso 1.
- `pant-rangos` (impl, PANT): Hoy, Progreso y la tarjeta, con la maqueta aprobada.
- El cierre de cada área que se reabre, si hace falta, como `tare-examen-cierre`.

Añade `pant-rangos` al `depende` de `docs/tickets/specs-investigar-rachas-grupo.md`: el dueño quiere esa investigación al final de los rangos.

## Nota

`specs-grafo-prerrequisitos` (MATE, abierto) quiere que los objetivos lleven prerrequisitos. Si se hace, el camino de Progreso tendrá que seguir el grafo; eso va en aquel ticket, no en este.

## Dudas

**¿Un tema personal cambia los colores de los rangos y de las fases?** Respuesta (dueño, 07-12-2026): no; los colores de los rangos y de las fases salen siempre del tema base, como el acierto y el fallo, y el editor no los cambia.

- **Hallazgo.** Un tema personal cambia el fondo, el acento y los bloques de color, y el acierto y el fallo salen del tema base (`features/pantallas.feature`, PANT-5.2). Hoy pinta cada dominio con el color de su fase (PANT-10): si esos colores fueran «bloques» de un tema personal, la persona podría pintar Bronce del color de Oro, y el rango dejaría de decir la verdad.
- **Propuesta (recomendada).** Los colores de rango y de fase salen siempre del tema base del que parte el tema personal, como el acierto y el fallo, y el editor no los cambia. Así PANT-13.1 se cumple sin añadir comprobaciones al editor. `pant-rangos` lo escribiría en PANT-5.2 con un ticket specs.
- **Alternativa.** Que el editor los deje cambiar y PANT-6 los compruebe con la regla de PANT-13.1: más libertad, más reglas y más avisos en el editor.

**¿La tarjeta de los rangos la ve también una instalación que ya existía?** Respuesta (dueño, 07-12-2026): no sale sola; se encuentra con el «?» de Progreso (PANT-12.6).

- **Hallazgo.** PANT-12 la saca en la primera apertura de una instalación nueva, justo después del aviso de títulos (PANT-9), que es solo de instalaciones nuevas. La instalación del dueño y cualquier otra con datos anteriores a los rangos no la verían nunca por sí solas.
- **Propuesta (recomendada).** No la ven sola: encuentran la tarjeta con el «?» de «Progreso» (PANT-12.6, también si nunca la han visto). Es lo que dice la decisión 9 («al empezar, una sola vez») sin interrumpir a quien ya usa la aplicación.
- **Alternativa.** Que la vean una vez, la primera vez que abren la aplicación tras la actualización. Hace falta un escenario más en PANT-12 y guardar si la vieron también en las instalaciones antiguas.
