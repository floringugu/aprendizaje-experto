---
fase: aceptacion
area: RECU
depende: [recu-preguntas-abiertas]
toca: [tests/aceptacion/pasos/preguntas-abiertas.ts, config/en-rojo/RECU-7.1, config/en-rojo/RECU-7.2, docs/tickets/recu-pasos-abiertas-argumentos.md]
estado: abierto
---
# RECU: los dos pasos de RECU-7.1 y RECU-7.2 reciben los argumentos de {falta}

**Qué:** dos pasos de `tests/aceptacion/pasos/preguntas-abiertas.ts` declaran su función sin argumentos, aunque el tipo `{falta}` (`tests/aceptacion/soporte/tipos-de-parametro.ts:193`) les pasa uno o dos, y cucumber los rechaza antes de llegar a la aplicación. Son el de la línea 73, «no ve {falta}, ni {falta} de referencia, ni la corrección…», y el de la 94, «la aplicación no acepta {falta}». Añádeles los parámetros que no usan (`_falta: string`) sin cambiar lo que comprueban, y saca `config/en-rojo/RECU-7.1` y `RECU-7.2`.

**Hecho cuando:** los 16 escenarios de `npx cucumber-js --profile area --tags @RECU-7` pasan; los dos ficheros de `config/en-rojo/` ya no están; `make check-aceptacion` y `make check` dan verde; y el PR está fusionado.

**Leer primero:** `tests/aceptacion/pasos/preguntas-abiertas.ts:70-100`; `tests/aceptacion/soporte/tipos-de-parametro.ts:185-200`; la duda «¿Quién arregla los dos pasos de RECU-7.1 y RECU-7.2…?» de `docs/tickets/recu-preguntas-abiertas.md`.

## Por qué

Con la implementación de `recu-preguntas-abiertas`, 13 de los 16 escenarios de `@RECU-7` pasan. Los otros 3, RECU-7.1 y los dos ejemplos de RECU-7.2, caen con «function has 0 arguments, should have 2», y la fase impl no toca `tests/aceptacion/`.

## Decisiones del dueño (07-12-2026)

1. **Un ticket de aceptación aparte.** `recu-preguntas-abiertas` se cierra como hecho con esos dos escenarios en rojo, y este los saca. La respuesta del dueño a su duda está en `docs/tickets/recu-preguntas-abiertas.md`.
