---
fase: specs
area: PANT
depende: [specs-rangos, pant-rangos]
toca: [docs/investigacion.md, docs/tickets/specs-investigar-rachas-grupo.md]
estado: abierto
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
