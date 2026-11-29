---
fase: impl
area: PLAN
depende: [MAST, plan-pasos]
toca: [src/aplicacion/sesiones.ts, src/aplicacion/repasos.ts, src/aplicacion/planificador.ts, src/dominio/planificador.ts, src/aplicacion/casos-de-sesiones.ts, src/aplicacion/respuestas.ts, src/aplicacion/estado-partes.ts, src/aplicacion/estado-repasos.ts, src/aplicacion/parametros.ts, src/aplicacion/estado-respuestas.ts, src/aplicacion/sesion-en-curso.ts, src/infraestructura/, tests/unidad/planificador*.test.ts, tests/unidad/estado-repasos.test.ts, tests/unidad/estado-respuestas.test.ts, tests/unidad/sesion-en-curso.test.ts, tests/unidad/dependencias-de-prueba.ts, package.json, package-lock.json, config/cerradas/PLAN, config/en-rojo/PLAN-*, docs/areas/PLAN.md, docs/deuda-diseno.md]
estado: abierto
---
# PLAN: planificador de repasos

**Qué:** grueso. La primera conversación abre `docs/areas/PLAN.md`, escribe el «Mecanismo» (con `ts-fsrs`, y su licencia y su tamaño) y para hasta que el dueño lo apruebe; después divide el trabajo en tickets (plan §6, «Tickets») y este se estrecha o pasa a `descartado`. Implementa `consultarHorizontes` y `elegirHorizonte`, hoy `sinImplementar` (`src/aplicacion/casos-de-sesiones.ts:23-24`). Antes va `plan-pasos`, que deja con pasos los escenarios que specs añadió al área después de su etapa 3.

**Hecho cuando:** `make cerrar-area A=PLAN` da verde y el área está cerrada (plan §16), con `make check` en verde.

**Leer primero:** `features/planificador.feature`; el plan §16, paso 2 («Mecanismo»); `tests/aceptacion/pasos/planificador.ts` y `tests/aceptacion/soporte/planificador.ts`; `src/aplicacion/sesiones.ts` y `repasos.ts`; `docs/areas/PLAN.md` («Mecanismo»).

## Dudas

**¿Se aprueba el «Mecanismo» de `docs/areas/PLAN.md`?** Respuesta: pendiente.
- **Hallazgo.** El plan §16, etapa 4, paso 2, pide aprobarlo antes de escribir `src/`. PLAN-1.1 y 1.5 miran las llamadas a FSRS justo después de responder (`tests/aceptacion/pasos/planificador.ts:190,209-212`).
- **Propuesta (recomendada).** La interfaz A: el repaso se calcula en `corregirYRegistrar` y se guarda en una parte nueva del estado, `repasos`. PLAN escribe el adaptador de `ts-fsrs`, sin mutarlo, y el trabajo se reparte en los tres tickets de «Reparto en tickets».
- **Alternativa.** La interfaz B: derivar los repasos del historial al consultarlos. Rompe PLAN-1.1 y 1.5.

**¿Qué versión de `ts-fsrs` se instala?** Respuesta: pendiente.
- **Hallazgo.** La 6.0.x trae `@open-spaced-repetition/srs-kit` (BSD-3-Clause) y pesa unos 37 kB con gzip. La aprobación (`docs/plan.md:40`) era «sin dependencias, unos 7,2 kB». El detalle está en `docs/areas/PLAN.md`, «Decisiones pendientes», 1.
- **Propuesta (recomendada).** La 5.4.2, fijada exacta: MIT, sin dependencias, 13,4 kB con gzip sin minificar y la misma API.
- **Alternativa.** La 6.0.0 con `srs-kit`, tras aprobar de nuevo la dependencia.

**¿Qué horizonte usan los problemas mientras la persona no ha elegido ninguno?** Respuesta: pendiente.
- **Hallazgo.** PLAN-4.1 responde un problema sin elegir horizonte y pide su siguiente repaso (`tests/aceptacion/pasos/borradores-en-sesiones.ts:117-122`).
- **Propuesta (recomendada).** El primero de `intervalo_repaso_por_horizonte` (hoy, «1 semana»), sin parámetro nuevo. Sirve también si el elegido desaparece de la configuración.
- **Alternativa.** Un parámetro nuevo, `horizonte_por_defecto`, que pide antes un ticket specs.

**¿Cómo pasa SM-2 el acierto y el fallo a su escala de 0 a 5?** Respuesta: pendiente.
- **Hallazgo.** La persona no califica sus repasos (PLAN-1.2), y PLAN-2.1 a 2.3 pasan con cualquiera de las lecturas. El detalle está en «Decisiones pendientes», 3.
- **Propuesta (recomendada).** Los pasos 5 y 6 de Woźniak (1990), juntos: el acierto es un 4 (el factor no cambia) y el fallo, un 0 (el factor baja 0,8, hasta un mínimo de 1,3, y las repeticiones vuelven a empezar).
- **Alternativa.** El factor fijo en 2,5, o el acierto como un 5, que sube el factor 0,1 con cada acierto.

**¿Qué partidas de deuda se pagan con PLAN?** Respuesta: pendiente.
- **Hallazgo.** PLAN añadiría la cuarta tabla de «qué hace cada contexto» (D36). D15 ya no tiene motivo, y D5 no se puede pagar en impl.
- **Propuesta (recomendada).** Pagar D36 antes, en un `refactor:`, retirar D15 y apuntar que PLAN agrava D5. Si no se elige D36, `estado-respuestas.ts`, `sesion-en-curso.ts` y sus tests salen del `toca`.
- **Alternativa.** No pagar ninguna, y D36 crece.
