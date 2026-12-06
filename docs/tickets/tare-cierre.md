---
fase: impl
area: TARE
depende: [tare-practica, tare-evaluaciones, tare-pantallas, arnes-quitar-hora]
toca: [src/, tests/unidad/, config/cerradas/TARE, config/en-rojo/TARE-*, docs/areas/TARE.md, docs/areas/TARE/, docs/tickets/tare-cierre.md, docs/deuda-diseno.md]
estado: descartado
---
# TARE: cerrar el área

**Qué:** los pasos de cierre del plan §16 para TARE (`git grep -n "^## 16" -- docs/plan.md`). Comprueba que TARE-3.4, que reescribió `specs-quitar-hora` y cuyos pasos puso `arnes-quitar-hora`, pasa con la regla de `tare-evaluaciones`, y borra su fichero de `config/en-rojo/`; si falla, lo arregla. Pasa `revisor-codigo`, `revisor-evidencia` y `make mutacion` sobre lo de TARE, y revisa las pantallas de TARE contra su maqueta. Escribe `docs/areas/TARE.md` con la plantilla de áreas, juntando la sección «## Diseño» de `tare-practica` y `tare-evaluaciones`. Decide las partidas de TARE que queden en `docs/deuda-diseno.md`: se pagan o se quedan anotadas, con su porqué. Termina con `make cerrar-area A=TARE` y `config/cerradas/TARE`.

**Hecho cuando:** no queda ningún fichero `TARE-*` en `config/en-rojo/`; `make cerrar-area A=TARE` y `make check` dan verde; `docs/areas/TARE.md` está escrito; y el PR que crea `config/cerradas/TARE` está fusionado por el dueño, porque esa carpeta tiene dueño (`.github/CODEOWNERS`).

**Leer primero:** el plan §16 (`git grep -n "^## 16" -- docs/plan.md`); `docs/tickets/pant-cierre.md` (cómo se cerró PANT); «## Diseño» de `tare-practica` y `tare-evaluaciones`; la plantilla de áreas (plan §16, etapa 4) y un área ya cerrada como modelo, `docs/areas/PANT.md`.

## Por qué

`tare` era grueso (plan §6, «Tickets»). El cierre va aparte porque espera a `arnes-quitar-hora` por TARE-3.4, y así no frena a las demás partes.

## Decisiones del dueño (06-12-2026)

1. **TARE-3.4 se comprueba aquí**, cuando `arnes-quitar-hora` haya puesto sus pasos. Así el PR #185 no frena a TARE.
2. **El último PR de este ticket cierra TARE**, y lo fusiona el dueño.

## Descartado (06-12-2026)

Este ticket esperaba a `tare-evaluaciones` y `tare-pantallas`, que se descartan, y cerraba un área con evaluaciones externas que el dueño quitó el 06-12-2026. Lo sustituyen los tickets que escribe `specs-examen-final` (`tare-examen*`, `tare-pasos-examen*`, `mast-pasos-examen*`), con el «Examen final» de la propia aplicación. Lo descarta `arnes-examen-final`.
