---
fase: impl
area: PANT
depende: [specs-rangos]
toca: [docs/areas/PANT/maquetas/, src/interfaz/publico/estilo/, docs/areas/PANT/DESIGN.md, tests/unidad/interfaz/maquetas-rangos.test.ts, docs/tickets/pant-maqueta-rangos.md, docs/tickets/pant-rangos.md]
estado: abierto
---
# PANT: la maqueta de los rangos, para que el dueño la apruebe antes de las pantallas

**Qué:** las maquetas estáticas, en `docs/areas/PANT/maquetas/`, de lo que piden PANT-10 a PANT-13 y BUCL-4: Hoy con cada dominio del color de su fase (Novato, Intermedio, Avanzado y Experto, más el gris de un dominio en el diagnóstico); la pantalla «Progreso» con un dominio de objetivos en todos los estados (sin practicar, cerrado con candado, Bronce I, II y III con su barra y su porcentaje, Plata y Oro con la fecha de la próxima prueba, Diamante), con el camino arriba y la lista debajo y con el «?» que abre la tarjeta; la tarjeta que explica los rangos, con el texto exacto de PANT-12.5; y la ficha del paso 1 del bucle con los cambios de rango («O2 sube a Oro», «O1 vuelve a Bronce II»), junto al acierto de cada objetivo. Todas en claro y en oscuro, y en los cuatro temas base si los colores cambian de uno a otro. Elige los colores de los cuatro rangos, del gris de «sin rango» y de las cuatro fases, y comprueba que cumplen PANT-13.1 con `src/dominio/pant/comprobacion-de-tema.ts`. Cambia `docs/areas/PANT/DESIGN.md:222` para que diga que la racha y los puntos esperan a `specs-investigar-rachas-grupo`, y decide ahí dónde queda «Progreso» respecto a la barra de pestañas. Ningún texto nombra una aplicación, una marca ni un producto. Al terminar, deja en «## Maqueta aprobada» de `docs/tickets/pant-rangos.md` el enlace y lo que decida el dueño; la aprobación es suya.

**Hecho cuando:** las maquetas están en `docs/areas/PANT/maquetas/` y se ven a 412 px, en claro y en oscuro, con `agent-browser`; los colores de rango y de fase cumplen PANT-13.1 en los ocho temas y modos (hay una prueba o un guion que lo comprueba y se enlaza en el PR); `DESIGN.md:222` está cambiado; el dueño las ha aprobado en su móvil y `docs/tickets/pant-rangos.md` lo recoge en «## Maqueta aprobada»; y `make check` da verde.

**Leer primero:** `features/pantallas.feature:522-746` (PANT-10 a PANT-13) y `features/bucle.feature:139-210` (BUCL-4); `docs/areas/PANT/DESIGN.md` (colores, barra de pestañas y la línea 222); `docs/areas/PANT/maquetas/hoy.html` y `tokens.css`; `docs/tickets/pant-maquetas.md:49` (decisión 15, que hoy no reserva hueco para racha y puntos); `docs/tickets/bucl-pantallas.md` («## Maqueta aprobada», el modelo de una maqueta aprobada antes de las pantallas); `src/dominio/pant/comprobacion-de-tema.ts`.

## Por qué

El dueño decidió el 06-12-2026 (decisión 12 de `docs/tickets/specs-rangos.md`) ver la maqueta de los rangos en su móvil antes de construir las pantallas, como con `tare-pantallas` y `bucl-pantallas`. Los rangos se calculan con datos que ya existen, así que lo que queda por decidir es cómo se ven: el gris de «sin rango» y el color de Plata pueden confundirse, y PANT-13.1 exige que no.

## Decisiones del dueño (07-12-2026)

- **Dónde queda «Progreso» respecto a la barra de pestañas:** «Solo tocando el dominio (recomendado)». La barra se queda con Hoy · Material · Ajustes. A «Progreso» se llega tocando un dominio en Hoy, y la pantalla tiene su flecha para volver. Las maquetas la dibujan con la barra y «Hoy» activa, y el botón «Volver a Hoy»; está escrita en `docs/areas/PANT/DESIGN.md`, junto a la barra de pestañas.

## Lo hecho

- Maquetas en `docs/areas/PANT/maquetas/`: `hoy-fases.html`, `hoy-primera-vez.html`, `progreso.html`, `tarjeta-rangos.html` y `bucle-paso-1.html`, enlazadas desde `index.html`. CSS en `componentes/rangos.css` y `componentes/camino.css`.
- La hoja servida de `src/interfaz/publico/estilo/` lleva copia de `rangos.css` y `camino.css` (y su `@import`), porque `tests/unidad/interfaz/estilo.test.ts` exige que sea idéntica a la de las maquetas; ningún otro carril abierto toca esa carpeta.
- PANT-13.1: `tests/unidad/interfaz/maquetas-rangos.test.ts` mide los colores de `rangos.css` (los cuatro rangos, el gris y las cuatro fases, con Experto `#e8767c` / `#e0707a`) en los ocho temas y modos. `comprobarTema` aún no tiene pares de rango ni de fase: los añade `pant-rangos`.
- `DESIGN.md:222` dice ahora que la racha y los puntos esperan a `specs-investigar-rachas-grupo`.
