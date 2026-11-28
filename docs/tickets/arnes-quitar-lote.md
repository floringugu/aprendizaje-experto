---
fase: impl
area: ARNES
depende: [arnes-area]
toca: [scripts/arnes/comun/lote.ts, scripts/arnes/comun/ramas.ts, scripts/arnes/comun/worktrees.ts, scripts/arnes/despachador.ts, scripts/arnes/comun/despachador.ts, scripts/arnes/manana.ts, scripts/arnes/ci.ts, scripts/arnes/comun/anuncio-carril.ts, scripts/arnes/comun/estado-tickets.ts, scripts/arnes/comun/diario-noche.ts, .claude/hooks/anunciar-fase.ts, .github/workflows/puerta.yml, tests/arnes/, Makefile, CLAUDE.md, docs/plan.md]
estado: abierto
---
# Desaparece `lote/N`, y `make despachar` se niega mientras la noche está parada

**Qué:** paso 1b del rediseño del arnés (decisiones Q7 y Q23). Borra `lote/N` entero: código, tests, recetas y menciones. Ocupa unas 370 líneas de código y 290 de tests: `comun/lote.ts` y sus tests (`lote.test.ts`, `worktrees-lote.test.ts`), y partes de `comun/ramas.ts`, `comun/worktrees.ts`, `despachador.ts`, `comun/despachador.ts`, `manana.ts`, `anunciar-fase.ts`, `comun/anuncio-carril.ts`, `ci.ts` y `puerta.yml`. Sin lote, el Despachador no tiene a dónde llevar los PR (`comun/lote.ts:53-58`): `make despachar` se niega con un aviso. El aviso dice que la noche está parada hasta que un ticket posterior al paso 5 la rehaga. Las reglas de `CLAUDE.md` («Noche desatendida» y «Carril que sale de un lote») y el plan §6 y §11 lo dicen.

**Hecho cuando:** `git grep -n -i lote -- scripts .claude .github CLAUDE.md Makefile tests/arnes` no deja restos; `make despachar` se niega con el aviso; el plan §6 y §11 dicen que la noche está parada y ya no hablan de lotes (`docs/plan.md:782` estaba obsoleto); `make check` da verde. Al terminar, el carril le da al dueño el bloque para quitar el ruleset «lote: CI» (id 27289042) y las ramas remotas `lote/1` y `lote/2`, porque solo él puede hacerlo.

**Leer primero:** `scripts/arnes/comun/lote.ts`; las menciones (`git grep -c -i lote -- scripts .claude .github CLAUDE.md Makefile tests/arnes docs/plan.md`); `Makefile:90-110`; `.github/workflows/puerta.yml:1-45`; `CLAUDE.md`, «Noche desatendida» y «Carril que sale de un lote».

## Por qué

- Medida del acierto del `toca` (28-11-2026), con los PR de las ramas `lote/N`:
  - `lote/1` recibió 6 PR (55, 58, 59, 61, 62 y 67), pero sus dos PR hacia `main` (56 y 68) se cerraron sin fusionar, y su trabajo llegó a `main` con dos PR «traer-lote» hechos a mano (64 y 65);
  - `lote/2` recibió 1 PR (69) y llegó a `main` con el #70, fusionado con `--admin`.
- El lote no sacó al dueño del camino: cada lote volvió a pasar por él.
- Huella: 22 ficheros del arnés lo nombran, desde las 83 menciones de `tests/arnes/lote.test.ts` hasta las 3 de `ci.ts`, más 31 menciones en `docs/plan.md`.
