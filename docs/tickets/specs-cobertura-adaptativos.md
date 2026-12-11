---
fase: specs
area: PLAN
depende: [specs-parametros-adaptativos]
toca: [docs/cobertura-investigacion.md]
estado: abierto
---
# La tabla de cobertura del informe cita las reglas PLAN-5 a PLAN-9 de los parámetros adaptativos

**Qué:** añadir a `docs/cobertura-investigacion.md` las reglas nuevas de `specs-parametros-adaptativos` (PLAN-5 a PLAN-9, INST-5 y AYUD-2.8) en las filas que ya cubren lo mismo: la 2, la 26, la 51, la 55 y las de la retención diferida.

**Hecho cuando:** cada fila de la tabla que trata de esos temas cita las reglas nuevas, las reglas con `@extrapolacion` figuran como extrapolación, y `make check-specs` está en verde.

**Leer primero:** docs/cobertura-investigacion.md (busca con Grep las filas 2, 26, 51 y 55); docs/tickets/specs-parametros-adaptativos.md; features/planificador.feature desde `@PLAN-5 `.

## Por qué

La tabla de cobertura no cita PLAN-5 a PLAN-9: el ticket `specs-parametros-adaptativos` toca `features/` y `config/parametros/`, no el informe, y apuntó esta deuda en «Pendiente fuera del ticket».
