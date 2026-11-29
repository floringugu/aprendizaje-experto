# PLAN: Planificación de repasos espaciados

Archivo del área: qué se decidió al implementarla y cómo fue. Se crea en la primera conversación del área copiando esta plantilla a `docs/areas/<ÁREA>.md`, y se completa al cerrarla (docs/plan.md §16, etapa 4).

El relevo de una conversación del área no va en este fichero: va en `reports/relevo.md` de su checkout, fuera de git (docs/plan.md §5, «Relevo»).

## Mecanismo

**Aprobado por el dueño el 29-11-2026,** con la interfaz A y la recomendación de cada una de las cuatro decisiones del final («Decisiones»). Sus respuestas están en «## Dudas» de `docs/tickets/plan.md`. El trabajo se reparte en tres tickets («Reparto en tickets»), y `plan` se queda con el cierre del área.

### Lo que ya está fijado

- **El puerto** `PlanificadorFsrs` (`src/aplicacion/puertos.ts:37-43`). `programar({ tarjeta, calificacion, retencionObjetivo, ahora })` devuelve `{ tarjeta, proximoRepaso }`, y `recalcular` es para el paso 4 del bucle semanal (BUCL). La aplicación guarda la tarjeta sin interpretarla. En los escenarios lo implementa un doble que anota cada llamada (`tests/aceptacion/soporte/planificador.ts`).
- **FSRS se llama al responder.** PLAN-1.1 mira la última llamada justo después de responder, y PLAN-1.5 exige que la lista de llamadas sea solo `['Again']`. Por eso el planificador guarda estado: no puede esperar a que alguien consulte los repasos.
- **Los casos de uso** son `consultarRepasos`, `consultarHorizontes` y `elegirHorizonte` (`src/aplicacion/sesiones.ts:141-145`). Los dos últimos están hoy en `sinImplementar` (`src/aplicacion/casos-de-sesiones.ts:23-24`). El horizonte se elige para cada dominio.
- **Los parámetros:** `planificador_algoritmo` (`valor.principal`, que es `fsrs` o `sm2`), `retencion_objetivo_fsrs` (0,9) e `intervalo_repaso_por_horizonte`, una lista de `{ horizonte, horizonte_dias, fraccion_usada, … }`. `src/aplicacion/parametros.ts` solo lee números y listas de números, así que hacen falta dos lectores nuevos (D5, más abajo).

### Cómo funciona por dentro

1. **Una sola entrada: el intento corregido.** Todo intento pasa por `corregirYRegistrar` (`src/aplicacion/respuestas.ts:144`), con la confianza declarada o, si es un reintento, sin ella. Ahí, antes de tocar el estado, se calcula el repaso que deja el intento, igual que ya se calcula `sesionTrasElIntento`. Después de registrar el intento, ese repaso se guarda. Así, si falta un parámetro, el caso de uso falla sin haber registrado nada.
2. **Qué intentos programan un repaso.** Solo el primer intento de cada ítem en cada sesión (lo dice la feature), y nunca el de algo que no se repasa. Se decide por el contexto con que se registra el intento:
   - sí programan `diagnostico`, `practica`, `repaso`, `intercalado` y `retencion`;
   - no programan `reintento` (PLAN-1.5, 2.3 y 3.4), `exploracion` ni `prepregunta`, que no son intentos del ítem (MAST-1.4 a 1.7), `transferencia`, porque un reservado nunca se repasa (MAST-8.1), ni los dos contextos de los experimentos (CALI-9.6).

   Con D36 pagada antes del área (decisión 4, ticket `plan-deuda`), es una columna más de la tabla única de «qué hace cada contexto», no una cuarta tabla.
