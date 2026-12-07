---
fase: aceptacion
area: MAST
depende: [specs-rangos]
toca: [tests/aceptacion/pasos/rangos-mast.ts, tests/aceptacion/pasos/configuracion.ts, tests/aceptacion/pasos/dominio.ts, tests/aceptacion/pasos/contenido.ts, tests/aceptacion/soporte/escenario-maestria.ts, tests/aceptacion/soporte/rangos.ts, tests/aceptacion/soporte/mundo.ts, src/aplicacion/comun/aplicacion.ts, src/aplicacion/mast/, config/en-rojo/MAST-*, docs/areas/MAST.md, docs/tickets/mast-pasos-rangos.md]
estado: abierto
---
# Los escenarios de los rangos de MAST (MAST-9 a MAST-12) tienen pasos y fallan en rojo

**Qué:** escribe los pasos de las reglas MAST-9 a MAST-12 de `features/dominio.feature:495-709`: calcular el rango de un objetivo y del dominio en una fecha, dejar un objetivo dominado en una fecha con unas pruebas de retención hechas, bajarlo de Bronce II a Bronce III con el acierto, fallar un repaso o una prueba, dominarlo otra vez, y reiniciar el servidor. Los parámetros nuevos `corte_bronce_ii` y `corte_bronce_iii` entran en `pasos/configuracion.ts`. Si los pasos necesitan un caso de uso nuevo (el rango de un objetivo, el del dominio), añade su firma a `Aplicacion` (`src/aplicacion/comun/aplicacion.ts`) con `sinImplementar` (`src/aplicacion/comun/sin-implementar.ts`) y adapta `mundo.ts`. Los pasos que ya existen (dominar, fallar un repaso, el nivel experto) se reutilizan. MAST-9.7 comprueba que calcular el rango no cambia ningún fichero de datos: el soporte lee los ficheros antes y después.

**Hecho cuando:** los 16 escenarios MAST-9.1 a 9.7, 10.1 a 10.3, 11.1 a 11.3 y 12.1 a 12.3 fallan por una comprobación y no por un paso sin definir; el resto de MAST sigue como estaba; cada uno de los 16 tiene su fichero en `config/en-rojo/`; y `make check-aceptacion` da verde.

**Leer primero:** `features/dominio.feature:495-709`; `tests/aceptacion/pasos/dominio.ts` y `tests/aceptacion/soporte/escenario-maestria.ts`; `tests/aceptacion/pasos/nivel-experto.ts` (el paso de «alcanza el nivel experto»); `docs/areas/MAST.md`; `docs/tickets/pant-pasos-aviso.md`, un ticket igual de otra área cerrada; el plan §6, «Pendientes de un área cerrada».

## Por qué

`specs-rangos` añadió 16 escenarios a MAST, un área cerrada: sus ficheros de `config/en-rojo/` son sus pendientes (plan §6) y `estado-aceptacion` exige que fallen todos en rojo antes de que impl los implemente. Este ticket comparte `tests/aceptacion/soporte/mundo.ts` y `src/aplicacion/comun/aplicacion.ts` con `pant-pasos-rangos` y `bucl-pasos-rangos`: conviene abrirlos de uno en uno.
