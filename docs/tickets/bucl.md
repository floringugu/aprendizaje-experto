---
fase: impl
area: BUCL
depende: [PANT, bucl-pasos, ayud-ajuste]
toca: [src/aplicacion/bucl/, src/dominio/bucl/, src/aplicacion/comun/estado-partes.ts, src/aplicacion/comun/persistencia.ts, tests/unidad/aplicacion/bucl/, tests/unidad/dominio/bucl/, tests/unidad/aplicacion/comun/persistencia*.test.ts, config/en-rojo/BUCL-*, docs/tickets/bucl.md, docs/deuda-diseno.md]
estado: abierto
---
# BUCL: la lógica del bucle semanal, sin sus pantallas ni la calibración

**Qué:** estrechado el 06-12-2026 (tabla «Cómo se dividió» abajo). Implementa `abrirSesion`, `ejecutarBucle` y `terminarBucle`, hoy `sinImplementar` (`src/aplicacion/bucl/casos-de-bucle.ts:6-11`); `abrirTarjeta` (CALI-5.6) queda para `bucl-cierre`. Usa los tipos de `src/aplicacion/bucl/bucle.ts`. Cuándo se ejecuta el bucle (BUCL-1): en la primera sesión tras la periodicidad, sin acumular atrasos, contando desde el diagnóstico. Sus cinco pasos en orden (BUCL-2). El quinto paso con la intención «si X, entonces Y» y el recordatorio del sueño (BUCL-3). El bucle va antes de la práctica de esa sesión. Si la persona lo deja a medias, la sesión siguiente sigue en el paso en que iba, así que el paso en curso se guarda en `progreso.json`. El estado del bucle es una parte nueva, `src/aplicacion/bucl/estado-bucle.ts`, con su línea en `src/aplicacion/comun/estado-partes.ts`. El paso 3 ajusta los pasos retirados de cada objetivo con `ajustarPasosRetirados` (`src/dominio/ayud/ajuste.ts`, de `ayud-ajuste`), una vez por objetivo y con todas las respuestas de la semana, y los guarda con `estado.ayuda.fijar`. El paso 2 deja la calibración vacía (`hayRespuestas` y nada más): sus cálculos los escribe `cali-reglas` y los conecta `bucl-cierre`. Antes de escribir el código, escribe en este ticket una sección «## Diseño» con la interfaz elegida y otra radicalmente distinta que descartas, con su motivo (plan §0, «Diseño de módulos»).

**Hecho cuando:** pasan 13 de los 15 escenarios de BUCL: BUCL-1.1 a 1.4, 2.1 a 2.4, 2.7 y 3.1 a 3.4 (`npx cucumber-js --profile area --tags '@BUCL-1.1 or …'`), y sus 13 ficheros de `config/en-rojo/` están borrados. BUCL-2.6, que necesita la calibración, sigue fallando hasta `bucl-cierre`. BUCL-2.5 sale del rojo con un ticket aparte de fase aceptación, porque el soporte abre la práctica sin objetivo (`tests/aceptacion/soporte/calibracion.ts:221`) y RECU exige uno (`src/aplicacion/recu/practica.ts:50`). Los ficheros `config/en-rojo/BUCL-2.5` y `config/en-rojo/BUCL-2.6` se quedan. Además, la sección «## Diseño» está escrita y `make check` da verde.

**Leer primero:** `features/bucle.feature`; `tests/aceptacion/pasos/bucle.ts`; `tests/aceptacion/soporte/acciones.ts` (`ejecutarBucleSemanal` y `cerrarBucleSemanal`, desde la línea 240); `src/aplicacion/bucl/bucle.ts`; `src/aplicacion/comun/estado.ts` y `estado-partes.ts` (cómo se añade una parte del estado); `src/aplicacion/comun/persistencia.ts:120-135` y `:260-300` (qué se guarda); `src/dominio/ayud/ajuste.ts` y la sección «## Diseño» de `docs/tickets/ayud-ajuste.md`.