3. **Hechos con FSRS** (`principal` vale `fsrs`). La calificación es `Good` si acierta y `Again` si falla (PLAN-1.1). Nunca recibe `Hard` ni `Easy`, y la confianza no cuenta (PLAN-1.2 y 1.4). Se llama a `programar` con la tarjeta guardada del ítem (ninguna la primera vez), con la retención que diga `retencion_objetivo_fsrs` en ese momento (PLAN-1.3) y con la hora del reloj. Se guardan la tarjeta y la fecha que devuelve.
4. **Hechos con SM-2** (`principal` vale `sm2`). Es código propio y puro, en `src/dominio/planificador.ts` (plan §0). La memoria de un ítem es `{ repeticiones, intervaloDias, factor }`, y el factor empieza en 2,5. Los aciertos seguidos dan 1 día, luego 6 y luego el intervalo anterior por el factor, redondeado hacia arriba (PLAN-2.1). Un fallo vuelve a 1 día y pone las repeticiones a cero (PLAN-2.2). El siguiente repaso es la hora de la respuesta más esos días. En la escala 0-5 de SM-2, el acierto es calidad 4, que no cambia el factor, y el fallo, calidad 0, que lo baja 0,8, hasta un mínimo de 1,3 (decisión 3).
5. **Cada ítem guarda la memoria de los dos algoritmos por separado.** Si la configuración cambia de algoritmo, el siguiente intento usa la memoria del nuevo, o empieza de cero si no la tiene, y la del otro se conserva por si se vuelve a él. La fecha guardada es la del último que programó. Recalcular las fechas pendientes con la configuración nueva es cosa del paso 4 de BUCL.
6. **Problemas: «fracción × horizonte».** El siguiente repaso es la hora de la respuesta más `fraccion_usada × horizonte_dias` días, contados en milisegundos y sin redondear: 0,3 × 7 son 2 días, 2 horas y 24 minutos (PLAN-3.1). Da igual que acierte o falle (PLAN-3.3), y no se llama a FSRS ni se calcula SM-2. El horizonte es el que la persona eligió en ese dominio. Si no ha elegido ninguno, o el que eligió ya no está en la configuración, se usa el primero de `intervalo_repaso_por_horizonte` (decisión 2).
7. **Horizontes.** `consultarHorizontes` devuelve los `horizonte` de `intervalo_repaso_por_horizonte`, en su orden (PLAN-3.2). `elegirHorizonte` guarda uno de ellos y rechaza cualquier otro. Cuenta desde la siguiente respuesta: no mueve los repasos que ya estaban programados.
8. **Consultar los repasos.** `consultarRepasos` sigue dando las pruebas de retención (MAST-7) y añade un `Repaso` de clase `repaso` por cada ítem que tenga fecha, con su objetivo. Solo salen los ítems que siguen en el contenido aprobado y no son reservados: nada del borrador (PLAN-4.1) ni de lo que se quitó del contenido.
9. **La sesión de repaso no cambia.** La sesión de tipo `repaso` (`sesionDeRepaso`, `src/aplicacion/practica.ts:98`) sigue trayendo todo lo respondido, sin filtrar por fecha. Si filtrara, MAST-8.1 se quedaría sin ítems: el escenario avanza 8 días, y con el doble un acierto programa el repaso a 9. Qué toca repasar hoy lo enseña la pantalla «Hoy», que es de PANT.

### Qué se guarda y dónde

- **Una parte nueva del estado de cada dominio, `repasos`:** `src/aplicacion/estado-repasos.ts` y su línea en `estado-partes.ts`, como pide ese fichero. Guarda el horizonte elegido y, por ítem, `{ fecha, fsrs?, sm2? }`: la tarjeta de FSRS tal como la devuelve el puerto y la memoria de SM-2.
- **Vive en memoria,** como las demás partes. PANT la guardará en `progreso.json` junto a las otras (`docs/areas/PANT.md:36-43`). Para eso, el adaptador devuelve la tarjeta lista para JSON, con las fechas en texto, y la acepta igual de vuelta. Su test lo comprueba con un viaje de ida y vuelta por `JSON.stringify`.

### El adaptador de `ts-fsrs`

