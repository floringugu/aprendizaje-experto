---
fase: impl
area: ARNES
depende: [arnes-guardia-destructiva]
toca: [scripts/arnes/comun/checkout.ts, scripts/arnes/comun/ajustes-locales.ts, scripts/arnes/comun/ramas.ts, scripts/arnes/comun/tickets.ts, scripts/arnes/comun/fases.ts, scripts/arnes/fijar-fase.ts, scripts/arnes/worktrees.ts, scripts/arnes/comun/worktrees.ts, scripts/arnes/ci.ts, .claude/hooks/anunciar-fase.ts, .claude/hooks/anunciar-carril.ts, scripts/arnes/comun/anuncio-carril.ts, tests/arnes/, .vscode/tasks.json, Makefile, CLAUDE.md, docs/plan.md]
estado: hecho
---
# La fase y el área de un carril salen de su rama, y `make fase` queda para la carpeta principal

**Qué:** paso 5c del rediseño del arnés (decisión Q12). Hoy la fase y el área de un carril tienen dos fuentes. Una es la rama (`<fase>/<ÁREA>/<carril>`), que leen la CI (`ci.ts ajustes`) y `scripts/arnes/rutas-fase.ts:186`. La otra es `.claude/settings.local.json` del checkout, que escribe `make fase` y leen los hooks (`faseYAreaDelCheckout`, `scripts/arnes/comun/checkout.ts:61`). Con este ticket, en un carril los hooks la sacan de la rama, como ya hace `ci.ts ajustes`. `make fase` y la tarea de VS Code quedan solo para la carpeta principal, que no tiene rama de fase, y `make abrir` deja de escribirla en el carril.

**Hecho cuando:** en un carril, `faseYAreaDelCheckout` da la fase y el área de la rama, aunque `settings.local.json` diga otra cosa, con tests; `make fase N=<carril>` ya no existe, o se niega con un aviso; el aviso de SessionStart y el de `anunciar-carril` dicen la misma fase en un carril; `CLAUDE.md` («Etapas, áreas y fases») y el plan lo dicen; `make check` da verde.

**Leer primero:** `scripts/arnes/comun/checkout.ts:55-80`; `scripts/arnes/ci.ts` (`ajustes`); `scripts/arnes/fijar-fase.ts`; `scripts/arnes/comun/ajustes-locales.ts`; `scripts/arnes/rutas-fase.ts:179-190`.

## Por qué

- El 28-11-2026, en esta misma cadena, el aviso de SessionStart de la conversación del carril `arnes-medir` dijo «impl», área MATE (la de la carpeta principal), y `anunciar-carril` dijo impl/PLAN (la rama). Sin medida propia: no se registra cuántas veces difieren.
