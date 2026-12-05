---
fase: impl
area: PANT
depende: [pant-servidor]
toca: [docs/areas/PANT/, docs/areas/PANT.md, src/interfaz/publico/fuentes/, tests/unidad/interfaz/, docs/tickets/pant-maquetas.md, docs/deuda-diseno.md]
estado: hecho
---
# PANT: las maquetas nuevas de las siete pantallas, su DESIGN.md y la fuente Inter

**Qué:** maquetas estáticas en HTML y CSS, sin JS de aplicación, en `docs/areas/PANT/maquetas/`, de las siete pantallas de PANT en claro y en oscuro: Hoy; Sesión de práctica con sus estados (la pregunta, la confianza antes del feedback y la banda de feedback de acierto y de fallo); Ajustes; Material; Revisión del material; Emparejar (el QR del PC), y el 403. Parten de lo implementado (`src/interfaz/`, las decisiones de `docs/areas/PANT.md`) y siguen el estilo y las reglas de «Decisiones del dueño», abajo. Al lado, `docs/areas/PANT/DESIGN.md`: el sistema de diseño que copiarán `pant-pantallas` y `pant-pantallas-material`. Cambia además la fuente: Inter sustituye a Selawik en `src/interfaz/publico/fuentes/`, con su `LICENSE.txt`, y `docs/areas/PANT.md` dice Inter donde decía Selawik y `agent-browser` donde decía Playwright. Las fotos de las maquetas van a `reports/maquetas/`, fuera de git. El PR se abre sin fusión automática: espera a que el dueño apruebe las maquetas desde el móvil.

**Hecho cuando:** las siete pantallas están en los dos temas, con los cuatro estados de Sesión de práctica; `DESIGN.md` da cada color con su papel, y cada par de texto y fondo llega a 4,5:1 con la fórmula de WCAG; las zonas táctiles miden 44 px y el CSS lleva las consultas `prefers-reduced-motion`, `prefers-reduced-transparency` y `prefers-contrast`; ningún texto rompe el §17.7, y `revisor-evidencia` los ha revisado; ninguna maqueta copia una marca; una prueba del servidor sirve Inter y su licencia; las fotos están en `reports/maquetas/`; el dueño ha aprobado las maquetas y su aprobación está en «## Aprobación», y `make check` da verde.

**Leer primero:** `docs/areas/PANT.md` entero (139 líneas); el plan §17.1, §17.3 y §17.7 (`git grep -n "^### 17" -- docs/plan.md`); las decisiones de abajo; `src/interfaz/paginas.ts` y `src/interfaz/estaticos.ts`; `tests/unidad/interfaz/servidor-http.test.ts`, la prueba «da la fuente Selawik y su licencia».

## Por qué

El dueño descartó el estilo Frutiger Aero del §17.1 y pidió uno más parecido a un juego de aprendizaje, con la base visual de jellykit.site (05-12-2026). La maqueta aprobada del §17 solo tenía tres pantallas y se queda vieja con el estilo nuevo. `pant-pantallas` y `pant-pantallas-material` necesitan una referencia aprobada antes de escribir el CSS de verdad, y `pant-cierre` compara las pantallas con ella.

## Decisiones del dueño (05-12-2026)