- **Lo escribe esta área.** `src/infraestructura/planificador-fsrs.ts` implementa `PlanificadorFsrs` (plan §0: `ts-fsrs` va en `src/infraestructura`). La versión, las opciones y la forma de la tarjeta son decisiones de PLAN, así que también lo son sus tests unitarios contra la librería de verdad. PANT solo lo conecta en `src/interfaz/servidor.ts`. Hasta entonces solo lo usan sus tests, y `knip` no lo marca: lo he comprobado con un fichero de prueba en `src/infraestructura/` que solo importaba un test.
- **Opciones:** `fsrs({ request_retention, enable_short_term: false, enable_fuzz: false })`.
  - Los pasos de aprendizaje de 1 y 10 minutos, que vienen activados por defecto, se quitan, porque al planificador solo llega el primer intento de cada sesión.
  - Tampoco hay fuzz, para que la fecha sea determinista (PANT-2.1 y los tests).
  - Las dos opciones son extrapolación del autor.
- **Las llamadas.** `programar` parte de `createEmptyCard(ahora)` la primera vez y, si no, de la tarjeta guardada. Llama a `next(tarjeta, ahora, Rating.Again | Rating.Good)` y devuelve la tarjeta nueva y su `due`. `recalcular`, para BUCL, devuelve `last_review` más `next_interval(stability)` con la retención nueva.
- **Sin mutación.** Stryker solo muta `src/dominio` y `src/aplicacion` (`stryker.config.json`). El adaptador es una traducción fina a la librería, y lo cubren sus tests. No se muta (aprobado el 29-11-2026), y así tampoco se toca `stryker.config.json`, que tiene dueño.

### Dos interfaces para el planificador

**A. Con estado: el repaso se calcula al responder y se guarda.**

```ts
/** Lo que el planificador sabe de un ítem: su próximo repaso y la memoria de cada algoritmo. */
interface RepasoDeItem {
  readonly fecha: Date;
  /** La tarjeta de FSRS, tal como la devuelve el puerto. */
  readonly fsrs?: unknown;
  readonly sm2?: MemoriaSm2;
}

/** Parte `repasos` del estado de un dominio (src/aplicacion/estado-repasos.ts). */
class RepasosDelDominio {
  get horizonte(): string | undefined;
  elegirHorizonte(horizonte: string): void;
  de(item: string): RepasoDeItem | undefined;
  programar(item: string, repaso: RepasoDeItem): void;
  get todos(): ReadonlyMap<string, RepasoDeItem>;
}

/**
 * El repaso que deja el intento, o `undefined` si su contexto no programa (reintento, reservado…).
 * Lee la configuración y, si es un hecho con FSRS, llama al puerto; no toca el estado.
 */
function repasoTrasElIntento(
  entorno: Entorno,
  situacion: Situacion,
  intento: IntentoNuevo,
  item: ItemValidado,
): RepasoDeItem | undefined;
```

`repasoTrasElIntento` va en `src/aplicacion/planificador.ts`. Lo puro va en `src/dominio/planificador.ts`: `siguienteSm2(memoria, correcta, ahora)` y `siguientePorHorizonte(ahora, fraccion, horizonteDias)`.

- *A favor:* hay una sola entrada (el intento) y un solo sitio que decide qué algoritmo usar. FSRS se llama una vez por intento, que es lo que piden PLAN-1.1 y 1.5. `consultarRepasos` solo lee. BUCL recorre `todos` para recalcular. Lo puro se prueba con datos, sin dobles.
- *En contra:* añade estado que PANT tiene que guardar. Además, un cambio de configuración no se nota en lo que ya está programado hasta el siguiente intento o hasta el paso 4 del bucle.

**B. Sin estado: los repasos se derivan del historial de intentos al consultarlos.**

```ts
/** El próximo repaso de cada ítem, recalculado desde todos los intentos registrados. */
function programarRepasos(
  intentos: readonly Intento[],
  reglas: ReglasDePlanificacion,
  fsrs: PlanificadorFsrs,
): ReadonlyMap<string, Date>;
```

- *A favor:* no hay estado nuevo, porque PANT ya guarda los intentos. Hay una sola fuente de verdad, y un cambio de configuración se nota al instante.
- *En contra:* FSRS se llamaría al consultar, no al responder. Eso rompe PLAN-1.1 y 1.5, que miran las llamadas justo después de responder, y deja sin sentido el `recalcular` del paso 4 de BUCL. Además, cada consulta repite todo el historial, y el horizonte elegido habría que guardarlo de todos modos.

**Elegida: A** (dueño, 29-11-2026). B pasa a «Interfaces descartadas y por qué».

