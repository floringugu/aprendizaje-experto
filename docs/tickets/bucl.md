---
fase: impl
area: BUCL
depende: [PANT, bucl-pasos, ayud-ajuste]
toca: [src/aplicacion/bucl/, src/dominio/bucl/, src/aplicacion/comun/estado-partes.ts, src/aplicacion/comun/persistencia.ts, tests/unidad/aplicacion/bucl/, tests/unidad/dominio/bucl/, tests/unidad/aplicacion/comun/persistencia*.test.ts, config/en-rojo/BUCL-*, docs/tickets/bucl.md, docs/deuda-diseno.md]
estado: abierto
---
# BUCL: la lógica del bucle semanal, sin sus pantallas ni la calibración

**Qué:** estrechado el 06-12-2026 (tabla «Cómo se dividió» abajo). Implementa `abrirSesion`, `ejecutarBucle` y `terminarBucle`, hoy `sinImplementar` (`src/aplicacion/bucl/casos-de-bucle.ts:6-11`); `abrirTarjeta` (CALI-5.6) queda para `bucl-cierre`. Usa los tipos de `src/aplicacion/bucl/bucle.ts`. Cuándo se ejecuta el bucle (BUCL-1): en la primera sesión tras la periodicidad, sin acumular atrasos, contando desde el diagnóstico. Sus cinco pasos en orden (BUCL-2). El quinto paso con la intención «si X, entonces Y» y el recordatorio del sueño (BUCL-3). El bucle va antes de la práctica de esa sesión. Si la persona lo deja a medias, la sesión siguiente sigue en el paso en que iba, así que el paso en curso se guarda en `progreso.json`. El estado del bucle es una parte nueva, `src/aplicacion/bucl/estado-bucle.ts`, con su línea en `src/aplicacion/comun/estado-partes.ts`. El paso 3 ajusta los pasos retirados de cada objetivo con `ajustarPasosRetirados` (`src/dominio/ayud/ajuste.ts`, de `ayud-ajuste`), una vez por objetivo y con todas las respuestas de la semana, y los guarda con `estado.ayuda.fijar`. El paso 2 deja la calibración vacía (`hayRespuestas` y nada más): sus cálculos los escribe `cali-reglas` y los conecta `bucl-cierre`. Antes de escribir el código, escribe en este ticket una sección «## Diseño» con la interfaz elegida y otra radicalmente distinta que descartas, con su motivo (plan §0, «Diseño de módulos»).

**Hecho cuando:** pasan 14 de los 15 escenarios de BUCL: BUCL-1.1 a 1.4, 2.1 a 2.5, 2.7 y 3.1 a 3.4 (`npx cucumber-js --profile area --tags '@BUCL-1.1 or …'`), y sus 14 ficheros de `config/en-rojo/` están borrados. BUCL-2.6, que necesita la calibración, sigue fallando hasta `bucl-cierre`, con su fichero `config/en-rojo/BUCL-2.6`. Además, la sección «## Diseño» está escrita y `make check` da verde.

**Leer primero:** `features/bucle.feature`; `tests/aceptacion/pasos/bucle.ts`; `tests/aceptacion/soporte/acciones.ts` (`ejecutarBucleSemanal` y `cerrarBucleSemanal`, desde la línea 240); `src/aplicacion/bucl/bucle.ts`; `src/aplicacion/comun/estado.ts` y `estado-partes.ts` (cómo se añade una parte del estado); `src/aplicacion/comun/persistencia.ts:120-135` y `:260-300` (qué se guarda); `src/dominio/ayud/ajuste.ts` y la sección «## Diseño» de `docs/tickets/ayud-ajuste.md`.

## Por qué

`bucl` era grueso: su «Qué» pedía dividirlo en la primera conversación (plan §6, «Tickets»). Se dividió con el dueño el 06-12-2026 para que la lógica, los cálculos de la calibración y las pantallas tengan carriles con `toca` disjuntos, y para que las pantallas salgan de una maqueta aprobada antes de escribirlas. Doce escenarios de AYUD esperan a este bucle (`docs/tickets/ayud-cierre.md`), y CALI también (`docs/tickets/cali.md`).

## Cómo se dividió (06-12-2026)

| Ticket | Qué hace | Espera además a |
|---|---|---|
| `bucl` (este) | La lógica del bucle: cuándo sale, los cinco pasos, la intención, el sueño y seguir donde iba. 14 escenarios | `ayud-ajuste` |
| `cali-reglas` | Los cálculos de la calibración (CALI-2, 4, 5 y 6) como funciones puras de `src/dominio/cali/` | nada (área CALI) |
| `bucl-pantallas` | Las pantallas del bucle, un paso por ficha, sobre las fichas de AYUD | `bucl`, `ayud-pantallas` y la maqueta aprobada |
| `bucl-cierre` | Conecta el paso 2 con `cali-reglas` (BUCL-2.6), escribe `docs/areas/BUCL.md` y cierra el área | `bucl`, `cali-reglas` y `bucl-pantallas` |

`bucl` y `cali-reglas` pueden tener carril a la vez. `bucl-pantallas` va después de `bucl` y de `ayud-pantallas`, y `bucl-cierre`, el último.

## Decisiones del dueño (06-12-2026)

1. **CALI calcula y el bucle enseña.** Los cálculos de la calibración son de CALI (`cali-reglas`). El bucle los llama en el paso 2, y eso se conecta en `bucl-cierre`.
2. **El bucle va antes de la práctica, y sigue donde iba.** Si la persona lo deja a medias, la sesión siguiente vuelve al paso en que lo dejó, no al primero.
3. **Las pantallas salen de una maqueta.** El orquestador hace la maqueta del bucle (cinco pasos, una ficha por paso, al estilo de la de AYUD), y `bucl-pantallas` no empieza hasta que el dueño la aprueba.
4. **Cuatro tickets**, como dice la tabla.
