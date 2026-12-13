---
fase: aceptacion
area: PLAN
depende: [specs-parametros-adaptativos]
toca: [tests/aceptacion/pasos/planificador.ts, tests/aceptacion/pasos/planificador-parametros.ts, tests/aceptacion/soporte/planificador.ts, tests/aceptacion/soporte/escenario-planificador.ts, tests/aceptacion/soporte/planificador-parametros.ts, tests/aceptacion/pasos/planificador-asignaciones.ts, tests/aceptacion/pasos/planificador-asignaciones-usadas.ts, tests/aceptacion/pasos/planificador-movimiento.ts, tests/aceptacion/pasos/planificador-pesos.ts, tests/aceptacion/pasos/planificador-ajustes.ts, tests/aceptacion/soporte/parametros-ajustables.ts, tests/aceptacion/soporte/valores-de-la-persona.ts, tests/aceptacion/soporte/pruebas-de-retencion.ts, tests/aceptacion/soporte/bucle-de-parametros.ts, tests/aceptacion/soporte/pesos-de-fsrs.ts, tests/aceptacion/soporte/pruebas-para-mover.ts, tests/aceptacion/soporte/intervalos-de-problemas.ts, tests/aceptacion/soporte/asignaciones.ts, tests/aceptacion/soporte/comprobar.ts, tests/aceptacion/soporte/acciones.ts, src/aplicacion/plan/, src/aplicacion/comun/aplicacion.ts, src/aplicacion/comun/puertos.ts, src/aplicacion/comun/dependencias.ts, src/infraestructura/plan/, src/interfaz/servidor.ts, tests/aceptacion/soporte/mundo.ts, tests/aceptacion/soporte/csv.ts, tests/aceptacion/pasos/experimento.ts, tests/unidad/aplicacion/comun/dependencias-de-prueba.ts, tests/unidad/aplicacion/diag/ver-fuente.test.ts, config/en-rojo/PLAN-*, docs/tickets/plan-acept-parametros.md]
modelo: opus
estado: hecho
---
# PLAN: pasos de los parámetros adaptativos (PLAN-5 a PLAN-9) y sus firmas en `Aplicacion`

**Qué:** deja con pasos los escenarios PLAN-5.1 a PLAN-9.5 de `features/planificador.feature`, que `specs-parametros-adaptativos` añadió sin pasos, y añade a `Aplicacion` las firmas de los parámetros adaptativos (en `src/aplicacion/plan/`, con `sinImplementar` en `src/aplicacion/comun/aplicacion.ts` o en su grupo de casos), para que todos los pasos se definan y fallen en rojo por `sinImplementar`, no por pasos sin definir. Los «Dado» del estado de los parámetros se escriben para que INST-5 los reuse: la fracción de 1 semana y su salto, la retención objetivo, el ritmo de pasos por ajuste y su rango, las pruebas por valor («con la retención 0,88 hay 10 pruebas con un acierto de 0,6…») y los pesos de FSRS. Ponlos en un fichero de soporte propio, con nombres que no sean de PLAN, para que `inst-acept-exportacion-app` los importe sin cambiarlos. No implementa nada: los escenarios siguen en `config/en-rojo/`. No crea los otros tickets que faltan (la aceptación de AYUD-2.8 y los impl de PLAN-5 a 9, AYUD-2.8 e INST-5): el dueño los diseña en una entrevista.

**Hecho cuando:** PLAN-5.1 a 9.5 tienen todos sus pasos y fallan en rojo (`estado-aceptacion`), y `make check-aceptacion` da verde con el área PLAN (`make fase F=aceptacion A=PLAN`).

**Leer primero:** `features/planificador.feature`, PLAN-5 a PLAN-9; `docs/tickets/specs-parametros-adaptativos.md`, «Pendientes de áreas cerradas» y las decisiones de la spec; `tests/aceptacion/pasos/planificador.ts`, `tests/aceptacion/soporte/planificador.ts` y `escenario-planificador.ts`; `features/instrumentacion.feature:329-362` (INST-5, que reusa los «Dado»); `docs/tickets/inst-acept-exportacion-app.md`.

## Por qué

`specs-parametros-adaptativos.md`, «Pendientes de áreas cerradas»: PLAN-5.1 a 9.5 tienen su fichero en `config/en-rojo/` y faltan los tickets de aceptación e impl. Además, INST-5.1 a 5.5 no pueden tener pasos sin las firmas de estos parámetros, y su ausencia deja `make check-aceptacion` de INST en rojo y bloquea el PR de `inst-acept-exportacion-app`. Decisión del dueño (12-12-2026): PLAN primero, e INST espera a que este ticket se fusione.
