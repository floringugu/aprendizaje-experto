---
fase: impl
area: ARNES
depende: [arnes-relevo-nota]
toca: [scripts/arnes/orquestador/marcha.ts, tests/arnes/marcha.test.ts, docs/plan.md, docs/tickets/arnes-relevo-programa.md, scripts/arnes/orquestador/estado-del-relevo.ts, tests/arnes/estado-del-relevo.test.ts]
estado: hecho
---
# Tras un relevo, el orquestador le pasa a la conversación nueva la nota y el estado del carril

**Qué:** cuando el orquestador relanza un ticket tras una parada `relevo`, la petición deja de ser solo la de siempre (`PETICION` en `scripts/arnes/orquestador/marcha.ts`). Lleva además el texto de `reports/relevo.md` del carril y el estado que el programa lee sin IA: los commits del carril sobre `origin/main` (`git log --oneline origin/main..HEAD`), `git status --short` y el estado del PR (si está abierto, cómo va la CI y si tiene la fusión automática). Así la conversación nueva no gasta llamadas en redescubrirlo. Sin nota, la petición queda como hoy. La conversación nueva sigue borrando la nota, como dice `CLAUDE.md`.

**Hecho cuando:** `tests/arnes/estado-del-relevo.test.ts` comprueba tres cosas. Tras una parada `relevo`, la petición lleva la nota, los commits, el `git status --short` y el estado del PR. Sin nota, la petición es la de siempre. Y una reanudación con `--resume` por una respuesta del dueño no cambia. Además, `docs/plan.md` lo dice donde describe el relanzamiento, y `make check` da verde.

**Leer primero:** en `scripts/arnes/orquestador/marcha.ts`, la constante `PETICION`, la función que arma los argumentos de `claude -p` y el contador de relevos. `arnes-orquestador-cola` mueve sus líneas, así que búscalas con `git grep -n "PETICION\|relevos" -- scripts/arnes/orquestador/marcha.ts`. Lee también `docs/tickets/arnes-relevo-nota.md`, «Decisiones del dueño (12-12-2026)», y en `docs/plan.md` la sección del orquestador, buscada con `git grep -n "relevo" -- docs/plan.md` y nunca con el plan entero.

## Por qué

En los registros `stream-json` de las sesiones del orquestador del 11-12-2026, la conversación que seguía a un relevo gastó, antes de su primera edición, hasta 27 llamadas en mirar git y el PR y hasta 10 en volver a pasar `make`. Arrancar costó unos 28 M de tokens leídos, de los 134 M del día. Lo que esas llamadas descubrían lo puede leer el programa sin IA y dárselo en la petición.

## Decisiones del dueño (12-12-2026)

1. **El programa le da la nota y el estado a la conversación nueva.** Es determinista: lo que la conversación nueva gastaba el 11-12-2026 en git, `gh` y `make` llega ya en la petición.
2. **Va en un ticket aparte de `arnes-relevo-nota`**, para que ninguno pase de 10 rutas en `toca`.
3. **Va después de `arnes-relevo-nota`**, porque los dos tocan `docs/plan.md`.
