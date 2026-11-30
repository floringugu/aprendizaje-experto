---
fase: impl
area: PLAN
depende: [MAST, plan-pasos, plan-deuda, plan-dominio, plan-adaptador]
toca: [config/cerradas/PLAN, docs/areas/PLAN.md, docs/deuda-diseno.md, tests/unidad/que-hace-cada-contexto.test.ts]
estado: hecho
---
# Cierre de PLAN

**Qué:** cierra el área con los pasos 6 a 8 del plan §16, cuando estén hechos los tres tickets en que se dividió el trabajo: `plan-deuda` (D36), `plan-dominio` (dominio y aplicación) y `plan-adaptador` (`ts-fsrs`). Completa `docs/areas/PLAN.md` con las interfaces descartadas que apuntó cada subticket en su ticket, la deuda pagada, la mutación y los bloqueos de los hooks. Si queda algún escenario de PLAN en rojo, lo arregla aquí y añade a `toca` lo que cambie, o crea un ticket si es grande.

**Hecho cuando:** `make cerrar-area A=PLAN` da verde; `docs/areas/PLAN.md` está completo; PLAN tiene su fichero en `config/cerradas/`, y `make check` da verde.

**Leer primero:** el plan §16, pasos 6 a 8 (`git grep -n "Cierro el área" -- docs/plan.md`); `docs/areas/PLAN.md`; la sección «## Interfaces descartadas» de `docs/tickets/plan-deuda.md`, `plan-dominio.md` y `plan-adaptador.md`.

## Por qué

El ticket era grueso: «Mecanismo», deuda, dominio, aplicación, adaptador y cierre en un solo carril (plan §6, «Tickets»). La primera conversación (29-11-2026) escribió el «Mecanismo» en `docs/areas/PLAN.md`, con cinco dudas. El dueño las respondió el mismo día con las recomendaciones (abajo, «## Dudas»), y la segunda conversación dividió el trabajo en los tres tickets del «Reparto en tickets» de `docs/areas/PLAN.md`. Este se queda con el cierre, y sus dependencias pasan a sus partes.

## Detalle

- **El reparto.** `plan-deuda` paga D36 y retira D15, sin comportamiento nuevo. `plan-dominio`, que espera a `plan-deuda`, implementa SM-2, los horizontes, la parte `repasos`, `repasoTrasElIntento` y `consultarRepasos`, y apunta que agrava D5. `plan-adaptador` instala `ts-fsrs` 5.4.2 y escribe `src/infraestructura/planificador-fsrs.ts`; no espera a los otros dos y puede ir a la vez.
- **Sin solapes.** Este ticket solo lleva los ficheros del cierre, para que su carril, abierto, no bloquee a los otros tres. Las interfaces descartadas de los ficheros nuevos de `src/` las apunta cada subticket en el suyo, y este las pasa a `docs/areas/PLAN.md`, como hizo `mate-cierre`.
- **Deuda que espera al cierre:** las partidas nuevas del revisor, con el id `D-PLAN-n`, y la línea de PLAN en «Por área», que empieza `plan-deuda` y sigue `plan-dominio`.

## Dudas

**¿Se aprueba el «Mecanismo» de `docs/areas/PLAN.md`?** Respuesta (dueño, 29-11-2026): sí, con la interfaz A, y el adaptador de `ts-fsrs` lo escribe esta área.
- **Hallazgo.** El plan §16, etapa 4, paso 2, pide aprobarlo antes de escribir `src/`. PLAN-1.1 y 1.5 miran las llamadas a FSRS justo después de responder (`tests/aceptacion/pasos/planificador.ts:190,209-212`).
- **Propuesta (recomendada).** La interfaz A: el repaso se calcula en `corregirYRegistrar` y se guarda en una parte nueva del estado, `repasos`. PLAN escribe el adaptador de `ts-fsrs`, sin mutarlo, y el trabajo se reparte en los tres tickets de «Reparto en tickets».
- **Alternativa.** La interfaz B: derivar los repasos del historial al consultarlos. Rompe PLAN-1.1 y 1.5.

**¿Qué versión de `ts-fsrs` se instala?** Respuesta (dueño, 29-11-2026): la 5.4.2, fijada exacta.
- **Hallazgo.** La 6.0.x trae `@open-spaced-repetition/srs-kit` (BSD-3-Clause) y pesa unos 37 kB con gzip. La aprobación (`docs/plan.md:40`) era «sin dependencias, unos 7,2 kB». El detalle está en `docs/areas/PLAN.md`, «Decisiones», 1.
- **Propuesta (recomendada).** La 5.4.2, fijada exacta: MIT, sin dependencias, 13,4 kB con gzip sin minificar y la misma API.
- **Alternativa.** La 6.0.0 con `srs-kit`, tras aprobar de nuevo la dependencia.

**¿Qué horizonte usan los problemas mientras la persona no ha elegido ninguno?** Respuesta (dueño, 29-11-2026): el primero de `intervalo_repaso_por_horizonte`.
- **Hallazgo.** PLAN-4.1 responde un problema sin elegir horizonte y pide su siguiente repaso (`tests/aceptacion/pasos/borradores-en-sesiones.ts:117-122`).
- **Propuesta (recomendada).** El primero de `intervalo_repaso_por_horizonte` (hoy, «1 semana»), sin parámetro nuevo. Sirve también si el elegido desaparece de la configuración.
- **Alternativa.** Un parámetro nuevo, `horizonte_por_defecto`, que pide antes un ticket specs.

**¿Cómo pasa SM-2 el acierto y el fallo a su escala de 0 a 5?** Respuesta (dueño, 29-11-2026): el acierto es calidad 4 y el fallo, calidad 0; el factor baja, con un mínimo de 1,3.
- **Hallazgo.** La persona no califica sus repasos (PLAN-1.2), y PLAN-2.1 a 2.3 pasan con cualquiera de las lecturas. El detalle está en «Decisiones», 3.
- **Propuesta (recomendada).** Los pasos 5 y 6 de Woźniak (1990), juntos: el acierto es un 4 (el factor no cambia) y el fallo, un 0 (el factor baja 0,8, hasta un mínimo de 1,3, y las repeticiones vuelven a empezar).
- **Alternativa.** El factor fijo en 2,5, o el acierto como un 5, que sube el factor 0,1 con cada acierto.

**¿Qué partidas de deuda se pagan con PLAN?** Respuesta (dueño, 29-11-2026): pagar D36 antes del área, retirar D15 y dejar D5 apuntada, agravada.
- **Hallazgo.** PLAN añadiría la cuarta tabla de «qué hace cada contexto» (D36). D15 ya no tiene motivo, y D5 no se puede pagar en impl.
- **Propuesta (recomendada).** Pagar D36 antes, en un `refactor:`, retirar D15 y apuntar que PLAN agrava D5. Si no se elige D36, `estado-respuestas.ts`, `sesion-en-curso.ts` y sus tests salen del `toca`.
- **Alternativa.** No pagar ninguna, y D36 crece.
