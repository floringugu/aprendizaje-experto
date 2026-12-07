---
fase: impl
area: PANT
depende: [specs-rangos]
toca: [docs/areas/PANT/maquetas/, src/interfaz/publico/estilo/, docs/areas/PANT/DESIGN.md, tests/unidad/interfaz/maquetas-rangos.test.ts, docs/tickets/pant-maqueta-rangos.md, docs/tickets/pant-rangos.md]
estado: hecho
---
# PANT: la maqueta de los rangos, para que el dueño la apruebe antes de las pantallas

**Qué:** las maquetas estáticas, en `docs/areas/PANT/maquetas/`, de lo que piden PANT-10 a PANT-13 y BUCL-4: Hoy con cada dominio del color de su fase (Novato, Intermedio, Avanzado y Experto, más el gris de un dominio en el diagnóstico); la pantalla «Progreso» con un dominio de objetivos en todos los estados (sin practicar, cerrado con candado, Bronce I, II y III con su barra y su porcentaje, Plata y Oro con la fecha de la próxima prueba, Diamante), con el camino arriba y la lista debajo y con el «?» que abre la tarjeta; la tarjeta que explica los rangos, con el texto exacto de PANT-12.5; y la ficha del paso 1 del bucle con los cambios de rango («O2 sube a Oro», «O1 vuelve a Bronce II»), junto al acierto de cada objetivo. Todas en claro y en oscuro, y en los cuatro temas base si los colores cambian de uno a otro. Elige los colores de los cuatro rangos, del gris de «sin rango» y de las cuatro fases, y comprueba que cumplen PANT-13.1 con `src/dominio/pant/comprobacion-de-tema.ts`. Cambia `docs/areas/PANT/DESIGN.md:222` para que diga que la racha y los puntos esperan a `specs-investigar-rachas-grupo`, y decide ahí dónde queda «Progreso» respecto a la barra de pestañas. Ningún texto nombra una aplicación, una marca ni un producto. Al terminar, deja en «## Maqueta aprobada» de `docs/tickets/pant-rangos.md` el enlace y lo que decida el dueño; la aprobación es suya.

**Hecho cuando:** las maquetas están en `docs/areas/PANT/maquetas/` y se ven a 412 px, en claro y en oscuro, con `agent-browser`; los colores de rango y de fase cumplen PANT-13.1 en los ocho temas y modos (hay una prueba o un guion que lo comprueba y se enlaza en el PR); `DESIGN.md:222` está cambiado; el dueño las ha aprobado en su móvil y `docs/tickets/pant-rangos.md` lo recoge en «## Maqueta aprobada»; y `make check` da verde.

