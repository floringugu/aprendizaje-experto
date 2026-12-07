---
fase: aceptacion
area: BUCL
depende: [specs-rangos]
toca: [tests/aceptacion/pasos/rangos-bucl.ts, tests/aceptacion/pasos/bucle.ts, tests/aceptacion/pasos/configuracion.ts, tests/aceptacion/soporte/escenario-bucle.ts, tests/aceptacion/soporte/bucle.ts, tests/aceptacion/soporte/mundo.ts, src/aplicacion/comun/aplicacion.ts, src/aplicacion/bucl/, config/en-rojo/BUCL-*, docs/areas/BUCL.md, docs/tickets/bucl-pasos-rangos.md]
estado: abierto
---
# Los escenarios de los cambios de rango del bucle (BUCL-4 y BUCL-2.1) tienen pasos y fallan en rojo

**Qué:** escribe los pasos de la regla BUCL-4 de `features/bucle.feature:139-210` y adapta BUCL-2.1, cuya fila del paso 1 ahora dice «acierto sin ayuda y cambios de rango por objetivo»: dejar un objetivo en un rango el día del bucle anterior y en otro hoy, ejecutar el bucle, comprobar lo que dice el paso 1 junto al acierto de un objetivo y que los pasos 2 a 5 no dicen nada de rangos, y terminar una sesión de práctica sin ningún aviso de rango. El rango de «entonces» se calcula con los datos hasta la fecha del bucle anterior, no se guarda: el soporte deja los datos con sus fechas, igual que MAST-9. Reutiliza los pasos de MAST (`mast-pasos-rangos`) para dejar un objetivo en un rango. Si hace falta, añade a `Aplicacion` (`src/aplicacion/comun/aplicacion.ts`) la firma con `sinImplementar` de lo que el paso 1 devuelve de más.

**Hecho cuando:** BUCL-2.1 y BUCL-4.1 a 4.6 fallan por una comprobación y no por un paso sin definir; el resto de BUCL sigue como estaba; cada uno de los siete tiene su fichero en `config/en-rojo/`; y `make check-aceptacion` da verde.

**Leer primero:** `features/bucle.feature:48-60` (BUCL-2.1) y `:139-210` (BUCL-4); `tests/aceptacion/pasos/bucle.ts` y `tests/aceptacion/soporte/escenario-bucle.ts`; `docs/tickets/mast-pasos-rangos.md`; `docs/areas/BUCL.md`; `docs/tickets/bucl-pasos-sesion.md`.

## Por qué

`specs-rangos` añadió seis escenarios a BUCL, un área cerrada, y cambió uno (BUCL-2.1): sus ficheros de `config/en-rojo/` son sus pendientes (plan §6). Comparte `tests/aceptacion/soporte/mundo.ts` y `src/aplicacion/comun/aplicacion.ts` con `mast-pasos-rangos` y `pant-pasos-rangos`: conviene abrirlos de uno en uno.
