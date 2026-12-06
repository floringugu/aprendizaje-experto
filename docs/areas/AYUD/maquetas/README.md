# Maqueta de las fichas de estudio

Maqueta de cómo se estudia el material en la Sesión de práctica: la instrucción de la mitocondria en una ficha por frase, con el diagrama al lado y el desplegable «Ver en tu documento» con la cita y su documento y lugar, y después una pregunta con su feedback. Se avanza con los botones o deslizando.

- **Aprobada por el dueño el 06-12-2026** («Guay se ve bien»).
- `Main.dc.html` es la maqueta (con `canvas.json`) y `mitocondria.svg`, el diagrama que usa. Se abre con la herramienta de maquetas de Claude; no la carga la aplicación.
- **Sin el aro.** La maqueta aprobada marcaba en el diagrama la parte de cada frase con un aro animado, y tenía un interruptor para quitar las animaciones. Aquí se han quitado los elementos `.aro` y `.aro2`, sus animaciones y el interruptor: el aro va en un ticket aparte (decisión 3 de `docs/tickets/ayud-pantallas.md`). Las demás animaciones (`entra`, `sube`) siguen y se desactivan con `prefers-reduced-motion`.
- Las pantallas siguen esta maqueta y `docs/areas/PANT/DESIGN.md`; si chocan, manda el §17 del plan.
