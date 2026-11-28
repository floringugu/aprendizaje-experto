---
fase: impl
area: ARNES
depende: [arnes-hooks-de-main]
toca: [scripts/arnes/comun/guardia.ts, .claude/hooks/proteger-rutas.ts, tests/arnes/guardia.test.ts, CLAUDE.md, docs/plan.md]
estado: abierto
---
# `proteger-rutas` solo frena lo destructivo: la regla de la fase queda en la CI, y leer otro carril se permite

**Qué:** paso 5b del rediseño del arnés (decisión Q11). Hoy la guardia mezcla dos cosas. Una es la regla de la fase, `motivoDeFase` (`scripts/arnes/comun/guardia.ts:43`), que solo mira Edit y Write: en Bash se escapa, así que la regla solo es completa en el job `rutas` de la CI. La otra es lo destructivo. Con este ticket, `motivoDeFase` sale de la guardia, y la fase queda en la CI y en la regla de `CLAUDE.md`. Además, leer otro carril queda permitido: `motivoBloqueoBash` (`:148-156`) niega hoy cualquier comando que lo nombre, aunque solo lea. Se sigue negando escribir en otro carril, en `.git/` y en `~/.claude/`, y los patrones prohibidos.

**Hecho cuando:** con tests: el hook deja editar en un carril impl una ruta de otra fase (la niega el job `rutas` de la CI); deja leer otro carril (`cat`, `ls`, `git -C <carril> log`); niega escribir en otro carril, en `.git/` y en `~/.claude/`; `CLAUDE.md` («Rutas por fase» y «No toques los otros carriles») y el plan dicen dónde se aplica cada regla; `make check` da verde.

**Leer primero:** `scripts/arnes/comun/guardia.ts`; `.claude/hooks/proteger-rutas.ts`; `tests/arnes/guardia.test.ts`; `scripts/arnes/rutas-fase.ts`, que es lo que mira la CI.

## Por qué

- Quita un mecanismo, no lo añade (plan §1, principio 7). No hay medida propia: no se registran las negaciones de la guardia.
- En Bash la guardia no mira la fase, y lo que sí mira lo ve solo si el comando nombra la ruta (comentario de `motivoBloqueoBash`, `guardia.ts:144-147`). El hook no puede hacer completa la regla de la fase, y la CI ya la hace.
