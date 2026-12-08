---
fase: aceptacion
area: PANT
depende: []
toca: [tests/aceptacion/pasos/nombres-pantallas-acciones.ts]
estado: abierto
---
# PANT: el paso «empieza una sesión de práctica de {texto}» recibe su parámetro

**Qué:** el paso `When('la persona empieza una sesión de práctica de {texto}', () => …)` de `tests/aceptacion/pasos/nombres-pantallas-acciones.ts:91` no declara el parámetro que captura su expresión, y Cucumber lo rechaza antes de ejecutarlo. Se le añade el parámetro (sin usarlo, o con `conAridad` de `tests/aceptacion/soporte/aridad.ts`, como los demás pasos con parámetros del fichero).

**Hecho cuando:** el primer ejemplo de `@PANT-14.1` (`features/pantallas.feature:810`) ya no cae con «function has 0 arguments, should have 1»: o pasa, o cae por la comprobación del nombre y no por el paso; y la comprobación de la fase en verde.

**Leer primero:** `tests/aceptacion/pasos/nombres-pantallas-acciones.ts:85-100`, `tests/aceptacion/soporte/aridad.ts` y `features/pantallas.feature:801-816`.

## Por qué

`npx cucumber-js --profile area --tags "@PANT-14.1"` el 08-12-2026, en el carril `pant-iconos-nombres`: el escenario de `features/pantallas.feature:810` falla con «Error: function has 0 arguments, should have 1 (if synchronous or returning a promise) or 2 (if accepting a callback)» en ese paso. Sin este arreglo, PANT-14.1 no puede salir de `config/en-rojo/` y PANT y MATE no se cierran. Un carril impl no toca `tests/aceptacion/`.
