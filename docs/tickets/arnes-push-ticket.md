---
fase: impl
area: ARNES
depende: [arnes-dudas]
toca: [.claude/hooks/exigir-check-push.ts, scripts/arnes/comun/exigir-check.ts, tests/arnes/exigir-check.test.ts, CLAUDE.md, docs/plan.md]
estado: hecho
---
# Un ticket nuevo llega a `main` en su propio PR, sin esperar al final del carril que lo escribe

**Qué:** paso 3d del rediseño del arnés (decisión Q10). Excepción a «nunca hagas push a mitad de la conversación»: solo para un PR que añade un ticket nuevo y únicamente toca `docs/tickets/`. Ese PR sale de `origin/main` en su propia rama, sin el trabajo a medias del carril, y se fusiona solo, porque `docs/tickets/` es lista blanca. `exigir-check-push` lo deja pasar a mitad de la conversación. Para ese PR exige `make tickets` en vez de la comprobación de la fase, que puede fallar con el trabajo a medias. `CLAUDE.md` y el plan §6 dicen la excepción y la receta.

**Hecho cuando:** desde un carril con trabajo a medias, la receta deja en `main` un ticket nuevo, en un PR que solo toca `docs/tickets/`, sin mezclar ese trabajo; `exigir-check-push` deja pasar ese PR, sigue negando los demás mientras falle la comprobación de la fase, y tiene tests; `make abrir N=<ticket nuevo>` funciona en cuanto se fusiona; `make check` da verde.

**Leer primero:** `.claude/hooks/exigir-check-push.ts`; `scripts/arnes/comun/exigir-check.ts` (`subeAGitHub`, `motivoDeBloqueo`); `scripts/arnes/comun/worktrees.ts:132-151` (`make abrir` lee el ticket de `origin/main`); `CLAUDE.md`, «Al terminar».

## Por qué

- `make abrir` lee el ticket de `origin/main` (`comun/worktrees.ts:132-151`). Un ticket que nace en un carril no se puede abrir hasta que se fusiona el PR entero de ese carril, aunque no dependa de su trabajo.
- Auditoría del 28-11-2026: el 55 % del tiempo hay un solo PR abierto. El trabajo que ya se sabe que hay que hacer espera al carril que lo descubrió.

## Detalle

- El nombre de la rama tiene que pasar el job `rama` de la CI (`<fase>/<ÁREA>/<carril>`) y no chocar con la que creará `make abrir N=<ticket nuevo>`. Si choca, `make rama` ya pasa a `-2` cuando la rama está fusionada.

## Decisión

- **Qué exige el hook** (28-11-2026). El «Qué» decía `make tickets`, pero esa orden lista los tickets y siempre sale con 0. El hook exige lo que comprueba el paso `tickets` de `make check` (`npm run tickets`), aplicado a los tickets del commit de la rama, no a los del árbol de trabajo del carril, y con las áreas cerradas del `config/alcance.json` de esa rama (`pushDeTickets`, en `scripts/arnes/comun/exigir-check.ts`).
- **La rama** es `impl/ARNES/<carril>-<n>` y no la fase y el área del carril: así su CI es `make check` sobre `main` más un ticket. Con `aceptacion/<ÁREA>`, la CI podría exigirle lo que el área aún no cumple.