### Reparto en tickets

Creados el 29-11-2026. `plan` se queda con el cierre del área (plan §16, etapa 4, pasos 6 a 8) y espera a los tres:

1. **`plan-deuda`:** paga D36 y retira D15 (decisión 4), en un cambio que solo refactoriza (`refactor: …`), con `make check` en verde.
2. **`plan-dominio`:** SM-2, horizontes, la parte `repasos`, `repasoTrasElIntento` y `consultarRepasos`. Las pruebas de FSRS usan el doble. Depende de `plan-deuda`, y apunta que PLAN agrava D5.
3. **`plan-adaptador`:** instala `ts-fsrs` 5.4.2 (decisión 1) y escribe `src/infraestructura/planificador-fsrs.ts` con sus tests. No depende de los otros dos y puede ir a la vez. Su PR espera el visto bueno del dueño, porque toca `package.json`.

Las interfaces descartadas de los ficheros nuevos de `src/` las apunta cada uno en su ticket, y `plan` las trae aquí al cerrar el área. Así, ninguno de los tres escribe en este fichero, y no se solapan con el carril de `plan`.

### Decisiones

Aprobadas por el dueño el 29-11-2026, todas con la recomendación.

1. **Versión de `ts-fsrs`. Aprobada: la 5.4.2, fijada exacta** (sin `^`). Como la fila del plan §0 pedía la 6.0.x, la pone al día el ticket `arnes-plan-ts-fsrs`. La aprobación del plan §0 (`docs/plan.md:40`) dice «MIT, sin dependencias, unos 7,2 kB con gzip, un solo mantenedor activo» y «la 6.0.x si lleva 2 semanas publicada y, si no, la 5.4.2». Medido el 29-11-2026 en los paquetes de npm:
   - **5.4.2** (01-09-2026): MIT y sin dependencias. Pide `node >=20`. Es un solo fichero ESM de 61 kB, 13,4 kB con gzip. Yo no lo he minificado: el «7,2 kB» de la aprobación sería con minificación. Cumple todo lo aprobado, y su API (`createEmptyCard`, `fsrs`, `next`, `Rating`) es la misma que en la 6.0.
   - **6.0.0** (28-10-2026, ya lleva más de 2 semanas) y **6.0.1** (22-11-2026, cumple 2 semanas el 06-12): siguen siendo MIT, pero ya no van sin dependencias. Traen `@open-spaced-repetition/srs-kit` (BSD-3-Clause, de la misma organización y con 3 mantenedores). Pide `node >=24`, que el proyecto cumple. Lo que carga `import 'ts-fsrs'` son 21 ficheros: 135 kB, unos 37 kB con gzip sumándolos.
   - *Contras de la 5.4.2:* es la rama anterior, y el desarrollo sigue en la 6. Pasar a la 6 más adelante sería un ticket: subir la versión y repetir los tests del adaptador.
   - *Alternativa, la 6.0.0 con `srs-kit`:* es la rama que se mantiene, pero rompe dos condiciones de la aprobación (sin dependencias y tamaño), así que necesita una aprobación nueva.
2. **Horizonte por defecto de los problemas. Aprobado: el primero de `intervalo_repaso_por_horizonte`**, que hoy es «1 semana».
   - PLAN-4.1 responde un problema sin haber elegido horizonte y pide su siguiente repaso (`tests/aceptacion/pasos/borradores-en-sesiones.ts:117-122`), así que hace falta uno por defecto.
   - Con esta opción no hay parámetro nuevo: el orden de la lista lo decide la configuración. Además, el intervalo más corto es el lado prudente: más repasos al principio.
   - El mismo valor sirve si el horizonte elegido desaparece de la configuración.
   - *Alternativa, un parámetro `horizonte_por_defecto`:* es más explícito, pero `config/parametros/` es de specs. Pediría un ticket specs, y PLAN esperaría a que se fusionara.
   - *Descartada, no programar los problemas hasta que la persona elija:* PLAN-4.1 fallaría, y habría que cambiar el escenario.