1. **Maquetas nuevas en HTML y CSS, dentro del repositorio.** Parten de lo implementado y de las decisiones de `docs/areas/PANT.md`. Cuando el dueño las aprueba, son la referencia de los tickets de pantallas. El dueño las ve fotografiadas en claro y en oscuro.
2. **Sin Frutiger Aero.** La base es el aire de jellykit.site: papel cálido de fondo, tinta casi negra, Inter en pesos altos, bordes finos, bloques de colores pastel, botones oscuros y una barra de pestañas abajo. Encima va un toque de juego, como en las apps de idiomas: la banda de color del feedback de acierto y de fallo. No se copia ninguna marca: ni su nombre, ni su logo, ni su mascota, ni su paleta exacta.
3. **Inter sustituye a Selawik.** Licencia SIL OFL 1.1. La sirve el propio servidor, sin CDN, desde `src/interfaz/publico/fuentes/` y con su `LICENSE.txt` al lado. Se descarga de la publicación oficial (`rsms/inter`), con la versión y el SHA-256 del fichero escritos en este ticket. Se usa `InterVariable.woff2`, que lleva todos los pesos en un fichero; la cursiva solo si una maqueta la usa. Los ficheros de Selawik y su licencia se quitan, y la prueba del servidor pasa a Inter. Mira si Inter tiene los signos −, → y ≈ que a Selawik le faltaban, y escribe el resultado.
4. **Las siete pantallas de PANT.** Hoy; Sesión de práctica (la pregunta, la confianza, la banda de acierto y la de fallo); Ajustes; Material; Revisión del material; Emparejar, y el 403.
5. **Sin rachas ni XP por ahora.** Están en investigación (`docs/investigacion.md`) y tendrán su ticket specs. Hoy deja un hueco reservado para ellas, sin números inventados. (Cambiada por la 15: sin hueco reservado.)
6. **Pestañas: Hoy · Material · Ajustes.** Sesión de práctica esconde la barra. Revisión del material se abre desde Material.
7. **El móvil del dueño es Chrome en Android.** Las fotos se hacen a 412 px de ancho. Chrome admite las View Transitions entre documentos (`@view-transition { navigation: auto; }`), así que las maquetas pueden enseñarlas al pasar de una pantalla a otra.
8. **`DESIGN.md` propio, en `docs/areas/PANT/`.** Lleva estas secciones: tema y ambiente; colores con su papel (variables CSS por tema, con el contraste de cada par); tipografía (escala y pesos); componentes (botón, bloque, barra de pestañas, banda de feedback, deslizador de confianza, hoja); maquetación (márgenes, rejilla, la columna centrada del PC); profundidad (bordes y sombras); qué sí y qué no, y cómo se comporta según el ancho. No nombra herramientas de generación.
9. **Las reglas del estilo.**
   - **Un solo sistema:** un par de botones, un estilo de bloque, una escala de radios, como mucho dos cajas una dentro de otra, una escala de títulos y el contraste de texto de §17.1.
   - **Textos:** cada botón dice un verbo y su objeto, y cada título nombra lo que hay debajo. Sin frases hechas. Cada error va debajo de su campo, y una confirmación solo sale tras un envío real.
   - **Movimiento:** cada control responde a la pulsación de forma visible (§17.3), y nada se inclina. No hay fundidos al desplazar, parallax, desplazamiento secuestrado ni parpadeos. Con «reducir movimiento», todo queda quieto y nada se queda escondido. Lo que se mueva más de 5 s tiene pausa.
   - **Tamaños:** zonas táctiles de 44 px con 8 px de separación. A 320 px nada se sale de la pantalla, y nada queda debajo de una barra fija.
   - **Color:** nada de violeta ni lavanda.
   - **Marcas y datos:** ningún dibujo que imite un logo real, y ninguna cifra inventada.
   - **Referencias:** de un sitio de referencia no se copian su código, sus textos, sus imágenes ni su efecto más característico.
   - **Accesibilidad:** los controles tienen nombre, las etiquetas se ven, los títulos van en orden y el foco se ve.
10. **Las fotos y la aprobación.**
    - **Navegador:** `agent-browser`, si está instalado (`agent-browser set viewport 412 915`, `--color-scheme dark` y `light`, `screenshot`). Si no lo está, Chromium sin ventana.
    - **Dónde van:** a `reports/maquetas/<pantalla>-<tema>.png`, fuera de git.
    - **El PR:** se abre sin fusión automática y con la lista de fotos. El dueño las ve publicadas y aprueba desde el móvil.
    - **Al aprobar:** este carril escribe la aprobación, con la fecha, en «## Aprobación», hace push, y se activa la fusión automática, porque todo el PR está en la lista blanca.
    - **Si pide cambios:** se rehacen las maquetas y las fotos, y se vuelve a pedir.
