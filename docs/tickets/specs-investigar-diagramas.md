---
fase: specs
area: AYUD
depende: [specs-investigar-dosis-estudio]
toca: [docs/investigacion.md, docs/cobertura-investigacion.md, docs/tickets/specs-investigar-diagramas.md]
estado: abierto
---
# El informe dice si interactuar con un diagrama ayuda a aprender y cómo debe ser un diagrama fijo

**Qué:** investigar en fuentes primarias los diagramas y añadir lo encontrado a `docs/investigacion.md`, en una sección 2.10 nueva (la 2.9 es de `specs-investigar-dosis-estudio`), con su fila en la tabla de §3, sus lagunas en §6 y sus referencias en §7. Cuatro preguntas. 1) Si recuperar con un diagrama (poner de memoria las etiquetas que faltan, señalar la parte que hace algo, completar el trozo borrado) hace recordar más a largo plazo que recuperar solo con texto, y si cuenta como práctica de recuperación o como ayuda. 2) Si dibujar o completar un diagrama a partir de un texto ayuda a aprender, y con cuánta guía (un dibujo libre frente a uno con partes dadas). 3) Si manipular un diagrama o una simulación (mover piezas, cambiar un valor y ver qué pasa) ayuda a un novato frente a la instrucción explícita, y si importa que lo maneje la persona o que avance solo (una animación frente a imágenes fijas). 4) Cómo debe ser un diagrama fijo para enseñar (integrado con su texto, con las etiquetas junto a su parte, señalando lo que importa, sin adornos) y si un diagrama junto al texto ayuda a todos o solo a quien sabe poco. Cada hallazgo lleva su tamaño del efecto y su calidad, separa lo medido días o semanas después de lo medido justo al terminar, y señala los mitos cuando los encuentre (como los estilos de aprendizaje). Termina con «## Propuestas para el dueño» en este ticket. No cambia `features/` ni `config/`: lo que se decida irá en tickets specs aparte.

**Hecho cuando:** la §2.10 responde a las cuatro preguntas con fuentes primarias citadas en §7 (metaanálisis o ensayos antes que estudios sueltos, y «según fuente secundaria» cuando lo sea); dice dónde la evidencia es débil o contradictoria; la fila de la codificación dual en la tabla de §3 dice el nivel que salga de esta revisión; la tabla de §3 y `docs/cobertura-investigacion.md` tienen sus filas; toda referencia a una línea de `docs/investigacion.md` que se haya movido apunta a la línea nueva; «## Propuestas para el dueño» dice, para cada pregunta, qué haría la aplicación y qué no (un formato de pregunta con diagrama, una guía de estilo para G3 de `config/peticion-ia.md`, nada interactivo si no rinde), con la cita, y con qué choca de lo ya decidido (AYUD-7.3, AYUD-7.4 y el diagrama como SVG sin scripts de MATE-1); y `make check-specs` da verde.

**Leer primero:** `docs/investigacion.md` por partes, nunca entero: `git grep -n "^#" -- docs/investigacion.md` para el índice; la nota metodológica; lo que ya dice de la codificación dual, del descubrimiento sin guía, del fracaso productivo y de combinar tareas generativas con recuperación (`git grep -n -i -E "dual|diagrama|Kirschner|Kapur|Obergassel|generativ" -- docs/investigacion.md`); la §2.9 que deja `specs-investigar-dosis-estudio`, como modelo y para no repetirla; `features/ayuda.feature`, la regla AYUD-7 (`git grep -n "AYUD-7" -- features/ayuda.feature`: el diagrama junto a su texto, retirado con los pasos y oculto mientras se responde); `features/material.feature`, el párrafo del diagrama de MATE-1 (`git grep -n "puede traer un diagrama" -- features/material.feature`); G3 de `config/peticion-ia.md`; y `docs/areas/AYUD.md:12` y `:32`.

## Por qué

El 12-12-2026 el dueño preguntó dos cosas: si las pantallas podían tomar como referencia los diagramas e ilustraciones de una plataforma de matemáticas y programación con muy buen diseño gráfico, y si el estudiante aprendería más si pudiera interactuar con el diagrama. El informe no da para contestar ninguna de las dos:
- los diagramas solo salen en una fila de la tabla de §3, la codificación dual, con «No verificado aquí», «Prometedor» y la técnica «Diagramas integrados con el texto (no "por estilo")»;
- no dice nada de etiquetar de memoria, de dibujar, de simulaciones, de animaciones ni de cómo debe ser un diagrama.

Mientras tanto, la IA dibuja cada diagrama sin más guía que G3 de `config/peticion-ia.md` («muestra lo mismo que el texto», «no lo pongas pensando en personas "visuales"»), y la aplicación lo enseña como una imagen fija (`docs/areas/AYUD.md:32`).

Nombres para empezar a buscar, sin verificar aquí (si no se encuentran o no dicen eso, se descartan): Alfieri et al. (2011), descubrimiento con y sin guía; Höffler y Leutner (2007), animaciones frente a imágenes fijas; Fiorella y Mayer (2016), dibujar para aprender; y los principios del aprendizaje multimedia de Mayer.

## Decisiones del dueño (12-12-2026)

1. **Investigar antes de diseñar.** Ni un diagrama interactivo ni un formato de pregunta con diagrama entran en la aplicación hasta ver la evidencia. Lo que salga se diseña con el dueño en tickets specs aparte.
2. **Las cuatro preguntas en un solo ticket.** Comparten fuentes, sobre todo la investigación del aprendizaje multimedia, y responden a las dos preguntas del dueño: la interacción y el estilo.
3. **Va detrás de `specs-investigar-dosis-estudio`.** Las dos escriben `docs/investigacion.md`: esta sección es la 2.10.
4. **Es del área AYUD.** Tres de las cuatro preguntas tratan del diagrama que acompaña a la instrucción y al ejemplo resuelto (AYUD-7). Un formato de pregunta con diagrama sería de RECU, y se decide en su ticket.
5. **Las líneas movidas se arreglan en este PR**, como en los dos tickets anteriores. Hay que buscar con `git grep -n "investigacion\.md" -- docs/ features/ config/` y añadir a `toca` lo que haga falta. `docs/plan.md` no se toca.
6. **Lo fusiona el dueño:** el informe tiene dueño en `.github/CODEOWNERS`.
