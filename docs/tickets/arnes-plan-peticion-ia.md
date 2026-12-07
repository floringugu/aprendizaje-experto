---
fase: impl
area: ARNES
depende: [specs-ayud-evidencia]
toca: [docs/plan.md, docs/tickets/arnes-plan-peticion-ia.md]
estado: abierto
---
# La tabla «Lo que se pide a la IA» del plan, al día con `config/peticion-ia.md`

**Qué:** pone al día la tabla «Lo que se pide a la IA» de `docs/plan.md` (§17, `git grep -n "Lo que se pide a la IA" -- docs/plan.md`), que dice de dónde sale cada exigencia de `config/peticion-ia.md`:
- **O1:** su origen pasa a ser el texto que propone `docs/tickets/specs-ayud-evidencia.md` en «## Notas», hallazgo 7. Cambia solo la última columna. Hoy dice «Respaldada para novatos», y lo de no descubrir solo lo apoya una fuente.
- **O2 y O3:** dos filas, con la exigencia como la dicen `config/peticion-ia.md:18-19`: el nombre, el icono y los 11 sugeridos del catálogo; O3, para objetivos ya aprobados. Su origen es la decisión del dueño del 07-12-2026 y la extrapolación del autor, porque el informe no lo trata (`docs/tickets/specs-icono-objetivo.md`, nota 5 de «Tickets que hacen falta después»).
- **Las otras 17 que faltan:** F1 a F9 (escribir el examen), R1 a R4 (corregir una pregunta abierta), T6 e I12. Cada fila lleva su origen, sacado de lo que dicen las features y el ticket de specs que la escribió: `docs/tickets/specs-examen-final.md` para F, y `docs/tickets/specs-preguntas-abiertas.md` para R, T6 e I12. Las secciones nuevas siguen el orden de `config/peticion-ia.md`.
- **Lo demás se queda:** I7, «Descartada», sigue en la tabla, porque es una exigencia que se descartó y no está en la petición. No cambia ninguna otra fila ni ningún otro texto del plan. Las citas son de `docs/investigacion.md`, con el formato de las filas que ya hay; lo que el informe no trata se dice («El informe no lo trata»), y lo que es lectura del autor, también.

**Hecho cuando:**
- Cada id de `config/peticion-ia.md` tiene su fila en la tabla, y la tabla no tiene ningún id que no esté en la petición, salvo I7.
- La fila O1 lleva el texto de `specs-ayud-evidencia`.
- `make check` da verde.
- El dueño ha fusionado el PR, porque `docs/plan.md` tiene dueño.

**Leer primero:** `docs/plan.md`, la tabla y el párrafo de encima (`git grep -n "Lo que se pide a la IA" -- docs/plan.md`; lee solo esas líneas); `config/peticion-ia.md`, entero; `docs/tickets/specs-ayud-evidencia.md`, «## Notas»; `docs/tickets/specs-icono-objetivo.md`, nota 5 (`git grep -n "arnes-peticion-o2-o3" -- docs/tickets/specs-icono-objetivo.md`); `docs/tickets/specs-examen-final.md` y `docs/tickets/specs-preguntas-abiertas.md`.

## Por qué

La tabla está atrasada. Al comparar los ids de `config/peticion-ia.md` con sus filas el 07-12-2026, faltan 19: O2, O3, F1 a F9, R1 a R4, T6 e I12. Entraron con el examen final (c1f8724 y 51c202b, 06-12-2026) y con el nombre y el icono de los objetivos (eb4a2b4, 07-12-2026). Además, la revisión de la evidencia de AYUD (`specs-ayud-evidencia`, hallazgo 7) encontró que la fila O1 dice «Respaldada para novatos» para algo que solo apoya una fuente. Un ticket de producto no escribe en el plan (`docs/tickets/arnes-plan-md.md`), así que lo hace este.

Sustituye a `arnes-peticion-o2-o3`, el ticket que pedía la nota 5 de `docs/tickets/specs-icono-objetivo.md` y que no llegó a crearse.

## Decisiones del dueño (07-12-2026)

1. **Un ticket ARNES con los dos cambios:** la fila O1 y las filas O2 y O3, en un solo PR.
2. **También las otras 17 filas que faltan:** el mismo PR pone la tabla entera al día, y el dueño la fusiona una sola vez.
