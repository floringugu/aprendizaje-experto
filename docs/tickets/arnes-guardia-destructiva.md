---
fase: impl
area: ARNES
depende: [arnes-hooks-de-main]
toca: [scripts/arnes/comun/guardia.ts, .claude/hooks/proteger-rutas.ts, tests/arnes/guardia.test.ts, tests/arnes/hooks.test.ts, scripts/arnes/rutas-fase.ts, scripts/arnes/comun/anuncio-carril.ts, CLAUDE.md, docs/plan.md]
estado: hecho
---
# `proteger-rutas` solo frena lo destructivo: la regla de la fase queda en la CI, y leer otro carril se permite

**Qué:** paso 5b del rediseño del arnés (decisión Q11). Hoy la guardia mezcla dos cosas. Una es la regla de la fase, `motivoDeFase` (`scripts/arnes/comun/guardia.ts:43`), que solo mira Edit y Write: en Bash se escapa, así que la regla solo es completa en el job `rutas` de la CI. La otra es lo destructivo. Con este ticket, `motivoDeFase` sale de la guardia, y la fase queda en la CI y en la regla de `CLAUDE.md`. Además, leer otro carril queda permitido: `motivoBloqueoBash` (`:148-156`) niega hoy cualquier comando que lo nombre, aunque solo lea. Se sigue negando escribir en otro carril, en `.git/` y en `~/.claude/`, y los patrones prohibidos.

**Hecho cuando:** con tests: el hook deja editar en un carril impl una ruta de otra fase (la niega el job `rutas` de la CI); deja leer otro carril (`cat`, `ls`, `git -C <carril> log`); niega escribir en otro carril, en `.git/` y en `~/.claude/`; `CLAUDE.md` («Rutas por fase» y «No toques los otros carriles») y el plan dicen dónde se aplica cada regla; `make check` da verde.

**Leer primero:** `scripts/arnes/comun/guardia.ts`; `.claude/hooks/proteger-rutas.ts`; `tests/arnes/guardia.test.ts`; `scripts/arnes/rutas-fase.ts`, que es lo que mira la CI.

## Por qué

- Quita un mecanismo, no lo añade (plan §1, principio 7). No hay medida propia: no se registran las negaciones de la guardia.
- En Bash la guardia no mira la fase, y lo que sí mira lo ve solo si el comando nombra la ruta (comentario de `motivoBloqueoBash`, `guardia.ts:144-147`). El hook no puede hacer completa la regla de la fase, y la CI ya la hace.

## Cómo quedó

- `motivoDeFase` sale de `guardia.ts`, y `ContextoGuardia` ya no lleva la fase ni el área: el hook no llama a `faseYAreaDelCheckout`. La tabla de rutas solo la usa `rutas-fase.ts`, el job `rutas` de la CI.
- En Bash, un comando que nombra otro carril pasa si solo lee (`soloLee` en `guardia.ts`). Se decide con una lista corta de órdenes que leen (`cat`, `ls`, `grep`, `find` sin `-exec` ni `-delete`, `git` con `log`, `show`, `diff`, `status`…), no con una de órdenes que escriben: lo que no está en la lista se niega. Se mira el comando entero, porque tras un `cd` al carril una ruta relativa cae dentro de él, y se niegan `$( )`, las comillas invertidas y las redirecciones de salida, salvo `2>&1` y `>/dev/null`. El mensaje dice qué comandos pasan.
- Fuera del `toca` de partida: `tests/arnes/hooks.test.ts`, cuyo test del hook cargado desde la carpeta principal comprobaba la fase del carril y ahora comprueba el checkout; el comentario de `rutas-fase.ts`, que decía que el hook usaba la tabla; y el aviso de `anuncio-carril.ts`, que decía que los otros carriles «no se tocan».
- En Bash no se mira `.git/`: no se miraba antes (plan §5) y no hay dato para añadirlo (principio 7). Escribir en `.git/` con Edit y Write se sigue negando.
