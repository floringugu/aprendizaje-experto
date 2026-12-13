---
fase: aceptacion
area: MOVI
depende: [movil-pasos-deuda, cali-acept-tarjetas]
toca: [tests/aceptacion/pasos/, tests/aceptacion/soporte/, src/aplicacion/movil/rutas.ts, docs/deuda-diseno.md, docs/tickets/deuda-hora-escenarios.md]
estado: abierto
---
# Los escenarios de todas las áreas responden a la misma hora con un solo nombre (deuda D-MOVI-10)

**Qué:** pagar D-MOVI-10 de `docs/deuda-diseno.md`. La hora a la que responden los escenarios, `'09:00:00'`, está declarada con trece nombres en `tests/aceptacion/pasos/` y `tests/aceptacion/soporte/`, cuatro de ellos de MOVI; pasa a ser una sola `HORA_DE_LOS_ESCENARIOS` en `tests/aceptacion/soporte/reloj.ts`. La persona `0` del móvil (`tests/aceptacion/pasos/movil-avisos.ts:16,54,279`) pasa a `PERSONA_DEL_MOVIL` en `tests/aceptacion/soporte/escenario-movil.ts`. `UID_DEL_DUENO` sale de `src/aplicacion/movil/rutas.ts` a `tests/aceptacion/soporte/`, porque solo lo usan las pruebas; si para entonces lo usa algo de `src/`, se queda donde está y el PR lo dice. Solo refactoriza las pruebas: ningún escenario cambia de estado.

**Hecho cuando:** los trece nombres de `'09:00:00'` son ya `HORA_DE_LOS_ESCENARIOS`; D-MOVI-10 sale de la tabla de `docs/deuda-diseno.md`; los escenarios de todas las áreas siguen como estaban, los verdes en verde y los de `config/en-rojo/` allí; y la comprobación de la fase aceptacion da verde.

**Leer primero:** la fila D-MOVI-10 de `docs/deuda-diseno.md` (`git grep -n "D-MOVI-10" -- docs/deuda-diseno.md`); `tests/aceptacion/soporte/reloj.ts`; `git grep -n "'09:00:00'" -- tests/aceptacion/` para encontrar los trece nombres; `tests/aceptacion/pasos/movil-avisos.ts:16,54,279`; y `git grep -n UID_DEL_DUENO`.

## Por qué

La revisión de `movil-pasos` (PR #353, 13-12-2026) contó trece nombres para la misma hora, `'09:00:00'`, en los pasos de todas las áreas. De las once partidas que dejó, es la única grande y la única que toca los pasos de todas las áreas.

## Decisiones del dueño (13-12-2026)

Entrevista del orquestador con `/grill-tickets`, tras la revisión de `movil-pasos`; el reparto de las once partidas está en la decisión 1 de `docs/tickets/movil-contrato-deuda.md`.

1. **Ticket propio y sin prisa.** Toca `tests/aceptacion/pasos/` y `tests/aceptacion/soporte/` enteros, así que se solapa con cualquier carril de aceptación, y `src/aplicacion/movil/rutas.ts` con `movil-servidor`. Espera a `movil-pasos-deuda` y a `cali-acept-tarjetas`, que tocan esos ficheros, y `make tickets` lo deja bloqueado mientras haya otro carril abierto en ellos. No retrasa la app del móvil.
2. **Fase aceptacion y área MOVI**, donde se anotó la partida.
3. **Sonnet.**
