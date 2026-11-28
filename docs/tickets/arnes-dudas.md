---
fase: impl
area: ARNES
depende: [arnes-lista-blanca]
toca: [docs/tickets/_plantilla.md, scripts/arnes/comun/tickets.ts, scripts/arnes/tickets.ts, scripts/arnes/comun/tablero.ts, scripts/arnes/comun/estado-tickets.ts, tests/arnes/tickets.test.ts, tests/arnes/dudas.test.ts, tests/arnes/tablero.test.ts, tests/arnes/tickets-de-prueba.ts, CLAUDE.md, docs/plan.md]
estado: hecho
---
# Una duda va al ticket y no para el carril, y `make tickets` enseña las que no tienen respuesta

**Qué:** paso 3c del rediseño del arnés (decisiones Q9, Q27 y Q30). Tres cambios. (1) La plantilla de ticket gana una sección «## Dudas»: cada duda con su pregunta, sus opciones y una línea «Respuesta:», que sigue pendiente hasta que el dueño responde. (2) `make tickets` y `make tablero` marcan los tickets con dudas sin responder y las enseñan al lado del ticket, sin comando nuevo. (3) La regla va a `CLAUDE.md`: un carril que se topa con una duda la escribe en su ticket y sigue con lo que no depende de ella, o termina. El carril que retoma un ticket pregunta lo primero sus dudas sin responder con AskUserQuestion y escribe la respuesta en el ticket, en su PR. La tanda diaria de dudas consiste en abrir juntos esos carriles.

**Hecho cuando:** un ticket con una duda sin responder sale marcado en `make tickets` y `make tablero`, con la pregunta; uno con la duda respondida no sale marcado; hay tests en `tests/arnes/`; la plantilla, `CLAUDE.md` y el plan §6 lo dicen; `make check` da verde.

**Leer primero:** el primer ticket con dudas, `docs/tickets/arnes-area.md` («## Dudas», con su formato), que este PR ajusta si cambia el formato; `scripts/arnes/comun/tickets.ts` (lectura del ticket); `scripts/arnes/tickets.ts`; `scripts/arnes/comun/tablero.ts`; `CLAUDE.md`, las menciones de `[DECISIÓN PENDIENTE]`.

## Por qué

- Auditoría del 28-11-2026: 89 de 215 sesiones pararon con una decisión (`[DECISIÓN PENDIENTE]`) y 99 acabaron en relevo. Cada parada deja el carril quieto hasta que el dueño responde, y la pregunta queda en el transcript, no en el ticket.