## Por qué

`bucl` era grueso: su «Qué» pedía dividirlo en la primera conversación (plan §6, «Tickets»). Se dividió con el dueño el 06-12-2026 para que la lógica, los cálculos de la calibración y las pantallas tengan carriles con `toca` disjuntos, y para que las pantallas salgan de una maqueta aprobada antes de escribirlas. Doce escenarios de AYUD esperan a este bucle (`docs/tickets/ayud-cierre.md`), y CALI también (`docs/tickets/cali.md`).

## Cómo se dividió (06-12-2026)

| Ticket | Qué hace | Espera además a |
|---|---|---|
| `bucl` (este) | La lógica del bucle: cuándo sale, los cinco pasos, la intención, el sueño y seguir donde iba. 13 escenarios | `ayud-ajuste` |
| `cali-reglas` | Los cálculos de la calibración (CALI-2, 4, 5 y 6) como funciones puras de `src/dominio/cali/` | nada (área CALI) |
| `bucl-pantallas` | Las pantallas del bucle, un paso por ficha, sobre las fichas de AYUD | `bucl`, `ayud-pantallas` y la maqueta aprobada |
| `bucl-cierre` | Conecta el paso 2 con `cali-reglas` (BUCL-2.6), escribe `docs/areas/BUCL.md` y cierra el área | `bucl`, `cali-reglas` y `bucl-pantallas` |

`bucl` y `cali-reglas` pueden tener carril a la vez. `bucl-pantallas` va después de `bucl` y de `ayud-pantallas`, y `bucl-cierre`, el último.

## Decisiones del dueño (06-12-2026)

1. **CALI calcula y el bucle enseña.** Los cálculos de la calibración son de CALI (`cali-reglas`). El bucle los llama en el paso 2, y eso se conecta en `bucl-cierre`.
2. **El bucle va antes de la práctica, y sigue donde iba.** Si la persona lo deja a medias, la sesión siguiente vuelve al paso en que lo dejó, no al primero.
3. **Las pantallas salen de una maqueta.** El orquestador hace la maqueta del bucle (cinco pasos, una ficha por paso, al estilo de la de AYUD), y `bucl-pantallas` no empieza hasta que el dueño la aprueba.
4. **Cuatro tickets**, como dice la tabla.

## Diseño

**Interfaz elegida: un solo bucle con estado propio, y la pantalla lo recorre con cuatro casos.** El bucle es una parte del estado (`estado.bucle`, `src/aplicacion/bucl/estado-bucle.ts`) que sabe cuándo empezó el último, hasta qué intento llegaba su semana, en qué paso va y qué intención dejó. La lógica pura (cuándo toca, el acierto de la semana, el orden de los pasos) está en `src/dominio/bucl/`, sin estado ni parámetros; el orden de las operaciones lo lleva `casos-de-bucle.ts`.

```ts
interface CasosDeBucle {
  abrirSesion(p): Resultado<AperturaSesion>;  // { bucles, proximoBucle, bucleEnCurso }: si toca, empieza el bucle
  ejecutarBucle(p): Resultado<ResultadoBucle>; // empieza uno si no hay ninguno en curso; si lo hay, lo vuelve a presentar. Trae pasoActual
  avanzarPaso(p): Resultado<ClavePaso>;        // NUEVO: la persona acaba el paso en curso; el siguiente queda guardado
  terminarBucle(p): Resultado<null>;           // exige una intención (nueva o confirmar la anterior)
  abrirTarjeta(p): …;                          // de bucl-cierre
}
```

