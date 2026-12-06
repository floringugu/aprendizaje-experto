---
fase: specs
area: RECU
depende: [specs-examen-final]
toca: [features/recuperacion.feature, features/tareas.feature, config/peticion-ia.md, config/parametros/, config/en-rojo/RECU-*, config/en-rojo/TARE-*, docs/tickets/specs-preguntas-abiertas.md, docs/tickets/recu-pasos-preguntas-abiertas.md, docs/tickets/recu-preguntas-abiertas.md]
estado: abierto
---
# La práctica admite preguntas abiertas, que corrige la IA como en el examen final

**Qué:** hoy la corrección es automática (RECU-3, `features/recuperacion.feature:54`) y la aplicación no puntúa las tareas representativas (TARE-1.2, `features/tareas.feature:38`). Hay que especificar dos cosas. Primero, que la práctica pueda tener preguntas abiertas, como las del examen final. La IA las corrige con el mismo método que fija `specs-examen-final`: rúbrica, respuesta de referencia, un ejemplo por nivel, tres pasadas y la mediana, «nota dudosa», la justificación por criterio y el aviso de que puede equivocarse. Segundo, que las tareas de TARE-1 se corrijan igual. RECU está cerrada, así que esto va como pendiente suyo (plan §6), con sus ficheros en `config/en-rojo/` y sus tickets de aceptación e impl. También añade a `config/peticion-ia.md` cómo redacta la IA una pregunta abierta de práctica, con su rúbrica, su referencia y sus ejemplos.

**Hecho cuando:** las reglas nuevas o cambiadas de RECU y de TARE-1 lo dicen, con sus IDs y su respaldo (`docs/investigacion-ia-generativa.md` o `@extrapolacion`), y siguen la respuesta del dueño a la duda de abajo. Hay un fichero en `config/en-rojo/` por escenario nuevo o cambiado. Están escritos `recu-pasos-preguntas-abiertas` y `recu-preguntas-abiertas`, y los de TARE si hacen falta, añadidos al `toca`. Y `make check-specs` da verde.

**Leer primero:** `docs/tickets/specs-examen-final.md` («## Decisiones del dueño (06-12-2026)», decisión 7) y las reglas que escribió en `features/tareas.feature`; `features/recuperacion.feature`: la regla RECU-3 (`:54`) y la cabecera; `features/tareas.feature:28-70` (TARE-1); `config/peticion-ia.md`; `docs/investigacion-ia-generativa.md:15`, `:19` y `:53-55`; el plan §6, «Pendientes de un área cerrada».

## Por qué

El dueño, el 06-12-2026: «hay preguntas como en filosofía que no se pueden simplificar a una opción». Eligió que la IA corrija las preguntas abiertas también en la práctica, en un ticket aparte del examen. También eligió que corrija así las tareas de TARE-1, que ya no tienen evaluador externo (`specs-examen-final`). Hoy RECU-3 solo admite ítems que se corrigen solos.

## Decisiones del dueño (06-12-2026)

1. **La práctica admite preguntas abiertas, corregidas por la IA con el método del examen final.** Lo que mejor funciona según la evidencia es la respuesta de referencia, los criterios y los ejemplos por nivel en el prompt, varias muestras y una persona en el circuito (`docs/investigacion-ia-generativa.md:19`).
2. **Las tareas representativas de TARE-1 se corrigen igual.** Hoy la aplicación enseña la rúbrica y no pone nota (TARE-1.2).
3. **Los frenos se quedan como hoy:** la confianza y la autoexplicación siguen siendo obligatorias, también en las preguntas abiertas.

`specs-razonamiento-libre`, aparcado, también toca `features/recuperacion.feature`: allí el texto libre no se corrige. Si los dos llegan a estar listos a la vez, que no vayan juntos.

## Dudas

**¿Cuenta para el dominio una pregunta abierta de práctica corregida por la IA?** Respuesta: pendiente.
- **Hallazgo.** El examen final ya cuenta las notas de la IA, salvo las notas dudosas (`specs-examen-final`, decisión 7). En la práctica, un acierto cuenta para el dominio, la ayuda y la fase. La evidencia del corrector con rúbrica es baja-moderada en tareas abiertas universitarias (`docs/investigacion-ia-generativa.md:15`).
- **Propuesta (recomendada).** Cuenta como un ítem más. Es acierto si la mediana llega al nivel de la rúbrica que la IA marca como correcto, y una nota dudosa no cuenta ni como acierto ni como fallo. Es lo mismo que en el examen final.
- **Alternativa.** Solo da feedback y no cuenta para el dominio. Es más prudente con un corrector poco fiable, pero el estudiante practicaría preguntas que no le hacen avanzar.