11. **El §17.1, el §17.2 y la tabla de decisiones del plan siguen diciendo Frutiger Aero y Selawik.** Este ticket no los toca, porque solo un carril `ARNES` escribe el plan: los actualiza `arnes-diseno`. Mientras tanto, mandan estas decisiones.
12. **CSS modular.** Un solo `estilo.css` de 991 líneas no vale. Se parte en módulos: `tokens.css` (colores con `light-dark()`, escala tipográfica, espacios, radios), `base.css` (la `@font-face`, el reinicio, la tipografía, el foco y las preferencias del sistema), `maquetacion.css` y un fichero por componente en `componentes/` (bloque, botón, opciones, deslizador, banda de feedback, pestañas, formularios, listas, hoja, QR…), de 150 líneas como mucho cada uno. El orden lo fijan capas `@layer` (tokens, base, maquetación, componentes), y la anidación nativa se usa donde acorte. En las maquetas, `estilo.css` queda como punto de entrada que solo declara las capas y los `@import`. En la app, cómo se unen los módulos lo decide `pant-pantallas`: mientras `docs/plan.md:97` siga vigente, sin compilar (el servidor los une en ese orden); compilar o no se decide con el prototipo A/B del informe de framework. Porque un fichero de casi mil líneas no se puede leer ni revisar por partes, y las capas hacen que el orden no dependa de dónde caiga cada regla. Fuente: el dueño, al revisar el PR #138.
13. **Responsive en todos los móviles, sin escritorio.** De 320 px a los móviles grandes y en horizontal, con tamaños fluidos (`clamp()`) y consultas de contenedor donde un componente cambie de forma. Sin desbordamiento horizontal a ningún ancho y con zonas táctiles de 44 px como mínimo. En el PC sigue la columna centrada: el §17.1 del plan (`docs/plan.md:1070`, «Solo móvil») no se reabre. Porque las maquetas solo se habían mirado a 412 px, y la app se usará en cualquier móvil, también girado. Fuente: el dueño, al revisar el PR #138.
14. **El botón que cierra la hoja de la fuente dice «Cerrar».** Es el texto del §17.3 del plan (`docs/plan.md:1098`), y la hoja ya enseña la fuente. Fuente: el dueño, al revisar el PR #138 (05-12-2026).
15. **Hoy no reserva hueco para la racha y los puntos.** La caja vacía de rayas parecía un error en el móvil. Hoy empieza por los dominios, y la racha y los puntos añadirán su bloque cuando llegue su ticket specs. Cambia la decisión 5. Fuente: el dueño, al revisar el PR #138 (05-12-2026).
16. **La barra de confianza con valor la decide `pant-pantallas`.** Las maquetas solo dibujan la barra vacía del §17.7. Cómo queda después de tocarla (el pulgar, la parte rellena de la pista, el valor y «Comprobar la respuesta» activado) no se dibuja aquí: lo decide `pant-pantallas`, con el mismo sistema de `DESIGN.md`. Porque la barra con valor es estado de la pantalla, no maqueta. Fuente: el dueño, al revisar el PR #138 (05-12-2026).
17. **Los colores se revisan después de los prototipos de interfaz.** Al dueño le gustan las maquetas, pero les falta color: en claro hay mucho blanco y en oscuro mucho negro. Lo decidirá al probar en el móvil los prototipos de la Sesión de práctica (el informe de framework). Los colores están todos en `tokens.css`, así que el cambio irá en un ticket propio o en `pant-pantallas`, y no bloquea esta aprobación. Porque juzgar el color en una maqueta estática vale menos que probarlo en una pantalla que se usa. Fuente: el dueño, al revisar el PR #138 (05-12-2026).

## La fuente Inter (decisión 3)

- **Versión:** Inter 4.1, de la publicación oficial de `rsms/inter` (publicada el 16-11-2024), fichero `Inter-4.1.zip`. Se usa `web/InterVariable.woff2` (352 240 bytes) con su `LICENSE.txt` (SIL OFL 1.1). Sin cursiva: ninguna maqueta la usa.
- **SHA-256:**
  - `Inter-4.1.zip`: `9883fdd4a49d4fb66bd8177ba6625ef9a64aa45899767dde3d36aa425756b11e`.
  - `InterVariable.woff2`: `693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3`.
  - `LICENSE.txt`: `262481e844521b326f5ecd053e59b98c8b2da78c8ee1bdbb6e8174305e54935a`.
- **Los signos:** Inter tiene −, → y ≈, los tres que le faltaban a Selawik (y también ✓, «», ¿, ¡ y las tildes). Comprobado en la tabla `cmap` de `InterVariable.ttf`, del mismo zip.

## Aprobación

Aprobado por el dueño el 05-12-2026, desde el móvil: las once pantallas de `docs/areas/PANT/maquetas/` en los dos temas, con el CSS modular y adaptable de 320 px a 915 px en horizontal, tras los cambios del PR #138 (decisiones 12 a 15). Los colores se revisan después (decisión 17).