- **Cuándo toca.** La cuenta parte del inicio del último bucle o, si no hay ninguno, del fin del diagnóstico (el primer cambio de fase que sale de `diagnostico`); sin ninguno de los dos, nunca toca. Toca con `ahora ≥ base + periodicidad_bucle_dias`. Al empezar, la base pasa a ser `ahora`: así no se acumulan atrasos (BUCL-1.2) y `proximoBucle = ahora + periodicidad`. Un bucle sin terminar que ya toca de nuevo se sustituye por uno nuevo, desde el paso 1: el atraso no se acumula tampoco.
- **«La semana» son los intentos desde el bucle anterior**, no los últimos 7 días: se guarda el número de intentos registrados al empezar cada bucle (`respuestas.intentos` solo crece, así que ese número es un corte exacto y no depende del reloj). En el primero cuenta desde el último intento del diagnóstico. Los intentos de la semana de un bucle en curso quedan fijados al empezar: si lo retoma otro día, el paso 1 enseña lo mismo.
- **Qué cuenta el paso 1.** Los intentos de contexto `intentoDelItem` (`QUE_HACE_CADA_CONTEXTO`): no la exploración, las prepreguntas ni los reintentos (BUCL-2.4, 2.7). Es la fracción de intentos acertados por objetivo (18 de 20 = 0,9). No pregunta nada a la persona.
- **Paso 3.** Al empezar, una vez por objetivo con ejemplos, `ajustarPasosRetirados` con todas las respuestas de la semana a sus ítems (origen `exploracion` o `prepregunta` por el contexto, `problema` si el ítem es un problema; las de un hecho no entran) y `estado.ayuda.fijar` con los que cambian. Los `ajustes` (antes y después) se guardan con el bucle: retomarlo no los repite.
- **Paso 4.** Cada vez que se presenta el bucle, las tarjetas de FSRS de los repasos programados se recalculan con `retencion_objetivo_fsrs` (solo si `planificador_algoritmo.principal` es `fsrs`: SM-2 no depende de la configuración). `cantidad` es lo que devuelve `consultarRepasos` con fecha hasta `ahora + periodicidad_bucle_dias`, incluido.
- **Paso 2** deja `hayRespuestas` (hay algún intento de la semana con confianza) y las listas vacías hasta `bucl-cierre`.
- **Seguir donde iba.** `estado.bucle` guarda el paso en curso en `progreso.json`. `abrirSesion` dice con `bucleEnCurso` si hay un bucle sin terminar (nuevo o de una sesión anterior); `bucles` cuenta solo los que empieza esa llamada, y nunca más de uno. Que la pantalla muestre el bucle antes de la práctica es cosa de `bucl-pantallas`: este ticket no cambia las sesiones.
- **Terminar.** Rechaza sin bucle en curso, sin intención, con un texto en blanco y con `confirmar_anterior` sin intención anterior. La forma «si X, entonces Y» se pide en pantalla pero no se comprueba en el texto (los ejemplos de la spec no llevan «entonces»). La intención no toca otra parte del estado (BUCL-3.4).

**Alternativa descartada: un caso de uso por paso.** `verResultados`, `verCalibracion`, `ajustarAyuda`, `verRepasos` y `revisarPlan`, cada uno sin estado compartido y la pantalla llamándolos en orden. Cada paso sería más simple de probar, pero (1) el orden de los pasos, que es la regla BUCL-2.1, pasaría a la pantalla, que puede saltarse uno; (2) «seguir donde iba» no tendría dueño: habría que saber qué pasos se han llamado y los pasos 3 y 4 cambian el estado, así que repetirlos al retomar duplicaría el ajuste; (3) `ResultadoBucle` y los escenarios de BUCL ya piden los cinco pasos de una vez (`pasos` en orden). Con la interfaz elegida, la pantalla solo pregunta «¿hay bucle?», lo presenta y avanza, y todo lo que pasa a la vez (empezar, ajustar, guardar el corte) está en un sitio.

**Alternativa menor descartada: «la semana» como los últimos N días.** Perdería los intentos de una persona que falta tres semanas, y dependería de que el reloj de cada intento y el del bucle coincidan; el corte por número de intentos no.
