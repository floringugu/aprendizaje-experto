---
fase: aceptacion
area: BUCL
depende: [specs-rangos]
toca: [tests/aceptacion/pasos/rangos-bucl.ts, tests/aceptacion/pasos/bucle.ts, tests/aceptacion/pasos/configuracion.ts, tests/aceptacion/soporte/escenario-bucle.ts, tests/aceptacion/soporte/bucle.ts, tests/aceptacion/soporte/mundo.ts, src/aplicacion/comun/aplicacion.ts, src/aplicacion/bucl/, config/en-rojo/BUCL-*, docs/areas/BUCL.md, docs/tickets/bucl-pasos-rangos.md]
estado: hecho
---
# Los escenarios de los cambios de rango del bucle (BUCL-4 y BUCL-2.1) tienen pasos y fallan en rojo

**Qué:** escribe los pasos de la regla BUCL-4 de `features/bucle.feature:139-210` y adapta BUCL-2.1, cuya fila del paso 1 ahora dice «acierto sin ayuda y cambios de rango por objetivo»: dejar un objetivo en un rango el día del bucle anterior y en otro hoy, ejecutar el bucle, comprobar lo que dice el paso 1 junto al acierto de un objetivo y que los pasos 2 a 5 no dicen nada de rangos, y terminar una sesión de práctica sin ningún aviso de rango. El rango de «entonces» se calcula con los datos hasta la fecha del bucle anterior, no se guarda: el soporte deja los datos con sus fechas, igual que MAST-9. Reutiliza los pasos de MAST (`mast-pasos-rangos`) para dejar un objetivo en un rango. Si hace falta, añade a `Aplicacion` (`src/aplicacion/comun/aplicacion.ts`) la firma con `sinImplementar` de lo que el paso 1 devuelve de más.

**Hecho cuando:** BUCL-2.1 y BUCL-4.1 a 4.6 fallan por una comprobación y no por un paso sin definir; el resto de BUCL sigue como estaba; cada uno de los siete tiene su fichero en `config/en-rojo/`; y `make check-aceptacion` da verde.

**Leer primero:** `features/bucle.feature:48-60` (BUCL-2.1) y `:139-210` (BUCL-4); `tests/aceptacion/pasos/bucle.ts` y `tests/aceptacion/soporte/escenario-bucle.ts`; `docs/tickets/mast-pasos-rangos.md`; `docs/areas/BUCL.md`; `docs/tickets/bucl-pasos-sesion.md`.

## Por qué

`specs-rangos` añadió seis escenarios a BUCL, un área cerrada, y cambió uno (BUCL-2.1): sus ficheros de `config/en-rojo/` son sus pendientes (plan §6). Comparte `tests/aceptacion/soporte/mundo.ts` y `src/aplicacion/comun/aplicacion.ts` con `mast-pasos-rangos` y `pant-pasos-rangos`: conviene abrirlos de uno en uno.

## Notas

Para `pant-pasos-rangos`, que comparte `mundo.ts`, `configuracion.ts` y `aplicacion.ts`:

- No se tocó `mundo.ts`, `configuracion.ts` ni `aplicacion.ts`. El estado de los pasos va en `EscenarioBucle` (`tests/aceptacion/soporte/escenario-bucle.ts`: `rangosAntes` y `avisos`).
- La firma nueva es un campo de `ResultadoBucle` (`src/aplicacion/bucl/bucle.ts`): `resultados.cambiosDeRangoPorObjetivo?`, un `Record<objetivo, texto>` con el texto tal como lo dice el feature («O1 sube a Bronce II»). Solo salen los objetivos que cambian. Es opcional para no tocar `ejecucion.ts` y que BUCL siga en verde; la etapa 4 lo hará obligatorio. Un escenario cae si falta el campo, no por `sinImplementar`.
- Los pasos de BUCL-4 están en `tests/aceptacion/pasos/rangos-bucl.ts`. El soporte (`tests/aceptacion/soporte/bucle.ts`) tiene `eventosDeRango` (qué intentos, dominios y pruebas de retención dejar, con qué fechas, para pasar de un rango a otro entre dos bucles) y `ejecutarHistoria` (los ejecuta en orden de fechas y cierra el bucle anterior en su día). Reutilizan `irAlDia`, `hacerPruebaDeRetencion` y `comprobarDominado` de `soporte/rangos.ts`.
- Los «Dado» de BUCL-4 necesitan 20 ítems por objetivo: bucle.feature no los da y los pasos llaman a `asegurarItemsPorObjetivo(20)` al escribirse, no en la cola.
- El soporte no comprueba que el acierto de un objetivo aparezca «junto» al cambio: solo mira `cambiosDeRangoPorObjetivo`. El acierto semanal solo existe si hubo intentos esa semana, y en BUCL-4.2, 4.3 y 4.5 O1 puede no tenerlos.
- BUCL-2.1 comprueba, además del orden de los pasos, que `cambiosDeRangoPorObjetivo` exista cuando la fila del paso 1 habla de cambios de rango.
- Los siete escenarios (BUCL-2.1 y 4.1 a 4.6) fallan por una comprobación, con los «Dado» ya ejecutados (el dominio y las pruebas de retención que dejan los pasos son los que pide cada rango).
