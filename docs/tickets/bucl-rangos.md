---
fase: impl
area: BUCL
depende: [bucl-pasos-rangos, mast-rangos]
toca: [src/aplicacion/bucl/, src/aplicacion/comun/aplicacion.ts, tests/unidad/aplicacion/bucl/, config/en-rojo/BUCL-*, config/cerradas/BUCL, docs/areas/BUCL.md, docs/deuda-diseno.md, docs/tickets/bucl-rangos.md]
estado: abierto
---
# BUCL: el paso 1 dice los cambios de rango y de nivel desde el bucle anterior

**Qué:** implementa BUCL-2.1 (la fila nueva del paso 1) y BUCL-4 de `specs-rangos`. Al ejecutar el bucle, el paso 1 calcula el rango de cada objetivo hoy y el que tenía el día del bucle anterior (el del final del diagnóstico, si es el primero), con la función de `mast-rangos`, y devuelve junto al acierto de cada objetivo el cambio, si lo hay: «O1 empieza en Bronce I», «O1 sube a Plata», «O1 baja a Bronce II», «O1 vuelve a Bronce III». Solo cuenta el rango de entonces frente al de ahora, y los pasos 2 a 5 no lo repiten. Terminar una sesión no devuelve ningún aviso de rango. No guarda nada: el rango de entonces se calcula con los datos hasta esa fecha. El texto que ve la persona lo pinta `pant-rangos`; aquí está la cadena de cada cambio, en una sola función.

**Hecho cuando:** BUCL-2.1 y BUCL-4.1 a 4.6 pasan y sus ficheros salen de `config/en-rojo/`; la función que dice el cambio tiene un test unitario por fila de BUCL-4.1; `revisor-codigo` y `revisor-evidencia` han revisado lo de BUCL; `make cerrar-area A=BUCL` da verde; y `make check` da verde.

**Leer primero:** `features/bucle.feature:48-60` y `:139-210`; `docs/tickets/bucl-pasos-rangos.md` y `docs/tickets/mast-rangos.md`; `src/aplicacion/bucl/ejecucion.ts` y `casos-de-bucle.ts`; `docs/areas/BUCL.md`.

## Por qué

Decisión 10 del dueño del 06-12-2026 (`docs/tickets/specs-rangos.md`): información sobre la tarea una vez por semana, sin bucle de recompensa.
