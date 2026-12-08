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
