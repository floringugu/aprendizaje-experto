---
fase: impl
area: ARNES
depende: [arnes-fusion-ticket-nuevo]
toca: [AGENTS.md, scripts/arnes/agy/prohibidas.ts, tests/arnes/agy-prohibidas.test.ts, tests/arnes/agy-adaptador.test.ts, docs/tickets/arnes-agy-fusion-ticket-nuevo.md]
estado: abierto
---
# ARNES: el adaptador de agy deja activar la fusión automática del PR de un ticket nuevo

**Qué:** el adaptador de `agy` niega hoy todo `gh pr merge` (`scripts/arnes/agy/prohibidas.ts`) y `AGENTS.md` dice «Nunca». Tras `arnes-fusion-ticket-nuevo`, el PR de un ticket nuevo lleva `gh pr merge <rama> --auto --rebase` también en una sesión del orquestador, así que el adaptador debe permitir esa orden cuando la rama es `impl/ARNES/<carril>-<n>` (o `--auto` sin `--admin`), y seguir negando `--admin` y cualquier otro `gh pr merge`. Se actualizan la nota de cabecera de `prohibidas.ts`, la fila de `AGENTS.md` y los tests.

**Hecho cuando:** con `agy`, `gh pr merge <rama> --auto --rebase` de una rama `impl/ARNES/<carril>-<n>` no se niega; `gh pr merge` sin esa rama, y `--admin`, siguen negados; `AGENTS.md` lo dice; los tests de `tests/arnes/agy-prohibidas.test.ts` y `tests/arnes/agy-adaptador.test.ts` lo cubren; y `make check` da verde.

**Leer primero:** `scripts/arnes/agy/prohibidas.ts:1-30`, `AGENTS.md:13` y `CLAUDE.md`, «Ticket nuevo».

## Por qué

Lo vio `revisor-codigo` en el PR #373 (`arnes-fusion-ticket-nuevo`): con `agy`, el hijo recibe la receta «Ticket nuevo» entera y el adaptador le niega su último paso (`scripts/arnes/agy/prohibidas.ts:9-10`, `AGENTS.md:13`). El PR del ticket nuevo volvería a quedarse abierto con la CI en verde, como #355, #357 y #361 el 13-12-2026.
