---
fase: specs
area: MAST
depende: []
toca: [features/dominio.feature, docs/tickets/specs-dominio-perdido.md, docs/tickets/mast-pasos-rangos.md]
estado: abierto
---
# MAST-12.3 deja a O1 justo en el umbral, para que un solo fallo le quite el dominio

**Qué:** cambia el «Dado» de MAST-12.3 (`features/dominio.feature:705-709`) para que O1 empiece dominado con un acierto sin ayuda del 85 %, como MAST-4.1 (`features/dominio.feature:156`), y O2 y O3 sigan dominados. Así «falla un repaso de un ítem de O1 que había acertado» lo deja por debajo del umbral y «O1 deja de estar dominado» se puede cumplir. Si se puede, se escribe con frases que ya tienen paso (`que la persona está en la fase {texto} con O1, O2 y O3 dominados` y `que O1 está dominado con un acierto sin ayuda del 85 %`), para que no haga falta un ticket de aceptación. Escribe la respuesta del dueño en la duda de `docs/tickets/mast-pasos-rangos.md`.

**Hecho cuando:** el «Dado» nuevo de MAST-12.3 está en `features/dominio.feature`; un ensayo de cucumber de MAST-12.3 no tiene pasos sin definir ni ambiguos y pasa el paso de «O1 deja de estar dominado» o cae por «Sin implementar»; si hace falta un paso nuevo, «## Notas» lo dice para un ticket de aceptación; la duda de `mast-pasos-rangos.md` lleva «Respuesta (dueño, 07-12-2026)»; y `make check` da verde.

**Leer primero:** `features/dominio.feature:150-160` (MAST-4.1) y `:700-715` (MAST-12.3); la duda de `docs/tickets/mast-pasos-rangos.md` («## Dudas»); `tests/aceptacion/pasos/reservados-mast.ts:51` y la búsqueda `git grep -n "dominado con un acierto sin ayuda" -- tests/aceptacion/pasos`; `tests/aceptacion/soporte/acciones.ts:126` (`dominarObjetivo`).

## Por qué

`mast-pasos-rangos` (#230) encontró que MAST-12.3 no se puede cumplir: «con O1, O2 y O3 dominados» deja a O1 al 100 % (`tests/aceptacion/soporte/acciones.ts:126`), y un fallo lo baja al 95 % (19 de 20), que sigue sobre el umbral del 85 %. El escenario quedaría en rojo aunque impl lo programe todo, y `mast-rangos` no podría cerrarse.

## Decisiones del dueño (07-12-2026)

1. **Un ticket specs que cambie el «Dado» de MAST-12.3** («Ticket specs (recomendado)»), en vez de un paso de aceptación solo para este escenario: el paso también pediría cambiar la frase de la spec.
