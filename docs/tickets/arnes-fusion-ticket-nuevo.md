---
fase: impl
area: ARNES
depende: []
toca: [CLAUDE.md, docs/plan.md, scripts/arnes/orquestador/reglas-de-parada.ts, tests/arnes/marcha.test.ts, tests/arnes/reglas-de-parada.test.ts, tests/arnes/responder.test.ts, docs/tickets/arnes-fusion-ticket-nuevo.md]
estado: abierto
---
# ARNES: en una sesión del orquestador, el PR de un ticket nuevo activa su fusión automática

**Qué:** la regla de las sesiones del orquestador gana una excepción: el PR de un ticket nuevo, el que solo añade ficheros a `docs/tickets/` con la receta «Ticket nuevo» de `CLAUDE.md`, sigue esa receta entera, también `gh pr merge <rama> --auto --rebase`. El PR del carril no cambia: su fusión automática la activa el orquestador cuando ve los revisores. Se cambian los textos que hoy dicen lo contrario: `CLAUDE.md:32` («no la actives, tampoco en la lista blanca»), `docs/plan.md` §6, «El PR de un ticket nuevo» y «La revisión», y `SIN_ACTIVAR_LA_FUSION` de `scripts/arnes/orquestador/reglas-de-parada.ts:84`, que pasa a hablar del PR del carril. No hay código nuevo.

**Hecho cuando:** `CLAUDE.md`, el plan y `SIN_ACTIVAR_LA_FUSION` dicen que en una sesión del orquestador el PR de un ticket nuevo lleva su fusión automática y el del carril no; los tests de `tests/arnes/` que usan ese texto siguen pasando, con el texto nuevo; y `make check` da verde.

**Leer primero:** `CLAUDE.md:32` y `CLAUDE.md:33-41` («Ticket nuevo»); `docs/plan.md`, «El PR de un ticket nuevo» y «La revisión» (`git grep -n "El PR de un ticket nuevo\|^\*\*La revisión\*\*" -- docs/plan.md`); `scripts/arnes/orquestador/reglas-de-parada.ts:83-84` y `scripts/arnes/orquestador/marcha.ts:47`.

## Por qué

El 13-12-2026, tres PR de ticket nuevo abiertos por hijos del orquestador se quedaron abiertos con la CI en verde, sin fusión automática, hasta que el dueño los fusionó a mano: #355 (`arnes-emulador-firestore`), #357 (`arnes-guardia-ruta-movil`) y #361 (`movil-en-rojo`, del carril `movil-servidor`). El hijo cumple `CLAUDE.md:32`, que le prohíbe activarla «tampoco en la lista blanca», y el servicio solo vigila el PR de la rama del carril, no la rama `impl/ARNES/<carril>-<n>` del ticket nuevo. Mientras tanto, el carril que necesita el ticket se queda parado: `movil-servidor` no puede abrir su PR hasta que `movil-en-rojo` esté en `main`.

## Decisiones del dueño (13-12-2026)

1. **Una excepción en la regla, sin código nuevo.** El PR de un ticket nuevo sigue la receta «Ticket nuevo» entera, como en los carriles fuera del orquestador. Es seguro porque el hook del push ya exige que los tickets de esa rama estén bien escritos, y el plan («La revisión») ya dice que un PR de solo tickets se fusiona con la CI en verde. Descartado: que el servicio vigile también las ramas `-n` de sus carriles y active él la fusión, porque es un mecanismo nuevo, con más código y tests en `scripts/arnes/orquestador/`.
2. **El PR del carril no cambia.** Su fusión automática la sigue activando el orquestador, tras comprobar los revisores (plan §6, «La revisión»). La excepción vale solo para el PR que solo añade ficheros a `docs/tickets/`.
3. **Sonnet.** Son cambios de texto en siete rutas.
