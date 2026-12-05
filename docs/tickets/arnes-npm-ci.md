---
fase: impl
area: ARNES
depende: [arnes-diseno]
toca: [scripts/arnes/comun/guardia.ts, tests/arnes/guardia.test.ts, docs/plan.md, docs/tickets/arnes-npm-ci.md]
estado: abierto
---
# ARNES: la guardia de Bash niega también `npm ci` y las órdenes que rehacen `node_modules`

**Qué:** el patrón de dependencias de `scripts/arnes/comun/guardia.ts` (`git grep -n "comparten el node_modules" -- scripts/arnes/comun/guardia.ts`) añade `ci`, `clean-install`, `install-clean`, `prune`, `dedupe` y `rebuild` de npm, y lo equivalente de pnpm y yarn. El motivo dice además que esas órdenes rehacen el `node_modules` compartido de la carpeta principal y que el `npm ci` tras una fusión lo ejecuta el dueño. `tests/arnes/guardia.test.ts` añade un caso por orden nueva, otro con una ruta delante (`cd <carril> && npm ci --silent`) y otro que comprueba que `npm run ci` y `npm run lint` siguen pasando. El plan §5 (`git grep -n "Instala o quita dependencias" -- docs/plan.md`) nombra las órdenes nuevas.

**Hecho cuando:** la guardia niega `npm ci`, `npm ci --silent`, `npm clean-install`, `npm prune`, `npm dedupe` y `npm rebuild` con el motivo nuevo; `npm run …` sigue pasando; el plan las nombra, y `make check` da verde.

**Leer primero:** `scripts/arnes/comun/guardia.ts`, `PATRONES_PROHIBIDOS`; `tests/arnes/guardia.test.ts`, los casos de `npm install`; el plan §5, «Instala o quita dependencias» (`git grep -n "Instala o quita" -- docs/plan.md`).

## Por qué

El 05-12-2026, la sesión del carril `pant-persistencia` ejecutó `npm ci --silent` dos veces, a las 01:37 y a las 01:38. Los carriles enlazan el `node_modules` de la carpeta principal, así que `npm ci` lo vació, la carpeta principal se quedó sin dependencias y hubo que volver a ejecutarlo allí. La guardia no lo negó porque su patrón (`install|i|add|uninstall|un|remove|rm|update|up|upgrade|link`) no lleva `ci`. El registro es el transcript `594461fe-5ee8-47a8-af41-71a11a59c4e4` del proyecto `aprendizaje-experto-pant-persistencia`, con las dos llamadas a Bash a las 00:37:12 y a las 00:38:53 UTC.

## Decisiones del dueño (05-12-2026)

1. **Se niega `npm ci` en Bash, como `npm install`.** Las dependencias son del dueño (plan §5), y en un carril `npm ci` borra el `node_modules` que comparten todos.
2. **Va después de `arnes-diseno`,** porque los dos escriben `docs/plan.md`.
