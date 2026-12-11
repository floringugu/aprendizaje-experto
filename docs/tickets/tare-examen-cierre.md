---
fase: impl
area: TARE
depende: [tare-practica, tare-examen, tare-examen-correccion, tare-examen-pantallas, tare-practica-pantallas, arnes-quitar-hora]
toca: [src/, tests/unidad/, config/cerradas/TARE, config/en-rojo/TARE-*, docs/areas/TARE.md, docs/areas/TARE/, docs/tickets/tare-examen-cierre.md, docs/deuda-diseno.md]
estado: abierto
---
# TARE: cerrar el área

**Qué:** los pasos de cierre del plan §16 para TARE (`git grep -n "^## 16" -- docs/plan.md`). Comprueba que no queda ningún escenario de TARE en rojo; si queda alguno y no es de un ticket abierto, lo arregla. Pasa `revisor-codigo`, `revisor-evidencia` y `make mutacion` sobre lo de TARE, y revisa las pantallas del examen contra su maqueta. Escribe `docs/areas/TARE.md` con la plantilla de áreas, juntando la sección «## Diseño» de `tare-practica`, `tare-examen` y `tare-examen-correccion`. Decide las partidas de TARE que queden en `docs/deuda-diseno.md`: se pagan o se quedan anotadas, con su porqué. Termina con `make cerrar-area A=TARE` y `config/cerradas/TARE`. Si `specs-preguntas-abiertas` deja tickets de TARE-1, este espera a que estén hechos.

**Hecho cuando:** no queda ningún fichero `TARE-*` en `config/en-rojo/`; `make cerrar-area A=TARE` y `make check` dan verde; `docs/areas/TARE.md` está escrito; y el PR que crea `config/cerradas/TARE` está fusionado por el dueño, porque esa carpeta tiene dueño (`.github/CODEOWNERS`).

**Leer primero:** el plan §16 (`git grep -n "^## 16" -- docs/plan.md`); `docs/areas/plantilla.md`; las secciones «## Diseño» de `docs/tickets/tare-practica.md`, `tare-examen.md` y `tare-examen-correccion.md`; `docs/deuda-diseno.md`, las partidas de TARE.

## Por qué

Sustituye a `tare-cierre` (descartado), que esperaba a `tare-evaluaciones` y `tare-pantallas`. Sigue esperando a `arnes-quitar-hora`, como `tare-cierre`, porque ese ticket escribe el paso de TARE-3.4.

Espera también a `tare-practica-pantallas`: el dueño decidió el 08-12-2026 que las tareas de práctica tengan pantallas antes de cerrar TARE.

## Decisiones del dueño (11-12-2026)

1. **Se pagan las partidas pequeñas y locales** (repeticiones, código no obvio, nombres, tipos que admiten casos imposibles). **Se quedan anotadas, con su porqué, las que cambian el guardado o la arquitectura** (por ejemplo D-TARE-12, las faltas en un `Map` de la pantalla, y D-TARE-27, las correcciones de práctica solo en memoria). El PR dice cuáles se pagaron y cuáles se quedan.
2. **Se corrigen los números repetidos de la tabla** de `docs/deuda-diseno.md` (D-TARE-3 y D-TARE-4 aparecen dos veces, líneas ~124-125 y ~135-136): se renumera o se une, sin perder ninguna partida.
3. Las pantallas de la práctica (PR #310) ya están en `main`. Si este carril revisa o cambia pantallas, las comprueba con `agent-browser` (412 px, claro y oscuro) y pone las capturas en el PR: un PR de pantallas no se fusiona sin ellas.
