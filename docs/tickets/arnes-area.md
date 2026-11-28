---
fase: impl
area: PLAN
depende: []
toca: [scripts/arnes/comun/alcance.ts, scripts/arnes/comun/ramas.ts, scripts/arnes/comun/tickets.ts, scripts/arnes/ci.ts, scripts/arnes/rutas-fase.ts, scripts/arnes/comun/guardia.ts, scripts/arnes/cobertura-ids.ts, scripts/arnes/estado-aceptacion.ts, scripts/arnes/comprobar-area.ts, tests/arnes/, docs/tickets/, CLAUDE.md, docs/plan.md]
estado: abierto
---
# El área ARNES vale para ramas y tickets sin tener features

**Qué:** paso 1a del rediseño del arnés (decisión Q20). Hoy una rama o un ticket solo puede llevar un área que tenga su `.feature`: `problemaDeArea` (`scripts/arnes/comun/alcance.ts:162-167`) lo exige en `make abrir`, en el job `rama` de la CI (`comun/ramas.ts:61`) y en `make tickets` (`comun/tickets.ts:200` y `:217`). Por eso los tickets del arnés van como impl/PLAN, aunque PLAN es el área del planificador. Con este ticket, ARNES se acepta sin features, y los tickets impl de la cadena del rediseño pasan de PLAN a ARNES en este PR. Los de specs y aceptación (`arnes-mundo-por-area`, `arnes-parametros-specs` y `arnes-parametros-pasos`) siguen en PLAN, porque esas fases necesitan un área con features. Primero se responde la duda de abajo.

**Hecho cuando:** `make abrir` de un ticket impl/ARNES crea la rama `impl/ARNES/<id>`; `node scripts/arnes/ci.ts rama impl/ARNES/x` pasa; `make tickets` acepta `area: ARNES`; `make check` da verde en un carril impl/ARNES sin escenarios propios ni IDs que cubrir; los tickets impl de la cadena llevan `area: ARNES`; la duda tiene respuesta y está aplicada; el plan §6 lo dice.

**Leer primero:** `scripts/arnes/comun/alcance.ts:120-170`; `scripts/arnes/comun/ramas.ts:50-70`; `scripts/arnes/comun/tickets.ts:185-220`; `scripts/arnes/ci.ts`; `scripts/arnes/rutas-fase.ts:1-60` y `:66-101`; `.github/workflows/puerta.yml:44-80`.

## Por qué

- La cadena del rediseño tiene 19 tickets del arnés, y los 11 de la noche (ya descartados) también eran impl/PLAN. Las ramas de producto y las del arnés llevan la misma área.
- Medida de los PR con `--admin` (28-11-2026): 13 de los 52 tocaron el arnés, y 10 de esos 13 también tocaron `docs/plan.md`. El arnés viaja en las mismas ramas que el producto (causa 4 de la auditoría).

## Lo que espera a la duda

El primer PR (28-11-2026) hizo lo que no depende de ella: ARNES vale en impl sin features (`AREA_DEL_ARNES` y `problemaDeAreaEnFase` en `comun/alcance.ts`) para `make abrir`, `make fase`, el job `rama` de la CI y `make tickets`; no vale en specs ni en aceptacion, ni como dependencia; `make check` en impl/ARNES da verde; 12 tickets impl de la cadena pasan a ARNES; el plan §6 lo dice. Falta, con la respuesta:

- **Propuesta:** la excepción de rutas de ARNES en `rutas-fase.ts` y en la guardia, sus tests y su regla en el plan §6; `arnes-alcance-ficheros` y `arnes-parametros-ficheros` pasan a ARNES.
- **Alternativa:** reescribir `arnes-alcance-ficheros` y los tres `arnes-parametros-*`, con su fase y su área.
- En los dos casos, el último PR pone `estado: hecho`.

## Dudas

**Qué puede tocar una rama ARNES.** Respuesta: pendiente.

- **Hallazgo.** 4a (`arnes-alcance-ficheros`) y 4g (`arnes-parametros-ficheros`) no caben en la fase impl tal como está `rutas-fase.ts`. La CI ejecuta ese script en la versión de la base (`puerta.yml:44-55`).
  - impl no puede borrar ni reestructurar `config/alcance.json`: `detalleDeAlcanceEnImpl` (`rutas-fase.ts:89-100`) responde «lo borra» o «cambia …».
  - impl tampoco puede tocar `config/parametros.json` (`:27`).
  - specs no puede tocar `tests/aceptacion/`, y `tests/aceptacion/soporte/mundo.ts:38` lee `config/parametros.json`.
  - La CI ejecuta `make check` completo en todas las fases (`puerta.yml:75`): solo el hook local del push pide el objetivo de la fase (`check-specs` o `check-aceptacion`). El obstáculo son las rutas, no la comprobación.
- **Propuesta (recomendada).** Una rama ARNES puede tocar todo salvo `features/`, y su push exige `make check` completo. Lo que tiene dueño en CODEOWNERS sigue esperando el visto bueno: el arnés espera su fusión (Q18). Este PR lo pone en `rutas-fase.ts` y en la guardia. Como entra en `main` antes que 4a, la CI de 4a ya usa la regla nueva.
- **Alternativa.** Sin excepción, con las fases de hoy.
  - 4a va en la fase aceptacion: `problemaDeAlcance` solo frena a impl (`rutas-fase.ts:78`).
  - 4g se hace en el orden aceptación → specs → aceptación. Primero, `mundo.ts` lee los parámetros con la función que cambiará el troceo, y el paso acepta las dos redacciones. Después, un PR specs trocea el fichero y cambia `comun/parametros.ts`, `rutas-fase.ts`, CODEOWNERS y las 17 líneas de las features. Por último, un PR aceptación quita la redacción vieja.
  - Con esta respuesta, este PR reescribe `arnes-alcance-ficheros` y los tres `arnes-parametros-*`.
