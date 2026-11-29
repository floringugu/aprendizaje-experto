---
fase: impl
area: PLAN
depende: [MAST, plan-pasos]
toca: [package.json, package-lock.json, src/infraestructura/, tests/unidad/planificador-fsrs.test.ts]
estado: hecho
---
# El adaptador de `ts-fsrs` 5.4.2 implementa `PlanificadorFsrs`

**Qué:** instala `ts-fsrs` 5.4.2, fijada exacta (sin `^`), y escribe `src/infraestructura/planificador-fsrs.ts`, que implementa el puerto `PlanificadorFsrs` (`src/aplicacion/puertos.ts:18-43`) con sus tests unitarios contra la librería de verdad. Es la parte 3 del «Reparto en tickets» de `docs/areas/PLAN.md`, con las decisiones del dueño del 29-11-2026. No depende de `plan-deuda` ni de `plan-dominio` y puede ir a la vez. Nadie lo conecta todavía: lo hará PANT en `src/interfaz/servidor.ts`.

**Hecho cuando:** `package.json` lleva `"ts-fsrs": "5.4.2"` y `package-lock.json` está al día; `programar` y `recalcular` pasan sus tests unitarios con la librería de verdad, también el viaje de ida y vuelta de la tarjeta por `JSON.stringify`; `knip` no marca el fichero, y `make check` da verde. El PR espera el visto bueno del dueño, porque `package.json` y `package-lock.json` tienen dueño en CODEOWNERS: sin fusión automática.

**Leer primero:** `docs/areas/PLAN.md`, «El adaptador de `ts-fsrs`» y «Decisiones», 1 (`git grep -n "^### " -- docs/areas/PLAN.md`); `src/aplicacion/puertos.ts:14-43`; la aprobación de FSRS en el plan §0 (`docs/plan.md:29` y `:40`).

## Por qué

PLAN-1 necesita FSRS detrás de un puerto (plan §0 y §14, decisión 13: `ts-fsrs` en `src/infraestructura`). En los escenarios lo implementa un doble (`tests/aceptacion/soporte/planificador.ts`), así que el adaptador de verdad solo lo prueban sus tests unitarios. La versión, las opciones y la forma de la tarjeta son decisiones de PLAN, y por eso lo escribe esta área.

## Las decisiones del dueño (29-11-2026)

- **La versión:** la 5.4.2, fijada exacta. Es MIT, no tiene dependencias, pide `node >=20` y pesa 13,4 kB con gzip sin minificar. La 6.0.x trae `@open-spaced-repetition/srs-kit` y pesa unos 37 kB, así que rompía dos condiciones de la aprobación. Pasar a la 6 más adelante sería otro ticket.
- **Las opciones:** `fsrs({ request_retention, enable_short_term: false, enable_fuzz: false })`. Sin pasos de aprendizaje de 1 y 10 minutos, porque al planificador solo llega el primer intento de cada sesión, y sin fuzz, para que la fecha sea determinista.
- **Sin mutación:** Stryker solo muta `src/dominio` y `src/aplicacion`, así que no se toca `stryker.config.json`, que tiene dueño.

## Detalle

- **Instalar:** `npm install --save-exact ts-fsrs@5.4.2`. Antes, mira que la versión publicada sigue siendo MIT y sin dependencias (`npm view ts-fsrs@5.4.2 license dependencies`).
- **`programar`** parte de `createEmptyCard(ahora)` si la tarjeta es `undefined` y, si no, de la tarjeta guardada. Llama a `next(tarjeta, ahora, Rating.Again | Rating.Good)` con la calificación del puerto y devuelve la tarjeta nueva y su `due`. Con `Hard` o `Easy`, que la aplicación nunca envía (PLAN-1.2), usa su `Rating`.
- **`recalcular`,** para el paso 4 del bucle (BUCL), devuelve `last_review` más `next_interval(stability)` con la retención nueva («El adaptador de `ts-fsrs`», en `docs/areas/PLAN.md`).
- **La tarjeta, lista para JSON.** El adaptador la devuelve con las fechas en texto y la acepta igual de vuelta, para que PANT la guarde en `progreso.json` (`docs/areas/PANT.md:36-43`). Su test lo comprueba con un viaje de ida y vuelta por `JSON.stringify`.
- **`knip`:** el «Mecanismo» comprobó que no marca un fichero de `src/infraestructura/` que solo importa un test. Si con este sí lo marca, para con una duda en este ticket: el arreglo tocaría la configuración de `knip`, que tiene dueño.
- **Al terminar:** `git push`, `gh pr create --fill` y `gh pr checks --watch`, sin `gh pr merge --auto`. Dale al dueño el bloque `sh` con `gh pr merge <n> --rebase --admin`, la actualización de la carpeta principal y `npm ci`, porque el PR cambia `package-lock.json` (`CLAUDE.md`, «Comandos para el dueño»).

## Interfaces descartadas

Se apunta aquí la otra interfaz que se esbozó para `src/infraestructura/planificador-fsrs.ts` y por qué se descartó (plan §16, etapa 4). `plan` la pasa a `docs/areas/PLAN.md` al cerrar el área.

- **Una clase `PlanificadorFsrsDeTsFsrs` con la retención en el constructor y un solo `fsrs(...)` reutilizado.** Descartada: el puerto trae `retencionObjetivo` en cada llamada y la aplicación lee los parámetros en cada evaluación (`src/aplicacion/puertos.ts:8-12`), así que la retención puede cambiar entre dos llamadas, y una instancia fija habría que reconstruirla igual. Crear `fsrs(...)` en cada llamada cuesta unos pocos cálculos y deja el adaptador sin estado: `crearPlanificadorFsrs()` devuelve las dos funciones tal cual.
- **Deuda para el cierre del área.** `recalcularConFsrs` lee `entrada.tarjeta as TarjetaFsrsJson` sin comprobarla, y `programarConFsrs` la pasa a la librería con otro `as` (allí valida la librería). Un valor guardado que no tenga la forma de `TarjetaFsrsJson` daría un `NaN` o un error poco claro en `recalcular`. Hoy la guarda y la lee la misma aplicación, así que no se ha añadido una validación; `plan` decide al cerrar si pasa a `D-PLAN-n`.

## Dudas

**¿Quién instala `ts-fsrs` 5.4.2, si el hook niega la instalación con npm en un carril?** Respuesta (dueño, 2026-11-29): la instaló el dueño desde su terminal, dentro del carril.
- **Hallazgo.** Instalarla con `--save-exact` en este carril lo niega el hook: «Las dependencias las cambia el dueño: los carriles comparten el node_modules de la carpeta principal». `node_modules` de este carril es un enlace a `/home/florin/aprendizaje-experto/node_modules`. Sin la librería no se pueden comprobar ni los tipos ni los tests del adaptador, así que el carril no ha escrito nada de `src/infraestructura/`. `npm view ts-fsrs@5.4.2 license dependencies` da `MIT` y ninguna dependencia, como dice el ticket.
- **Propuesta (recomendada).** El dueño la instala desde su terminal, dentro de este carril (los hooks solo frenan a Claude): cambia `package.json` y `package-lock.json` del carril y deja la librería en el `node_modules` compartido. Después se retoma el ticket y se escriben el adaptador y sus tests.
- **Alternativa.** Instalarla en la carpeta principal: no sirve, porque allí no hay rama para el PR y el `package.json` de este carril no cambiaría.
