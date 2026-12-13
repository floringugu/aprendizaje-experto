---
fase: impl
area: ARNES
depende: [arnes-relevo-programa]
toca: [scripts/arnes/comun/estado-tickets.ts, scripts/arnes/comun/tickets.ts, scripts/arnes/tickets.ts, scripts/arnes/comun/tablero.ts, tests/arnes/tickets.test.ts, tests/arnes/tickets-grandes.test.ts, tests/arnes/tickets-de-prueba.ts, docs/plan.md, docs/tickets/arnes-tickets-grandes.md]
estado: hecho
---
# `make tickets` y `npm run tickets` avisan de los tickets con más de 10 rutas en `toca`

**Qué:** un ticket abierto con más de 10 entradas en `toca` sale marcado como «grande»; una carpeta o un patrón cuentan como una entrada. Sale en `make tickets`, junto a su estado, como los solapes (`scripts/arnes/comun/estado-tickets.ts:168-175`), y en `npm run tickets` (`scripts/arnes/tickets.ts:22`). El aviso lleva el dato: más de la mitad de los tickets de ese tamaño acabaron en relevo (registro del 22-10 al 11-12-2026). Es solo un aviso: ni `npm run tickets` ni la CI fallan por él. Los tickets hechos o descartados no se avisan. El límite es una constante con el dato en su comentario. No va en `config/parametros/`, que es para los parámetros del producto.

**Hecho cuando:** `tests/arnes/tickets-grandes.test.ts` comprueba cuatro cosas: un ticket abierto con 11 rutas sale como grande; uno con 10, no; uno hecho con 11 no se avisa; y `npm run tickets` sale con 0 aunque haya un ticket grande. Además, `docs/plan.md` lo dice en §6, «Tickets», y `make check` da verde.

**Leer primero:** `scripts/arnes/tickets.ts:22-50`; `scripts/arnes/comun/estado-tickets.ts:140-175`; `avisoDeTicketGrande` al final de `scripts/arnes/comun/tickets.ts`; `tests/arnes/tickets-grandes.test.ts` y sus tickets de prueba, en `tests/arnes/tickets-de-prueba.ts`; en `docs/plan.md`, §6, «Tickets», buscada con `git grep -n "«Tickets»" -- docs/plan.md` y nunca con el plan entero.

## Por qué

Del 22-10 al 11-12-2026, el registro de paradas de la carpeta principal (`.claude/registro-stop.jsonl`) anota 206 relevos en 551 conversaciones. Cruzado con el `toca` de cada ticket, el tamaño predice el relevo:

| Rutas en `toca` | Tickets | Acabaron en relevo |
|---|---|---|
| 1–5 | 72 | 12 % |
| 6–10 | 44 | 36 % |
| 11–15 | 24 | 54 % |
| 16–25 | 30 | 73 % |
| 26 o más | 8 | 62 % |

## Decisiones del dueño (12-12-2026)

1. **Es un aviso, no un bloqueo.** El dueño decide al diseñar. Un bloqueo podría parar sin motivo un ticket que toca pocas carpetas con muchos ficheros.
2. **El límite es de más de 10 rutas.** Por encima, más de la mitad de los tickets acaban en relevo. Dividir también cuesta: es otra conversación que arranca de cero, otro PR y otra CI. Con un límite de 5 habría que dividir la franja de 6 a 10 rutas, y ahí dos de cada tres tickets no necesitaron relevo.
3. **`/grill-tickets` propone dividir al diseñar.** Ese skill es del orquestador, está fuera del repositorio y lo dice desde el 12-12-2026.
4. **Es el último de los tres**, después de `arnes-relevo-programa`, porque es el que menos ahorra. Los tres tocan `docs/plan.md`.
