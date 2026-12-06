---
fase: impl
area: BUCL
depende: [bucl, ayud-pantallas]
toca: [src/interfaz/pantallas/bucl-*.ts, src/interfaz/pantallas/bucl/, src/aplicacion/pant/pantalla-bucle.ts, src/interfaz/cliente/principal.ts, src/interfaz/publico/estilo/componentes/bucle.css, tests/unidad/interfaz/pantallas/bucl-*.test.ts, tests/unidad/interfaz/pantallas/bucl/, tests/unidad/aplicacion/pant/pantalla-bucle*.test.ts, docs/tickets/bucl-pantallas.md, docs/deuda-diseno.md]
estado: abierto
---
# BUCL: las pantallas del bucle semanal, un paso por ficha

**Qué:** las pantallas del bucle semanal sobre las de PANT, con las fichas que deja `ayud-pantallas` (`src/interfaz/render/fichas.ts` y `src/interfaz/cliente/fichas.ts`), sin cambiarlas. Cada uno de los cinco pasos es una ficha, en el orden de `ResultadoBucle.pasos`: resultados, calibración, ajuste de la ayuda, repasos y revisión del plan. La última ficha no deja terminar el bucle sin la intención (BUCL-3.1), y deja confirmar la anterior (BUCL-3.2). El bucle sale antes de la práctica, y si la persona lo deja a medias, vuelve a la ficha en que iba. La forma de cada ficha sale de la maqueta del bucle que aprobó el dueño. El orquestador la pasa en la petición del carril, y queda enlazada en «## Maqueta aprobada» de este ticket. La ficha de la calibración enseña lo que dé el paso 2. Hasta `bucl-cierre` solo tiene `hayRespuestas`, así que la ficha tiene que funcionar con y sin siluetas o tarjetas. Cada pantalla va en su fichero (`docs/areas/PANT.md`, «Una pantalla por fichero»).

**Hecho cuando:** los cinco pasos se ven como fichas en la aplicación, con un test unitario por pantalla; las capturas de cada ficha, en móvil y en escritorio, están enlazadas en el PR; los 14 escenarios de `bucl` siguen pasando; y `make check` da verde.

**Leer primero:** la maqueta aprobada («## Maqueta aprobada», abajo); `docs/areas/PANT.md` (pantallas, render y cliente); las pantallas de AYUD de `ayud-pantallas` (`src/interfaz/pantallas/practica/instruccion.ts` y `ejemplo.ts`); `src/aplicacion/bucl/bucle.ts`; la sección «## Diseño» de `docs/tickets/bucl.md`.

## Por qué

`bucl` deja la lógica del bucle sin pantallas (tabla «Cómo se dividió (06-12-2026)» de `docs/tickets/bucl.md`). El dueño juzga la aplicación por cómo se ve (fichas, desplegables y diagramas) y pidió ver la maqueta antes de construir las pantallas.

## Decisiones del dueño (06-12-2026)

1. **Maqueta antes.** Este ticket no se lanza hasta que el dueño aprueba la maqueta del bucle que hace el orquestador.
2. **Un paso por ficha**, con las mismas fichas que AYUD, para que la aplicación se vea igual en todas partes.

## Maqueta aprobada

Aprobada por el dueño el 06-12-2026 («Aprobada»). Está en `docs/areas/BUCL/maquetas/` (léela en `Main.dc.html`; el `README.md` dice qué es cada cosa). Copia en Claude: https://claude.ai/artifact/Gc2WbMZYeRuEqbGLqMotQQ (versión 1796560188-708b), privada del dueño.

Lo que decidió el dueño sobre el paso 3, «Ajuste de la ayuda»:

1. **Una frase llana por objetivo**, sin enseñar el ejemplo.
2. **La explicación sale solo en el primer bucle.** Después queda plegada en «Cómo se decide».
3. **Solo lo que cambia.** Cada semana nombra solo los objetivos cuya ayuda cambió («Menos ayuda» o «Más ayuda»), más una línea con los que siguen igual.
4. **Si no cambia nada**, dice: «Esta semana tu ayuda no cambia en ningún objetivo.»
