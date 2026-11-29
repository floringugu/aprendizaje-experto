---
fase: impl
area: PLAN
depende: [MAST, plan-pasos]
toca: [src/aplicacion/sesiones.ts, src/aplicacion/estado-respuestas.ts, src/aplicacion/sesion-en-curso.ts, src/aplicacion/respuestas.ts, tests/unidad/estado-respuestas.test.ts, tests/unidad/sesion-en-curso.test.ts, docs/deuda-diseno.md]
estado: abierto
---
# Una sola tabla de qué hace cada contexto (D36), y D15 retirada

**Qué:** la deuda que el dueño eligió pagar antes de PLAN (29-11-2026, duda 5 de `docs/tickets/plan.md`). Paga D36: «qué hace cada contexto» pasa de tres sitios a una sola tabla por `ContextoRespuesta`, junto al tipo, con si es intento del ítem y su clase en la sesión. La usan `estado-respuestas.ts` (hoy `NO_SON_INTENTOS_DEL_ITEM`) y `sesion-en-curso.ts` (hoy `CLASE_POR_CONTEXTO`). También retira D15, que ya no tiene motivo. Es un cambio que solo refactoriza (`refactor: …`), sin comportamiento nuevo. La columna «programa un repaso» no va aquí: la añade `plan-dominio`.

**Hecho cuando:** `NO_SON_INTENTOS_DEL_ITEM` y `CLASE_POR_CONTEXTO` ya no existen; ningún otro fichero decide por su cuenta si un contexto es intento del ítem o cómo cuenta para la sesión; los tests unitarios de `estado-respuestas` y `sesion-en-curso` pasan sin cambiar lo que comprueban; D36 y D15 salen de la tabla de `docs/deuda-diseno.md` y la línea de PLAN lo dice, y `make check` da verde.

**Leer primero:** `docs/deuda-diseno.md`, filas D36 y D15; `src/aplicacion/sesiones.ts:5-24` (`ContextoRespuesta`); `src/aplicacion/estado-respuestas.ts:4-9,53-65`; `src/aplicacion/sesion-en-curso.ts:23-40,114-122`; `src/aplicacion/respuestas.ts:108-160`; `docs/areas/PLAN.md`, «Cómo funciona por dentro», punto 2, y «Decisiones», 4.

## Por qué

- **D36** (`docs/deuda-diseno.md`): los dos conjuntos ya no coinciden. `experimento_estudio` y `experimento_prueba` no cuentan para la sesión, pero tampoco están en `NO_SON_INTENTOS_DEL_ITEM`, así que `ultimoIntentoDeCadaItem()` los contaría como intentos del ítem cuando lleguen CALI-12 y CALI-13. PLAN añadiría la cuarta decisión por contexto, qué intentos programan un repaso (`docs/areas/PLAN.md`, «Cómo funciona por dentro», punto 2).
- **D15:** lo que la motivó ya no existe. `responderItem` devuelve desde RECU-6 una unión que informa (`RespuestaRecogida`). `elegirHorizonte` es una orden sin nada que contar, y puede quedarse con `Resultado<null>`; además, su firma la usan los pasos de aceptación, que impl no toca.

## Detalle

- **Dónde va la tabla.** Junto a `ContextoRespuesta`, en `src/aplicacion/sesiones.ts`, como propone D36. Si queda mejor en un módulo propio, se crea y se añade a `toca` en el mismo PR. La tabla es un `Record<ContextoRespuesta, …>`, para que un contexto nuevo no compile hasta que diga qué hace.
- **Los reservados** se registran como `transferencia` en `respuestas.ts:149`, y por eso no pasan por el filtro. Esa regla sigue en `respuestas.ts`: no es una propiedad del contexto, sino del ítem.
- **En `docs/deuda-diseno.md`:** se quitan las filas D36 y D15 y se añade al final de «Por área» la línea de PLAN: «PLAN: D36, antes del área (ticket `plan-deuda`). Retira D15: …», con el motivo de arriba. `plan-dominio` la completa después.
- **La mutación** solo corre en la CI. Si la tabla nueva deja mutantes vivos, se cubren con tests unitarios en este mismo PR.

## Interfaces descartadas

Si se crea un fichero nuevo en `src/`, se apunta aquí la otra interfaz que se esbozó y por qué se descartó. `plan` las pasa a `docs/areas/PLAN.md` al cerrar el área.
