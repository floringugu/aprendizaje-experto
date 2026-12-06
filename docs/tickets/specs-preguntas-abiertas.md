---
fase: specs
area: RECU
depende: [specs-examen-final]
toca: [features/recuperacion.feature, features/tareas.feature, config/peticion-ia.md, config/parametros/, config/en-rojo/RECU-*, config/en-rojo/TARE-*, docs/tickets/specs-preguntas-abiertas.md, docs/tickets/recu-pasos-preguntas-abiertas.md, docs/tickets/recu-preguntas-abiertas.md, docs/tickets/tare-pasos-correccion-tareas.md, docs/tickets/tare-correccion-tareas.md, docs/tickets/tare-practica.md]
estado: hecho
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
4. **Una pregunta abierta de práctica cuenta como un ítem más.** Es acierto si la mediana de las tres pasadas llega al nivel de la rúbrica que la IA marca como correcto, y una nota dudosa no cuenta ni como acierto ni como fallo. *Por qué:* es lo mismo que decidió el examen final (`specs-examen-final`, decisión 7), y la práctica que no avanza el dominio le quitaría a la persona el motivo de hacer las preguntas que no caben en una opción. La evidencia del corrector es bajo-moderada (`docs/investigacion-ia-generativa.md:15`): por eso las tres pasadas y la nota dudosa.
5. **Las tareas de TARE-1: solo devolución.** La corrección de la IA no cuenta para el dominio, la ayuda ni la fase, porque las tareas no son ítems. *Por qué:* sin ítem no hay acierto ni fallo que contar, y la corrección de un corrector de evidencia bajo-moderada sirve como devolución, no como medida. Dueño, 06-12-2026: «Solo devolución (recomendado)».
6. **RECU-7.1, 7.2 y 7.8.** La rúbrica y la referencia no se enseñan antes de responder (RECU-1). Una respuesta en blanco o solo con espacios no se acepta ni se corrige. Si la IA no puede corregir la pregunta, no cuenta y la sesión sigue. *Por qué:* enseñar la rúbrica antes quitaría el recuerdo antes de ver la respuesta; corregir un texto vacío gastaría llamadas a la IA sin nada que evaluar; y contar una pregunta sin corrección dejaría una nota inventada en el dominio. Dueño, 06-12-2026: «Las tres, sí (recomendado)».

`specs-razonamiento-libre`, aparcado, también toca `features/recuperacion.feature`: allí el texto libre no se corrige. Si los dos llegan a estar listos a la vez, que no vayan juntos.

## Lo que salió de aquí

- **RECU-7 (nueva, 11 escenarios):** la pregunta abierta de práctica, con la decisión 4. RECU-3 cambia solo su título y su explicación; sus escenarios no cambian. Ficheros `config/en-rojo/RECU-7.1` a `7.11`.
- **TARE-1:** TARE-1.2 cambia (la persona no puntúa y corrige la IA) y TARE-1.7 a 1.10 son nuevos (mediana, criterio «nota dudosa», lo que enseña la corrección, no cuenta para el dominio). TARE-2 a TARE-5 no se tocan. Las tareas no cuentan para el dominio, la ayuda ni la fase, porque no son ítems: lo aprobó el dueño el 06-12-2026 (decisión 5), sin evidencia propia.
- **`config/peticion-ia.md`:** I12 (pregunta abierta de práctica) y T6 (referencia y ejemplos de una tarea); la sección «Corregir una pregunta abierta» vale también para la práctica y las tareas.
- **Parámetros:** `correcciones_por_pregunta_abierta` y `diferencia_maxima_nota_dudosa` valen también para la práctica y las tareas (solo cambian su descripción y su nota).
- **Tickets:** `recu-pasos-preguntas-abiertas` y `recu-preguntas-abiertas` (RECU), `tare-pasos-correccion-tareas` y `tare-correccion-tareas` (TARE). `tare-practica` deja de llevar TARE-1.2.

## Qué no entra

- La validación del borrador de MATE (MATE-4): un ítem abierto mal formado (sin referencia, sin ejemplo de un nivel, sin nivel que basta) todavía no se rechaza al aprobarlo. Hace falta un ticket specs de MATE, como el de `specs-item-numerico-borrador`.
- Registrar en `respuestas.csv` o en otro fichero las notas de cada pasada de una pregunta abierta de práctica: solo queda la fila de acierto o fallo (RECU-7.7), a diferencia del examen final (INST-1.4).
- `docs/cobertura-investigacion.md`: RECU-7 y TARE-1.7 a 1.10 son `@extrapolacion` y no añaden evidencia nueva.

## Dudas

**¿Cuenta para el dominio una pregunta abierta de práctica corregida por la IA?** Respuesta (dueño, 06-12-2026): cuenta, como en el examen. Una pregunta abierta de práctica es un ítem más: es acierto si la mediana de las tres pasadas llega al nivel de la rúbrica que la IA marca como correcto, y una nota dudosa no cuenta ni como acierto ni como fallo.
- **Hallazgo.** El examen final ya cuenta las notas de la IA, salvo las notas dudosas (`specs-examen-final`, decisión 7). En la práctica, un acierto cuenta para el dominio, la ayuda y la fase. La evidencia del corrector con rúbrica es baja-moderada en tareas abiertas universitarias (`docs/investigacion-ia-generativa.md:15`).
- **Propuesta (recomendada).** Cuenta como un ítem más. Es acierto si la mediana llega al nivel de la rúbrica que la IA marca como correcto, y una nota dudosa no cuenta ni como acierto ni como fallo. Es lo mismo que en el examen final.
- **Alternativa.** Solo da feedback y no cuenta para el dominio. Es más prudente con un corrector poco fiable, pero el estudiante practicaría preguntas que no le hacen avanzar.
