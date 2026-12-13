---
fase: impl
area: MOVI
depende: [movil-base]
toca: [movil/, docs/areas/MOVI/maquetas/, docs/deuda-diseno.md, docs/tickets/movil-maquetas.md]
estado: hecho
---
# MOVI: las maquetas de la versión 1 en Expo, con datos de prueba, para que el dueño las apruebe

**Qué:** las pantallas de la versión 1 en `movil/`, con datos de prueba y sin lógica real: Hoy, la sesión de práctica (cada modalidad que pinta hoy la web), el bucle semanal, Ajustes, el estado sin conexión, sincronizar (cuándo fue la última vez y qué pasó, también «sin conexión: la copia se subirá al volver»), entrar con la cuenta del dueño, una pregunta abierta cuya corrección espera al PC y la que llega más tarde, pedir el borrador de un PDF del móvil (elegir el PDF, el dominio y las páginas), el borrador que espera al PC y el que vuelve (MOVI-9), la revisión de lo que vuelve (MOVI-10: las piezas por objetivo con sus marcas, «Ver fuente», aprobar, corregir y descartar, «Deshacer», la decisión que espera al PC con «Se aplicará cuando el PC esté encendido.» y la pieza que ya se revisó en el PC), y el permiso de los avisos. El diseño es nativo (barra de pestañas, hojas que suben, gestos), con la identidad de la web. Se entra a ellas por una ruta de maquetas que la app real no enseña. `docs/areas/MOVI/maquetas/` guarda un índice con cada pantalla y estado, sus capturas y los supuestos para el dueño.

**Hecho cuando:** cada pantalla y estado de la lista se ve en Expo web con `agent-browser` a 412 px, en claro y en oscuro, con las capturas en `docs/areas/MOVI/maquetas/capturas/` y en el PR. La exportación web (`npx expo export --platform web`) queda lista para que el orquestador la enseñe al dueño en un artefacto. `make check` y `npm run tickets` dan verde, y el PR no lleva la fusión automática: se fusiona cuando el dueño apruebe la maqueta.

**Leer primero:** `docs/tickets/arnes-movil.md`; `docs/areas/PANT/maquetas/index.html`, la lista de pantallas de la web; `docs/areas/PANT/DESIGN.md`; `docs/tickets/tare-maqueta-practica.md`, el modelo de un ticket de maqueta con sus supuestos; y `features/movil.feature`.

## Por qué

Ninguna pantalla se hace sin una maqueta aprobada (plan §17), y el dueño quiere maquetas nuevas, pensadas para el móvil (decisión 6 de `docs/tickets/arnes-movil.md`).

## Decisiones del dueño (08-12-2026)

1. **Maquetas nuevas para el móvil**, no las de la web: se rediseña cada pantalla pensando en nativo.
2. **Directamente en Expo**, no en HTML, y el dueño las aprueba en la exportación web y en su móvil.
3. **La misma identidad**: los colores, la fuente y los cuatro temas de la web.

## Decisiones del dueño (11-12-2026)

Las de `docs/tickets/specs-movil.md`: ya no hay emparejamiento con el QR del PC, sino entrar en Firebase con la cuenta de Google del dueño; las correcciones de las preguntas abiertas pueden esperar al PC (MOVI-2 y MOVI-3); y se redacta desde el móvil (MOVI-9) y se revisa allí lo que vuelve (MOVI-10).
