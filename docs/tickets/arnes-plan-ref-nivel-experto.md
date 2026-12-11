---
fase: impl
area: ARNES
depende: [specs-investigar-rachas-grupo]
toca: [docs/plan.md, docs/tickets/arnes-plan-ref-nivel-experto.md]
estado: abierto
---
# `docs/plan.md:44` apunta a las líneas correctas de `docs/investigacion.md`

**Qué:** cambiar en `docs/plan.md:44` (fila «Examen final») la referencia `docs/investigacion.md:218-226` por una que no se mueva cuando el informe crezca: la sección y el nombre del párrafo («§4, "Definición operativa de nivel experto"»), sin números de línea.

**Hecho cuando:** `git grep -n "investigacion.md:218" -- docs/plan.md` no devuelve nada, la fila sigue diciendo lo mismo (dos evaluaciones separadas al menos 3 meses, con casos nuevos) y `make check` da verde.

**Leer primero:** `docs/plan.md:44` (con `git grep -n "investigacion.md:218" -- docs/plan.md`, nunca el plan entero); `docs/investigacion.md`, la sección «## 4» y su «Definición operativa de "nivel experto"»; `docs/tickets/specs-investigar-rachas-grupo.md`, «## Lo que hizo este ticket».

## Por qué

`specs-investigar-rachas-grupo` añadió la sección 2.7 al informe y desplazó 53 líneas el §4: la definición de nivel experto pasó de `docs/investigacion.md:218-226` a `:271-279`. `docs/tickets/specs-examen-final.md` ya se corrigió en ese PR; `docs/plan.md` solo lo escriben los carriles `ARNES` y quedó con la referencia vieja (dato: `git grep -n "investigacion.md:218" -- docs/plan.md`, antes de este ticket). Una referencia por sección no se vuelve a romper.
