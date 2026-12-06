---
fase: specs
area: INST
depende: []
toca: [features/horas.feature, features/instrumentacion.feature, features/tareas.feature, config/en-rojo/INST-*, config/en-rojo/TARE-*, docs/tickets/hora.md, docs/tickets/specs-quitar-hora.md]
estado: abierto
---
# Quitar el registro de horas (HORA) de la especificación

**Qué:** borra `features/horas.feature` y lo que lo nombra en otras features. En `features/instrumentacion.feature`: la descripción (línea 5) deja de proponer registros de horas y dice que quedan fuera por decisión del dueño (06-12-2026); sale la fila de `horas.csv` de la tabla de columnas (línea 38); INST-2.1 (líneas 186-190) usa otro CSV que puede salir vacío, `evaluaciones_externas.csv` («Dado que la persona no tiene ninguna evaluación externa / Cuando exporta evaluaciones_externas.csv»); e INST-2.3 (líneas 199-203) pasa a «los nueve CSV», sin `horas.csv`. En `features/tareas.feature`, TARE-3.4 (líneas 135-140) se reescribe como «El nivel experto no depende del tiempo practicando en la aplicación»: la persona ha respondido 20000 ítems durante 2 años y no tiene ninguna evaluación externa, así que no alcanza el nivel experto. Se quedan sus etiquetas. Borra también `docs/tickets/hora.md`: la comprobación de los tickets no admite un ticket de un área sin feature (`problemaDeArea`, `scripts/arnes/comun/alcance.ts:199`). La decisión queda en este ticket y en git. El código, los pasos y el plan los quita después `arnes-quitar-hora`.

**Hecho cuando:** `features/horas.feature` no existe; ninguna feature nombra las horas registradas ni `horas.csv` (`git grep -n -i -E 'horas\.csv|registrado .* horas|ninguna hora' -- features/` no da nada); `npm run tickets` y `make check-specs` dan verde; y el dueño ha fusionado el PR, porque `features/` tiene dueño (`.github/CODEOWNERS`).

**Leer primero:** `features/horas.feature`; `features/instrumentacion.feature:1-40` y `:180-205`; `features/tareas.feature:120-140`; la fila «Horas» del plan §0 (`docs/plan.md:46`); `docs/tickets/hora.md`.

## Por qué

El registro de horas (`docs/plan.md:46`, «registro manual de fecha y minutos de práctica focalizada; sin metas; nunca miden el progreso») no cambia nada de lo que la aplicación hace con la persona. No mide su progreso, no ajusta la ayuda ni el plan, y TARE-3.4 ya dice que no cuenta para el nivel experto. Pedirle que lo apunte es trabajo sin beneficio para ella ni para la app.

## Decisiones del dueño (06-12-2026)

1. **Se quita HORA entera.** Se reabre la fila «Horas» del plan §0 (`docs/plan.md:46`, etapa 2). El dueño lo dijo así: «Para que queremos eso? No creo que beneficie al estudiante en nada ni a la app». La investigación propone los registros de horas como instrumento (sección 4), pero ninguna regla de la aplicación los usa.
2. **TARE-3.4 se reescribe, no se borra.** Lo que protege sigue valiendo: el nivel experto sale de las evaluaciones externas, no del tiempo dedicado. Ahora lo dice con el tiempo practicando en la aplicación, que sí existe.
3. **El total de horas y lo que hacer con las horas ya apuntadas** ya no se deciden: sin HORA no hay ni lo uno ni lo otro.
