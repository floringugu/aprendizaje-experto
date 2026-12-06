---
fase: impl
area: ARNES
depende: []
toca: [.github/workflows/puerta.yml, Makefile, scripts/arnes/ci.ts, scripts/arnes/comun/fases.ts, tests/arnes/, docs/plan.md, docs/tickets/arnes-ci-rapida.md]
estado: abierto
---
# ARNES: un PR pequeño pasa la CI en unos 2 minutos y `main` hace la mutación incremental

**Qué:** cuatro cambios en `.github/workflows/puerta.yml` y lo que necesiten de `Makefile` y `scripts/arnes/ci.ts`. 1) `node_modules` va en la caché de GitHub Actions con una clave que lleva el hash de `package-lock.json`, la versión de Node y el sistema; si la encuentra, no hay `npm ci`. 2) En un PR de specs o de aceptación, la CI no repite lo que `make check` ya pasó: `make check-aceptacion` vuelve a ejecutar `$(ESTATICOS)` y `specs` (`Makefile:43-49`), y `make check-specs` es un subconjunto de `make check`; solo se ejecuta lo que falta (hoy, `estado-aceptacion`). 3) `make check` y `make mutacion` van en dos jobs a la vez, y un job final llamado `check` falla si alguno de los dos no acaba en `success`. Ese job se llama igual que hoy, porque el ruleset «main: CI» exige `rama`, `rutas` y `check`, y así el ruleset no cambia. 4) En un push a `main`, la mutación también es incremental: restaura el último fichero de `main` y guarda el nuevo. La clave lleva el hash de `package-lock.json`, `stryker.config.json` y la configuración de Vitest, así que, si cambia alguno, no hay caché y la ejecución es completa. Una ejecución programada a la semana (`schedule`) y una manual (`workflow_dispatch`) hacen la mutación completa sin restaurar nada y guardan su fichero.

**Hecho cuando:** en la CI del propio PR, un PR pequeño de impl tarda en total unos 2–2,5 minutos (hoy, de 4 a 7), y el cuerpo del PR lo enseña en una tabla de antes y después con los números de las ejecuciones. El job `check` falla si falla `make check` o `make mutacion`, también si alguno se salta o se cancela: un check exigido que sale «skipped» cuenta como aprobado en GitHub, así que el job final lleva `if: always()` y mira el `result` de cada uno, que le llega por `env`, nunca con `${{ }}` dentro de `run`. La cabecera del fichero explica los jobs. El plan §9 (`docs/plan.md:787-791`) y la decisión 16 (`git grep -n "| 16 | Integración continua" -- docs/plan.md`) dicen cómo queda. Y `make check` da verde. El PR lo fusiona el dueño, porque toca `.github/`, `Makefile` y `docs/plan.md`.

**Leer primero:** `.github/workflows/puerta.yml` entero (94 líneas); `Makefile:1-68`; `scripts/arnes/ci.ts` y `scripts/arnes/comun/fases.ts:22` (`OBJETIVO_POR_FASE`); el plan §9 (`git grep -n "^## 9. Mutation testing" -- docs/plan.md`, y lee `:784-792`); `docs/tickets/arnes-mutacion-incremental.md` («Decisiones del dueño»); `stryker.config.json` (`incremental`, `incrementalFile`); `package.json` (si algún script de instalación, como `prepare` o `postinstall`, deja algo fuera de `node_modules`, la caché de `node_modules` no basta y hay que guardarlo también o seguir con `npm ci`).

## Por qué

Hay datos de la CI del 06-12-2026. El job `check` de un PR va paso a paso. En la ejecución 47691088332 (PR #211, aceptación) tardó 260 s: `npm ci` 45 s, `make check` 68 s, `make check-aceptacion` 68 s y `make mutacion` 63 s. En la 47681799845 (PR de `inte-2`, impl) tardó 220 s: `npm ci` 45 s, `make check` 68 s y `make mutacion` 89 s. El job `rama` gasta otros 52-56 s en su `npm ci`. En las últimas 24 horas hubo 55 ejecuciones de PR, de 6,9 minutos de media, y 45 pushes a `main`, que sumaron 1885 minutos. Cada push hace la mutación completa: 3714 s en la 47681087614 y 3737 s en la 47680053542. Al preguntar el orquestador, había 4 a la vez. Como `main` tarda una hora, el fichero que restaura un PR lleva una hora de retraso y su mutación revisa más de lo que cambia.

## Decisiones del dueño (06-12-2026)

1. **Un ticket con todo** («Ticket con todo (recomendado)»): la caché de `node_modules`, no repetir los pasos, `make check` y `make mutacion` a la vez, y la mutación incremental en `main` con una completa a la semana.
2. **Se reabre la decisión 2 de `arnes-mutacion-incremental` («`main` hace siempre la ejecución completa»).** Su motivo era que un error del modo incremental no pasara de un PR a otro, porque Stryker no ve los cambios de dependencias ni de configuración. Ese riesgo queda cubierto así: la clave de la caché lleva el hash de esos ficheros, y si cambian la ejecución es completa; además, la completa de cada semana pone el fichero a cero. Lo que queda es un error del modo incremental que no venga de esos ficheros, y dura como mucho una semana. (Precisión del orquestador dentro de la misma decisión.)
3. **El ruleset no cambia.** El job final conserva el nombre `check`, para que el dueño no tenga que tocar los checks exigidos. (Precisión del orquestador dentro de la misma decisión.)
4. **Un solo PR con el ticket y el cambio,** que fusiona el dueño, como `arnes-mutacion-incremental`.
