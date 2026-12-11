---
fase: impl
area: ARNES
depende: [arnes-orquestador-cola, arnes-movil]
toca: [scripts/arnes/comun/relevo.ts, .claude/hooks/anotar-parada.ts, scripts/arnes/comun/registro-stop.ts, CLAUDE.md, docs/plan.md, tests/arnes/relevo.test.ts, tests/arnes/hooks.test.ts, tests/arnes/registro-stop.test.ts, docs/tickets/arnes-relevo-nota.md]
estado: abierto
---
# La nota del relevo dice el estado comprobado, y el hook Stop no acepta un relevo con la nota incompleta

**Qué:** el aviso del umbral (`avisoParaClaude`, `scripts/arnes/comun/relevo.ts:132`) y la regla de `CLAUDE.md:53` piden dos apartados más en `reports/relevo.md`. El primero es «Estado comprobado»: el último commit del carril, si `make check` pasó en verde y en qué commit, y el PR si lo hay. El segundo es «No hace falta releer»: lo que la conversación ya leyó y la siguiente puede dar por sabido. La regla añade que la conversación nueva se fía de la nota. No vuelve a pasar `make` ni a mirar git o el PR más allá de un `git status`, salvo que algo haya cambiado desde el commit de «Estado comprobado». Tampoco lee ficheros fuera de «Leer primero», salvo que el paso lo pida. El hook Stop (`.claude/hooks/anotar-parada.ts`) comprueba la nota antes de aceptar el `[RELEVO]`. Mira que estén los siete apartados (hecho, falta, paso siguiente, leer primero, búsquedas, estado comprobado y no hace falta releer), que «Leer primero» tenga al menos un rango `fichero:líneas` y que el commit de «Estado comprobado» exista. Si falta algo, rechaza la parada una sola vez y dice qué falta. La segunda vez la acepta aunque siga incompleta, y lo anota en `.claude/registro-stop.jsonl`.

**Hecho cuando:** hay un test por regla. El aviso del umbral nombra los siete apartados (`tests/arnes/relevo.test.ts`). La comprobación acepta una nota completa y, para cada fallo, dice qué falta: un apartado ausente, «Leer primero» sin rango o un commit que no existe. El hook rechaza el primer `[RELEVO]` con la nota incompleta y acepta el segundo (`tests/arnes/hooks.test.ts`). El registro distingue el relevo aceptado con la nota incompleta (`tests/arnes/registro-stop.test.ts`). `docs/plan.md` recoge el cambio en §5 y en la fila «Relevo obligatorio». Y `make check` da verde.

**Leer primero:** `CLAUDE.md:53`; `docs/plan.md:59` (la fila «Relevo obligatorio») y, en §5, «PostToolUse en todas las herramientas: `vigilar-contexto.ts` (relevo)» y «Stop: `anotar-parada.ts`», buscadas con `git grep -n "nunca bloquea\|(relevo)$" -- docs/plan.md` y nunca con el plan entero; `scripts/arnes/comun/relevo.ts:131-141`; `.claude/hooks/anotar-parada.ts:55-67`; `scripts/arnes/comun/registro-stop.ts:43-50` y `:117`.

## Por qué

- **El relevo es frecuente.** Del 22-10 al 11-12-2026, el registro de paradas de la carpeta principal (`.claude/registro-stop.jsonl`) anota 206 relevos en 551 conversaciones.
- **La conversación nueva no se fía de la nota.** En los registros `stream-json` de las sesiones del orquestador del 11-12-2026, los 12 relevos tenían nota, y la nota tenía rangos. Aun así, antes de su primera edición, la conversación nueva:
  - volvió a mirar git y el PR (hasta 27 llamadas);
  - volvió a pasar `make` (hasta 10 llamadas);
  - leyó ficheros que la nota no nombraba.
- **Lo que cuesta y lo que ahorra.** Arrancar tras un relevo costó unos 28 M de tokens leídos, de los 134 M del día. Trabajar después con el contexto pequeño ahorró unos 14 M.
- **Una nota buena marca la diferencia.** El tercer relevo de `arnes-orquestador` arrancó en 2 llamadas y siguió 143 más; el de `specs-movil` necesitó 45 llamadas para arrancar.

## Decisiones del dueño (12-12-2026)

1. **Tres medidas en tres tickets.** Este ticket hace la nota y el hook. `arnes-relevo-programa` hace que el orquestador pase la nota a la conversación nueva. `arnes-tickets-grandes` hace el aviso de tamaño. Ninguno pasa de 10 rutas en `toca`, el límite de `arnes-tickets-grandes`.
2. **La nota dice el estado comprobado y lo que no hace falta releer, y la conversación nueva se fía de ella.** Es lo que faltaba el 11-12-2026: la nota estaba, pero la conversación nueva lo volvía a comprobar todo.
3. **El hook Stop bloquea una sola vez.** Esto cambia la decisión de §5 de que `anotar-parada.ts` «nunca bloquea» (`docs/plan.md:427`). Con la nota incompleta, el primer `[RELEVO]` se rechaza diciendo lo que falta, y el segundo se acepta y se anota. Más vueltas acercarían la conversación a la compactación automática de los 167 k, que es justo lo que el relevo evita (§5).
4. **Qué comprueba el hook.** Los siete apartados, al menos un rango `fichero:líneas` en «Leer primero» y que el commit de «Estado comprobado» exista. Si solo mirara los títulos, pasaría una nota vacía.
5. **Va después de `arnes-movil`.** Se mantiene el orden del dueño: el orquestador, el móvil y después esto. Los tres tickets van uno detrás de otro porque los tres tocan `docs/plan.md`. Este va primero porque es el que ahorra en cada relevo.
