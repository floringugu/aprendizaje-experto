---
fase: impl
area: PLAN
depende: [MAST, plan-pasos, plan-deuda, plan-pasos-repasos]
toca: [src/dominio/planificador.ts, src/aplicacion/planificador.ts, src/aplicacion/estado-repasos.ts, src/aplicacion/estado-partes.ts, src/aplicacion/repasos.ts, src/aplicacion/casos-de-sesiones.ts, src/aplicacion/respuestas.ts, src/aplicacion/sesiones.ts, src/aplicacion/parametros.ts, tests/unidad/planificador.test.ts, tests/unidad/repasos*.test.ts, tests/unidad/estado-repasos.test.ts, tests/unidad/dependencias-de-prueba.ts, tests/unidad/ver-fuente.test.ts, tests/unidad/parametros.test.ts, tests/unidad/planificador-aplicacion.test.ts, src/dominio/unidades.ts, docs/deuda-diseno.md]
estado: hecho
---
# El planificador programa cada repaso al responder (PLAN-1 a PLAN-4)

**Qué:** el dominio y la aplicación de PLAN con la interfaz A del «Mecanismo» aprobado (`docs/areas/PLAN.md`, 29-11-2026). `corregirYRegistrar` calcula con `repasoTrasElIntento` el repaso que deja cada intento y lo guarda en una parte nueva del estado, `repasos`. Los hechos van con FSRS, por el puerto `PlanificadorFsrs`, o con SM-2, que es código propio y puro en `src/dominio/planificador.ts`. Los problemas van con «fracción × horizonte». Además, `consultarHorizontes` y `elegirHorizonte` dejan de ser `sinImplementar`, y `consultarRepasos` añade los repasos programados. FSRS se prueba con el doble: el adaptador de verdad es `plan-adaptador`.

**Hecho cuando:** los 13 escenarios de PLAN (PLAN-1.1 a 4.1) pasan con `make cerrar-area A=PLAN`, que también mira la cobertura de sus IDs; `consultarHorizontes` y `elegirHorizonte` ya no están en `sinImplementar`; los tests unitarios cubren SM-2, el horizonte y la parte `repasos` con datos, sin dobles; la fila D5 de `docs/deuda-diseno.md` y la línea de PLAN dicen que PLAN la agrava, y `make check` da verde.

**Leer primero:** `docs/areas/PLAN.md`, «Mecanismo» entero (`git grep -n "^### " -- docs/areas/PLAN.md`); las respuestas del dueño en `docs/tickets/plan.md`, «## Dudas»; `features/planificador.feature`; `tests/aceptacion/pasos/planificador.ts` y `tests/aceptacion/soporte/planificador.ts`; `src/aplicacion/respuestas.ts:135-159` (`corregirYRegistrar`); `src/aplicacion/repasos.ts`; `src/aplicacion/puertos.ts:18-43`; `src/aplicacion/estado-partes.ts`.

## Por qué

Es la parte 2 del «Reparto en tickets» de `docs/areas/PLAN.md`. Espera a `plan-deuda` porque la decisión de qué intentos programan un repaso es una columna más de la tabla de D36. Sin esa tabla sería la cuarta copia de «qué hace cada contexto».

## Las decisiones del dueño (29-11-2026)

- **Interfaz A,** con `RepasoDeItem`, `RepasosDelDominio` y `repasoTrasElIntento` como en el esbozo de `docs/areas/PLAN.md`, «Dos interfaces para el planificador». Lo puro va en `src/dominio/planificador.ts`: `siguienteSm2(memoria, correcta, ahora)` y `siguientePorHorizonte(ahora, fraccion, horizonteDias)`.
- **Horizonte por defecto:** el primero de `intervalo_repaso_por_horizonte`, sin parámetro nuevo. Se usa también si el que eligió la persona ya no está en la configuración.
- **SM-2:** el acierto es calidad 4, y el factor no cambia. El fallo es calidad 0: el factor baja 0,8, con un mínimo de 1,3, las repeticiones vuelven a cero y el intervalo, a 1 día. Es la fórmula del paso 5 de Woźniak (1990), `EF' = EF + 0,1 − (5 − q)·(0,08 + (5 − q)·0,02)`. El factor empieza en 2,5, y los intervalos son 1 día, 6 días y luego el anterior por el factor, redondeado hacia arriba.
- **Deuda:** PLAN agrava D5 con los dos lectores nuevos de `parametros.ts`, uno de texto (`planificador_algoritmo`) y uno de lista de objetos (`intervalo_repaso_por_horizonte`). Se ponen al día las líneas de la fila D5 y se completa la línea de PLAN en «Por área», que empezó `plan-deuda`.

## Detalle

- **La tabla de D36** recibe la columna «programa un repaso»: sí `diagnostico`, `practica`, `repaso`, `intercalado` y `retencion`; no `reintento`, `exploracion`, `prepregunta`, `transferencia` ni los dos de los experimentos (`docs/areas/PLAN.md`, «Cómo funciona por dentro», punto 2). Si `plan-deuda` dejó la tabla en otro fichero que `sesiones.ts`, se añade a `toca` en el mismo PR.
- **El orden en `corregirYRegistrar`:** el repaso se calcula antes de tocar el estado, como `sesionTrasElIntento`, y se guarda después de registrar el intento. Así, si falta un parámetro, el caso de uso falla sin haber registrado nada.
- **La tarjeta de FSRS** se guarda tal como la devuelve el puerto (`unknown`), sin interpretarla.
- **La sesión de repaso no cambia** (`docs/areas/PLAN.md`, «Cómo funciona por dentro», punto 9): si filtrara por fecha, MAST-8.1 se quedaría sin ítems.
- **La mutación** solo corre en la CI, y los ficheros nuevos de `src/dominio` y `src/aplicacion` entran en Stryker. Tras añadir tests, `npx stryker run --force`, porque el modo incremental deja vivos los mutantes estáticos.
- Escribe las firmas y los comentarios de interfaz, y encarga los cuerpos y los tests al subagente `implementador` (`CLAUDE.md`, «Etapas, áreas y fases»).

## Interfaces descartadas

Por cada fichero nuevo de `src/`, se apunta aquí la otra interfaz que se esbozó y por qué se descartó (plan §16, etapa 4). `plan` las pasa a `docs/areas/PLAN.md` al cerrar el área.

- `src/aplicacion/planificador.ts`: `repasoTrasElIntento` con 4 parámetros, como en el esbozo (`entorno`, `situacion`, `intento` e `item`). Descartada por `max-params` (3): `intento` e `item` van agrupados en `IntentoDelItem`.
- `src/dominio/planificador.ts`: una función única `siguienteRepaso(item, …)` que mezclara SM-2 y horizonte. Descartada porque son dos reglas sin estado común: `siguienteSm2` y `siguientePorHorizonte` son independientes y cada una se prueba sola.
- `src/aplicacion/estado-repasos.ts`: guardar solo la fecha del siguiente repaso. Descartada porque FSRS y SM-2 necesitan su memoria (la tarjeta, o el factor y las repeticiones) para el repaso siguiente.