**Leer primero:** `features/pantallas.feature:522-746` (PANT-10 a PANT-13) y `features/bucle.feature:139-210` (BUCL-4); `docs/areas/PANT/DESIGN.md` (colores, barra de pestañas y la línea 222); `docs/areas/PANT/maquetas/hoy.html` y `tokens.css`; `docs/tickets/pant-maquetas.md:49` (decisión 15, que hoy no reserva hueco para racha y puntos); `docs/tickets/bucl-pantallas.md` («## Maqueta aprobada», el modelo de una maqueta aprobada antes de las pantallas); `src/dominio/pant/comprobacion-de-tema.ts`.

## Por qué

El dueño decidió el 06-12-2026 (decisión 12 de `docs/tickets/specs-rangos.md`) ver la maqueta de los rangos en su móvil antes de construir las pantallas, como con `tare-pantallas` y `bucl-pantallas`. Los rangos se calculan con datos que ya existen, así que lo que queda por decidir es cómo se ven: el gris de «sin rango» y el color de Plata pueden confundirse, y PANT-13.1 exige que no.

## Decisiones del dueño (07-12-2026)

- **Dónde queda «Progreso» respecto a la barra de pestañas:** «Solo tocando el dominio (recomendado)». La barra se queda con Hoy · Material · Ajustes. A «Progreso» se llega tocando un dominio en Hoy, y la pantalla tiene su flecha para volver. Las maquetas la dibujan con la barra y «Hoy» activa, y el botón «Volver a Hoy»; está escrita en `docs/areas/PANT/DESIGN.md`, junto a la barra de pestañas.

- **Cambio a la maqueta («Usaría logos, no O1 literal»):** aprobó con un cambio, y eligió estas cinco cosas.
  - **Icono y rango:** «Las dos cosas». El círculo del objetivo lleva el icono de su tema y la insignia de su rango va en una esquina.
  - **Nombre:** «Sí, nombre corto». Cada objetivo tiene un nombre de 30 caracteres como mucho en lugar de «O1».
  - **Iconos:** «Catálogo fijo». La IA elige de una lista (los ámbitos y los temas están en `docs/areas/PANT/DESIGN.md`, «Iconos de los objetivos»). Es la primera decisión; la segunda ampliación de abajo la lleva a unos 150.
  - **Material ya aprobado:** «Completarlos solos». Pide solo el nombre y el icono a la IA.
  - **Mientras no se aprueban:** «La propuesta de la IA». Progreso enseña los nombres y los iconos propuestos hasta que la revisión los aprueba.

- **Segunda ampliación del catálogo** («Está muy guay. Necesitamos de todos los ámbitos: biología, química, economía, filosofía, filología inglesa, ingenierías, informática, etc., porque el usuario va a poder usar cualquier PDF. El estilo así minimalista me gusta mucho, si lo puedes abstraer a más ámbitos»), después de ver la segunda versión:
  - **Unos 150 iconos, por ámbitos:** unos 10 por ámbito en unos 15 ámbitos (matemáticas, física, química, biología, medicina, ingeniería, informática, economía y empresa, derecho, filosofía, historia y geografía, lenguas y literatura con filología inglesa, arte y música, psicología y educación, y uno de respaldo, «tema general»), todos con el mismo estilo de línea minimalista. Sustituye al catálogo de unos 40 temas.
  - **12 sugeridos y «Ver todos»:** en la revisión «Nombres e iconos», la rejilla enseña 12 iconos que la IA sugiere para ese objetivo, casi siempre de su ámbito. Un botón «Ver todos» abre el catálogo entero, ordenado por ámbitos.
  - **Muestra en la maqueta:** una página con unos 4 iconos dibujados de cada ámbito, y Progreso con un segundo dominio ficticio de otro ámbito (biología celular), en claro y en oscuro.

## Maqueta aprobada

Aprobada por el dueño el 07-12-2026 («Aprobada»), después de ver las capturas de la tercera parte. Las maquetas están en `docs/areas/PANT/maquetas/` y la entrada es `index.html`. Las páginas nuevas de los cambios del 07-12:

- `revision-icono.html`: la revisión de «Nombres e iconos», con el campo del nombre (30 caracteres como mucho) y 12 iconos sugeridos por la IA, y el botón «Ver todos».
- `revision-icono-todos.html`: el catálogo entero, por ámbitos, con el ámbito del dominio primero; es lo que abre «Ver todos».
- `material-aviso-iconos.html`: Material con la fila «Nombres e iconos de los objetivos» y la marca «Por revisar».
- `catalogo-iconos.html`: la muestra de los 68 iconos dibujados, de 15 ámbitos.
- `progreso-biologia.html`: «Progreso» con un segundo dominio ficticio, de biología celular, con 8 objetivos y todos los rangos.

`progreso.html`, `tarjeta-rangos.html` y `bucle-paso-1.html` cambiaron: el icono del tema en el círculo, la insignia del rango y el nombre corto en lugar de «O1».

## Lo hecho

- Maquetas en `docs/areas/PANT/maquetas/`: `hoy-fases.html`, `hoy-primera-vez.html`, `progreso.html`, `tarjeta-rangos.html` y `bucle-paso-1.html`, enlazadas desde `index.html`. CSS en `componentes/rangos.css` y `componentes/camino.css`.
- Segunda parte (07-12-2026): `progreso.html`, `tarjeta-rangos.html` y `bucle-paso-1.html` ya no usan «O1»: llevan el icono del tema en el círculo, la insignia del rango y un nombre corto (el más largo mide 30 caracteres). Páginas nuevas: `revision-icono.html` (revisar el nombre y el icono de cada objetivo, con la rejilla del catálogo) y `material-aviso-iconos.html` (la fila y la marca «Por revisar» en Material). CSS nuevo en `componentes/iconos.css` y `componentes/revision-iconos.css`; `camino.css` pierde las paradas. `DESIGN.md` tiene la sección «Iconos de los objetivos».
- La hoja servida de `src/interfaz/publico/estilo/` lleva copia de `rangos.css`, `camino.css`, `iconos.css`, `revision-iconos.css` y `catalogo.css` (y sus `@import`), porque `tests/unidad/interfaz/estilo.test.ts` exige que sea idéntica a la de las maquetas; ningún otro carril abierto toca esa carpeta.
- Tercera parte (07-12-2026): `catalogo-iconos.html` (la muestra de 68 iconos dibujados, por 15 ámbitos), `revision-icono.html` con 12 sugeridos y «Ver todos», `revision-icono-todos.html` (el catálogo para elegir, por ámbitos, con el de matemáticas primero) y `progreso-biologia.html` (un dominio ficticio de biología celular con 8 objetivos de todos los rangos). CSS nuevo en `componentes/catalogo.css`. `DESIGN.md` lleva la lista de los 15 ámbitos con sus temas y la regla de los 12 sugeridos. La prueba cubre las páginas nuevas.
- PANT-13.1: `tests/unidad/interfaz/maquetas-rangos.test.ts` mide los colores de `rangos.css` (los cuatro rangos, el gris y las cuatro fases, con Experto `#e8767c` / `#e0707a`) en los ocho temas y modos; la segunda parte añade el contraste del icono y de la insignia, que los nombres midan 30 caracteres como mucho, que ninguna página diga «O1» y que todo dibujo lleve `aria-hidden`; la tercera parte añade que la muestra y «Ver todos» tengan 15 ámbitos con 4 iconos como mínimo y que la revisión sugiera 12 con «Ver todos» debajo. `comprobarTema` aún no tiene pares de rango ni de fase: los añade `pant-rangos`.
- `DESIGN.md:222` dice ahora que la racha y los puntos esperan a `specs-investigar-rachas-grupo`.

## Notas

- BUCL-4.1 y PANT-11 escriben «O2 sube a Oro» con el id del objetivo, y las maquetas usan el nombre («Derivadas sube a Oro»). Esas frases las cambiará `specs-icono-objetivo` a «<nombre> …»; aquí no se toca `features/`.
