---
fase: impl
area: ARNES
depende: [arnes-quitar-lote]
toca: [docs/tickets/specs-mate-primer-release.md, docs/tickets/_plantilla.md, CLAUDE.md, docs/plan.md, docs/cobertura-investigacion.md, .claude/agents/revisor-evidencia.md]
estado: hecho
---
# Un ticket de producto no escribe en `docs/plan.md`: lo que iba a apuntar allí va al propio ticket

**Qué:** paso 3a del rediseño del arnés (decisión Q8). `docs/plan.md` solo lo escriben dos tipos de carril: uno dedicado al plan y los del arnés, cada uno con la regla que cambia en su PR. Un ticket de producto lo lee, pero no lo lleva en `toca`: lo que iba a apuntar en el plan va al propio ticket. La regla va a `CLAUDE.md`, en «Tickets», y al comentario de `docs/tickets/_plantilla.md`. Tras descartar los 11 de la noche, solo un ticket abierto lleva `docs/plan.md` en `toca`: `specs-mate-primer-release`. Este PR se lo quita y lleva a su texto lo que iba a escribir en el plan.

**Hecho cuando:** ningún ticket abierto que no sea del arnés lleva `docs/plan.md` en `toca`; `CLAUDE.md` y la plantilla dicen la regla; el plan §6, «Tickets», también; `make tickets` y `make check` dan verde.

**Leer primero:** `docs/tickets/specs-mate-primer-release.md`; `CLAUDE.md`, «Carriles, commits y PR», «Tickets»; el plan §6, «Tickets» (`git grep -n "Tickets" -- docs/plan.md`).

## Por qué

- Medida de los PR con `--admin` (28-11-2026): `docs/plan.md` aparece en 19 de los 52.
  - 7 no eran del arnés: 5, 22, 27, 34, 41, 45 y 66;
  - el #41 y el #45 no tocaban nada más fuera de la lista blanca.
- Si el plan solo lo escribe el arnés, esos PR de producto no lo tocan. Con `tests/aceptacion/` sin dueño (`arnes-lista-blanca`), 10 de los 52 se habrían fusionado solos.
- Medida del acierto del `toca`: `specs-item-numerico` tocó `docs/plan.md` sin tenerlo en `toca`.

## Lo que se añadió al `toca`

`docs/cobertura-investigacion.md` y `.claude/agents/revisor-evidencia.md` mandaban al plan las razones de una fila «deliberado» o «excluido» y el origen de lo que se pide a la IA. Con la regla nueva, un carril specs que excluye una recomendación escribe la razón en su ticket, y `revisor-evidencia` la habría dado por ausente. Los dos aceptan ahora también el ticket que lo decidió.