3. **SM-2 con solo acierto y fallo. Aprobado: leer juntos los pasos 5 y 6 del texto de Woźniak (1990), con el acierto como calidad 4 y el fallo como calidad 0.**
   - El paso 5 cambia el factor tras cada repaso: `EF' = EF + 0,1 − (5 − q)·(0,08 + (5 − q)·0,02)`, con un mínimo de 1,3. El paso 6 dice que, con q < 3, las repeticiones vuelven a empezar «sin cambiar el factor», es decir, sin devolverlo a 2,5. Es la lectura habitual: la sigue, por ejemplo, el pseudocódigo de SM-2 de la Wikipedia en inglés.
   - La calidad 4 es «correcta, tras dudar»: no sabemos si dudó, y es el mínimo que el paso 7 da por sabido. Con ella, el factor no cambia. Un fallo, como calidad 0, baja el factor 0,8.
   - Así, un hecho que se falla se repasa más a menudo: tras un fallo, 1, 6, 11, 19… días, en vez de 1, 6, 15, 38…
   - *Contra:* con aciertos de calidad 4 el factor nunca vuelve a subir, y tras dos fallos se queda en 1,3.
   - *Alternativa A, factor fijo en 2,5* (leer el paso 6 como «el fallo no toca el factor»): es más simple y nunca hunde el factor, pero no adapta los intervalos al ítem.
   - *Alternativa B, el acierto como calidad 5:* el factor sube 0,1 con cada acierto y se recupera, pero trata cada acierto como una «respuesta perfecta».
   - Los escenarios PLAN-2.1 a 2.3 pasan con las tres opciones.
4. **Deuda. Aprobado: pagar D36 antes del área, retirar D15 y dejar D5 apuntada, agravada.**
   - **D36** (`docs/deuda-diseno.md`, fila D36): «qué hace cada contexto» está en tres sitios, y PLAN añadiría el cuarto (punto 2). Se paga con una sola tabla por contexto junto a `ContextoRespuesta`, con «es intento del ítem» y su clase en la sesión, y la usan `estado-respuestas.ts` y `sesion-en-curso.ts`. Después, PLAN le añade la columna «programa un repaso». Es grande: `sesiones.ts`, `estado-respuestas.ts`, `sesion-en-curso.ts` y `respuestas.ts`.
   - **D15:** lo que la motivó ya no existe. `responderItem` devuelve desde RECU-6 una unión que informa (`RespuestaRecogida`). `elegirHorizonte`, una orden sin nada que contar, puede quedarse con `Resultado<null>`, y su firma la usan los pasos, que impl no toca. Se retira con ese motivo.
   - **D5** no se puede pagar en impl: el puerto lo construye `tests/aceptacion/soporte/mundo.ts`. PLAN la agrava con dos lectores nuevos en `parametros.ts`, y lo apuntará en su fila.
   - *Alternativa, no pagar ninguna:* es más rápido, pero D36 crece con la cuarta tabla, en `src/aplicacion/planificador.ts`.

## Interfaces descartadas y por qué

- **B, sin estado: los repasos se derivan del historial de intentos al consultarlos** (descartada el 29-11-2026, al aprobar el «Mecanismo»). FSRS se llamaría al consultar y no al responder, y eso rompe PLAN-1.1 y 1.5, que miran las llamadas justo después de responder. Además, deja sin sentido el `recalcular` del paso 4 de BUCL, cada consulta repite todo el historial y el horizonte elegido habría que guardarlo de todos modos. El esbozo está arriba, en «Dos interfaces para el planificador».

Las de los ficheros nuevos de `src/` las apuntan `plan-deuda`, `plan-dominio` y `plan-adaptador` en su ticket, y llegan aquí al cerrar el área.

## Deuda pagada

Elegida por el dueño el 29-11-2026 (decisión 4): D36 se paga antes del área y D15 se retira, las dos en `plan-deuda`; D5 queda apuntada como agravada (`plan-dominio`). Se completa al cerrar el área.

## Mutación

Se rellena al cerrar el área.

- **Puntuación:** … %
- **Supervivientes aceptados:** …

## Bloqueos de los hooks

Se rellena al cerrar el área con la salida de `make bloqueos A=PLAN`.

```text
…
```
