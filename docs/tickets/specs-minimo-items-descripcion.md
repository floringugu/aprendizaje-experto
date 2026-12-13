---
fase: specs
area: CALI
depende: []
toca: [config/parametros/minimo_items_calibracion_visual.json, docs/tickets/specs-minimo-items-descripcion.md]
estado: abierto
---
# CALI: la descripción de `minimo_items_calibracion_visual` dice la prueba de retención de la última semana configurada

**Qué:** cambia solo el campo `descripcion` de `config/parametros/minimo_items_calibracion_visual.json`: donde dice «las tarjetas «un mes después» de un objetivo» pasa a decir «las tarjetas de la prueba de retención de la última de las semanas configuradas». El valor (5), la sección, el nivel de evidencia, la nota y las reglas de `features/` no cambian.

**Hecho cuando:** la descripción del parámetro dice lo de arriba, el resto del fichero queda igual (`git diff` solo toca la línea de `descripcion`), y la comprobación de la fase specs da verde.

**Leer primero:** `config/parametros/minimo_items_calibracion_visual.json`; CALI-5 en `features/calibracion.feature` (`git grep -n "Regla:" -- features/calibracion.feature`); `config/parametros/retencion_diferida_semanas.json`.

## Por qué

`revisor-evidencia` (12-12-2026), en el PR del ticket `cali`: la descripción habla de las tarjetas «un mes después», pero CALI-5 define la prueba de retención «de la última de las semanas configuradas» (`retencion_diferida_semanas`, hoy `[1, 4]`). La descripción envejeció cuando la semana dejó de ser fija. Decisión del dueño (13-12-2026), en la duda de `docs/tickets/cali.md`: sí se corrige, con un ticket specs pequeño que solo cambie esa descripción.
