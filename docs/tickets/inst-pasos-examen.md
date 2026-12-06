---
fase: aceptacion
area: INST
depende: [tare-pasos-examen]
toca: [tests/aceptacion/pasos/instrumentacion.ts, tests/aceptacion/pasos/instrumentacion-examenes.ts, docs/tickets/inst-pasos-examen.md]
estado: abierto
---
# Pasos de examenes_finales.csv en INST (INST-1.1, 1.4, 2.1 y 2.3)

**Qué:** los pasos de los escenarios de INST que cambió `specs-examen-final`. En INST-1.1, INST-2.1 e INST-2.3, `evaluaciones_externas.csv` pasa a `examenes_finales.csv`: cambia la lista de ficheros de `tests/aceptacion/pasos/instrumentacion.ts:31` y escribe el paso «que la persona no ha hecho ningún examen final». INST-1.4 es nuevo: un examen final ocupa una fila por pregunta cerrada y otra por criterio de cada pregunta abierta. Sus pasos van en un fichero propio, `pasos/instrumentacion-examenes.ts`, y usan el soporte del examen que deja `tare-pasos-examen` (`tests/aceptacion/soporte/examen-final.ts`) sin cambiarlo; si le hace falta algo más, lo pone en su propio fichero. Quita los pasos que se quedan sin escenario: los de la evaluación externa de INST-1.4 (`pasos/instrumentacion.ts:151-160`).

**Hecho cuando:** INST-1.1, 1.4, 2.1 y 2.3 tienen todos sus pasos y fallan por el código, no por pasos sin definir; `git grep -n "evaluaciones_externas" -- tests/aceptacion` no da nada; `make check` da verde; y el PR está fusionado.

**Leer primero:** `features/instrumentacion.feature:28-45`, `:72-84` y `:188-195`; `tests/aceptacion/pasos/instrumentacion.ts`; `tests/aceptacion/soporte/examen-final.ts` y `pasos/examen-final.ts`, de `tare-pasos-examen`.

## Por qué

`specs-examen-final` quitó `evaluaciones_externas.csv` y añadió `examenes_finales.csv`, el registro de cada examen final que pide la decisión 10 del dueño (06-12-2026). Depende de `tare-pasos-examen`, que deja los dobles y el soporte del examen, y, a través de él, de `arnes-quitar-hora`, que reescribe `pasos/instrumentacion.ts` (INST-2.1 sin `horas.csv`).
