---
fase: impl
area: ARNES
depende: []
toca: [docs/plan.md, docs/tickets/tare-evaluaciones.md, docs/tickets/tare-pantallas.md, docs/tickets/tare-cierre.md, docs/tickets/tare-practica.md, docs/tickets/arnes-examen-final.md]
estado: abierto
---
# El plan deja la evaluación externa y pasa a los exámenes finales

**Qué:** llevar al plan las decisiones del dueño del 06-12-2026 sobre la autonomía de la aplicación. En el §0 cambian cuatro cosas. La fila «Fases» (`docs/plan.md:37`) dice hoy que el nivel experto lo deciden solo las evaluaciones externas. La fila «Evaluación externa» (`:44`) pasa a «Examen final», con las decisiones de `docs/tickets/specs-examen-final.md`. La fila del proveedor de IA (`:63`) pasa a decir que, para escribir un examen sin exámenes de la persona, la IA busca en internet. Y una fila nueva, «Autonomía (06-12-2026)», recoge la visión, el aviso de que no da títulos y que los frenos se quedan como hoy. Fuera del §0 cambian la descripción de TARE (`:1007`) y las filas T1–T4 (`:1174-1177`), que hablan de jueces, de que otra persona aplique la rúbrica y de la evaluación externa. En los tickets, `tare-evaluaciones`, `tare-pantallas` y `tare-cierre` pasan a `descartado`, cada uno con una línea que diga por qué y que los sustituyen los tickets que escribe `specs-examen-final`. Y `tare-practica` pasa a depender de `specs-preguntas-abiertas`, que cambia TARE-1.2 (la aplicación no puntúa las tareas). No toca `features/` ni `config/`, que son de los tres tickets specs.

**Hecho cuando:** `git grep -n -i -E "evaluaci.n(es)? externa|evaluador externo" -- docs/plan.md` solo da las líneas que explican el cambio, con su fecha. El §0 tiene las filas «Examen final» y «Autonomía (06-12-2026)», y la del proveedor de IA dice lo de la búsqueda en internet. Los tres tickets están en `descartado` y `tare-practica` depende de `specs-preguntas-abiertas`. Además, `npm run tickets` y `make check` dan verde.

**Leer primero:** `docs/plan.md:37`, `:44`, `:63`, `:1007` y `:1170-1178`; las demás menciones, con `git grep -n -i -E "evaluaci.n(es)? externa|evaluador|percentil|jueces" -- docs/plan.md`; `docs/tickets/specs-examen-final.md` y `docs/tickets/specs-aviso-titulos.md` («## Decisiones del dueño (06-12-2026)»); el precedente de quitar una función del plan, `docs/tickets/arnes-quitar-hora.md`.

## Por qué

El plan contradice una decisión del dueño. `docs/plan.md:37` dice que el nivel experto lo deciden solo las evaluaciones externas, y el dueño, el 06-12-2026, dijo lo contrario: «No debería ser parte de la app las evaluaciones de expertos. La app debería ser completamente autónoma». Además, `make tickets` aún lista `tare-evaluaciones` y `tare-pantallas`, que implementan esas evaluaciones y no se deben lanzar.

## Decisiones del dueño (06-12-2026)

1. **La aplicación es autónoma, sin evaluaciones externas.** Es una caja de herramientas de aprendizaje validadas por la investigación, para ayudar a universitarios a sacarse la carrera, no un sustituto. El dueño lo resumió: «Es un arnés para que un modelo de IA pueda realmente ayudar a los estudiantes a aprender».
2. **Avisa de que no da títulos**, al empezar y siempre en Ajustes (`specs-aviso-titulos`).
3. **El nivel experto lo dan dos «Examen final»** (`specs-examen-final`, decisiones 1 a 10).
4. **Los frenos se quedan como hoy:** el diagnóstico obligatorio, el bucle semanal con su intención, no saltar ni dar por sabido un objetivo, y la confianza y la autoexplicación obligatorias.
