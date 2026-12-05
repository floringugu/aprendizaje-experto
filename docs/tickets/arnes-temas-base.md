---
fase: impl
area: ARNES
depende: [arnes-interfaz]
toca: [docs/plan.md, docs/areas/PANT/DESIGN.md, docs/areas/PANT/maquetas/, tests/unidad/interfaz/maquetas.test.ts, docs/tickets/arnes-temas-base.md]
estado: hecho
---
# ARNES: los cuatro temas base (Base, Mar, Arcilla y Prado) en las maquetas, en DESIGN.md y en el plan

**Qué:** las maquetas pasan de un juego de colores a cuatro temas base, cada uno en claro y en oscuro: Base (la paleta de hoy, el tema por defecto), Mar, Arcilla y Prado. `docs/areas/PANT/maquetas/tokens.css` lleva los cuatro con `light-dark()`, elegidos con un atributo en `<html>` (por ejemplo `data-paleta="mar"`); sin el atributo sale Base. Los colores salen de las paletas que el dueño aprobó en su móvil, en `/home/florin/paletas-pant/`, fuera del repositorio. Entran también sus tokens nuevos (el botón pulsado, la pestaña activa y su texto, la pista del deslizador y su borde, la opción elegida y su texto), y los componentes que los usan dejan de usar los de antes. `maquetas.test.ts` comprueba el contraste y el daltonismo en los cuatro temas; `DESIGN.md` y el §17.1 del plan dicen los cuatro temas y lo que cambia en cada uno. El PR toca `docs/plan.md`, así que se abre sin fusión automática y lo fusiona el dueño.

**Hecho cuando:** `tokens.css` tiene los cuatro temas en claro y en oscuro, y Base sale sin atributo; `maquetas.test.ts` comprueba en los cuatro temas y en los dos modos todo lo que hoy comprueba en uno (cada color de los pares declarado, el texto a 4,5:1 sobre sus fondos, el foco y los bordes de control a 3:1) y además que el acierto, el fallo y la opción elegida se distinguen entre sí con deuteranopia y protanopia; `DESIGN.md` da cada color de cada tema con sus dos valores; el §17.1 dice los cuatro temas; hay fotos de Hoy, Sesión de práctica (pregunta, acierto y fallo) y Ajustes de los cuatro temas en claro y en oscuro en `reports/maquetas/temas/`, y `make check` da verde.

**Leer primero:** `docs/areas/PANT/DESIGN.md:5-42` («Tema y ambiente» y «Colores») y `:117` («Los ficheros del CSS»); `docs/areas/PANT/maquetas/tokens.css` y, en `componentes/`, `boton.css`, `pestanas.css`, `deslizador.css` y el de las opciones; `tests/unidad/interfaz/maquetas.test.ts`; el plan §17.1 (`docs/plan.md:1068-1077`, «Estilo» y «Tema»); las paletas aprobadas, fuera del repositorio: `/home/florin/paletas-pant/paletas.md` (las tablas, «Daltonismo», «Cambios del 05-12-2026 (tarde)» y «Dudas»), `tokens-actual.css` (Base), `tokens-1.css` (Mar), `tokens-2.css` (Arcilla), `tokens-3.css` (Prado), `componentes/` y `contraste.ts`.

## Por qué

El dueño vio las maquetas en su móvil el 05-12-2026 y dijo: «le faltan colores, en claro hay mucho blanco y viceversa». Se hicieron tres paletas con más color, con el contraste comprobado: el texto más bajo da 5,12:1 en Mar, 4,87:1 en Arcilla y 5,01:1 en Prado (`/home/florin/paletas-pant/paletas.md`). El dueño se quedó con las tres y con la de hoy como temas base, y pidió que cada persona pueda hacerse los suyos. Dos datos más del mismo día:

- **Daltonismo.** En la paleta de hoy, el acierto verde y el fallo coral del tema claro casi se confunden con deuteranopia: ΔE OKLab de 2,07, cuando por debajo de 3 casi no se distinguen. Con el acierto verde y el fallo separados por luz, los cuatro temas dan ΔE ≥ 9,80 con deuteranopia y con protanopia.
- **La opción elegida.** La foto del dueño con Arcilla: «Se pinta de azul cuando eliges rompiendo la paleta de colores». Hoy la opción elegida usa `--bloque-cielo` en todos los temas.

`pant-pantallas` copia los colores de las maquetas (su decisión 1), así que los temas tienen que estar en ellas antes de que empiece.

## Decisiones del dueño (05-12-2026)

1. **Cuatro temas base: Base, Mar, Arcilla y Prado, cada uno en claro y en oscuro.** Base es la paleta de hoy y el tema de una instalación nueva. El claro y el oscuro siguen como dice el §17.1 («Tema»: automático por defecto).
2. **Un tema solo cambia los colores.** La fuente, los tamaños, las formas, los bordes y las sombras siguen siendo los de `DESIGN.md`.
3. **En Base, el verde y el coral se separan para el daltonismo.** Siguen siendo verde y coral, pero con distinta luz, y pasan la misma comprobación que los otros tres.
4. **El acierto es verde en los cuatro temas,** como espera cualquiera, y se separa del fallo (coral, melocotón o ámbar) por luz, con la comprobación de daltonismo de la decisión 8. Al ver las paletas en su móvil, el dueño preguntó «¿Por qué la respuesta correcta es azul?» y descartó el acierto turquesa que se había propuesto para Mar, Arcilla y Prado. En esos tres, el botón principal toma el acento del tema. En Base, el botón sigue oscuro en claro y claro en oscuro. El §17.1 deja de decir «botones oscuros» para todos.
5. **Prado en oscuro: el botón pasa del amarillo limón a un verde lima claro.**
6. **La opción elegida lleva el color de su tema** y no se confunde con el acierto ni con el fallo, tampoco con daltonismo.
7. **Sin selector todavía.** `pant-pantallas` lleva los cuatro temas en el CSS y empieza en Base. El selector de tema base va en Ajustes con los temas personales, en `specs-temas` y su ticket impl, después de `pant-pantallas`.
8. **Las reglas de contraste no cambian y valen para los cuatro temas:** el texto a 4,5:1, el foco y los bordes de control a 3:1 (§17.1, «Accesibilidad»). El daltonismo se comprueba como en `/home/florin/paletas-pant/contraste.ts`: matrices de Machado, Oliveira y Fernandes (2009) y distancia en OKLab, con su umbral.

## Cómo quedó (05-12-2026)

- Los cuatro temas caben en `tokens.css` (141 líneas) porque la escala, las medidas, el movimiento, el modo fijado y «más contraste» pasaron a `medidas.css`, en la misma capa `tokens`: el tope de 150 líneas por módulo no deja los cuatro temas y todo lo demás en uno solo. Un tema solo cambia los colores, y la prueba lo comprueba.
- Base es `:root`; Mar, Arcilla y Prado, `:root[data-paleta='mar'|'arcilla'|'prado']`. El velo opaco de «reducir transparencia» va dentro de cada tema.
- Los colores son los de `tokens-actual.css`, `tokens-1.css`, `tokens-2.css` y `tokens-3.css`, tal cual (Prado con la elegida en amarillo limón, `#f2dc4e` · `#cdbd3a`); los cuatro componentes son los de `componentes/`.
- Las fotos (40, a 412 px) están en `reports/maquetas/temas/` (`<tema>-<modo>-<pantalla>.png`), fuera de git, y ninguna de las 15 maquetas desborda a 320 px ni a 412 px en los ocho casos.
