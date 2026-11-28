---
fase: impl
area: PLAN
depende: [noche-lote]
toca: [scripts/arnes/despachador.ts, scripts/arnes/comun/despachador.ts, scripts/arnes/comun/diario-noche.ts, scripts/arnes/manana.ts, tests/arnes/, Makefile, CLAUDE.md, docs/plan.md]
estado: descartado
---
# El Despachador lleva hasta tres carriles a la vez

**Qué:** el Despachador lleva hoy un solo carril a la vez (plan §6, «Noche desatendida», «Lo acordado»). El dueño decidió el 15-11-2026 que lleve hasta tres. Cambia una decisión del 13-11-2026, así que el plan §6 tiene que decirlo con su fecha. Es un cambio del arnés: el área PLAN solo le da nombre a la rama.

**Hecho cuando:** una pasada real del Despachador lleva tres tickets a la vez, cada uno en su carril, y `make manana` los resume sin mezclar sus sesiones; dos tickets cuyo `toca` se solapa no corren a la vez, con un test; el número de carriles se puede bajar a uno al lanzarlo; el plan §6 y §11 dicen lo construido y sus límites, y `make check` da verde.

**Leer primero:** `docs/plan.md` §6, «Noche desatendida», «Lo acordado» y «Lo construido en el paso 2» y «en el paso 3» (búscalos con Grep); `scripts/arnes/despachador.ts` (`despachar`, `siguienteTicket`); `scripts/arnes/comun/despachador.ts` (`elegirTicket`, `queHacer`); `scripts/arnes/comun/estado-tickets.ts` (los solapes de `toca`); `scripts/arnes/comun/diario-noche.ts`.

## Dato

- La reproducción de los registros (36 carriles, 38 PR) da las mismas noches con un carril que con tres: 5 con lote. Por eso el 13-11-2026 se acordó uno. Con tres no se ganan noches según ese dato; se gana tiempo dentro de la noche. Es una petición del dueño.
- La ganancia esperada con los tickets de hoy es poca (medición del 15-11-2026): de los 10 tickets impl de producto abiertos, 29 de sus 45 pares se solapan en `toca`, así que pocas veces hay tres que puedan correr juntos. Las rutas que más se repiten: `src/aplicacion/aplicacion.ts` (7 tickets), `src/interfaz/` (7), `src/aplicacion/sesiones.ts` (5) y `respuestas.ts` (3). Dos matices: los tickets de área son gruesos y provisionales, y al dividirlos el solape baja; y las dependencias limitan más que el solape. Las dos primeras rutas son deuda que se puede pagar (tickets `deuda-casos-por-area` y `pant`, «Una pantalla por fichero»). `sesiones.ts`, `respuestas.ts` y `practica.ts` son acoplamiento real entre AYUD e INTE, y no se quita factorizando.

## Por resolver

- **Qué tickets corren juntos.** `elegirTicket` devuelve uno. Con tres, no puede dar dos cuyo `toca` se solape, ni uno que dependa de otro que está en marcha.
- **El límite de uso es uno para los tres.** Las reglas 2 y 3 de `queHacer` terminan la noche o esperan al reinicio: hay que decidir qué pasa con las otras dos sesiones.
- **El lote.** Los tres PR van a la misma rama `lote/N`, con rebase y sin exigir la rama al día. Un PR que choca con otro recién fusionado se queda sin poder fusionarse: va a la cola con ese motivo.
- **`make check` en paralelo.** Tres carriles pasan a la vez la comprobación del push en el mismo portátil. Medir cuánto tarda y la temperatura; con batería, el gasto se multiplica (paso 4, `noche-usuario-y-tapa`).
- **El diario y `make manana`.** Las anotaciones de los tres tickets se intercalan en `diario.jsonl`.

## Descartado (28-11-2026)

Decisión Q19 del rediseño del arnés: la noche queda parada hasta el paso 5. `arnes-quitar-lote` borra `lote/N`, y `make despachar` se niega mientras tanto. Después del paso 5, un ticket nuevo rehace la noche desde `main`, con datos, y puede recuperar lo que sirva de este.
