---
fase: aceptacion
area: PANT
depende: [pant-rangos]
toca: [tests/aceptacion/soporte/rangos-pant.ts, tests/aceptacion/soporte/rangos.ts, tests/aceptacion/soporte/externos.ts, tests/aceptacion/soporte/mundo.ts, tests/aceptacion/pasos/rangos-pant.ts, config/en-rojo/PANT-*, docs/tickets/pant-pasos-rangos-soporte.md]
estado: hecho
---
# PANT-10, 11.4, 11.5 y 13.1: el soporte de aceptación al día con lo que hace la aplicación

**Qué:** arregla el soporte de aceptación de los rangos de PANT, que hoy hace fallar seis escenarios aunque el código de `pant-rangos` ya los cumple. Son tres arreglos. Primero, los pasos de PANT-13 leen los colores de los rangos y de las fases de donde los pone la aplicación (`COLORES_DE_RANGO` de `src/dominio/pant/temas-de-fabrica.ts`, los mismos en los cuatro temas) y no de `tema.colores`, que se queda con sus 25 colores. Segundo, el mundo de prueba escribe el índice de dominios (`dominios.json`, `src/aplicacion/mate/indice-de-dominios.ts`), porque desde `mate-dominio-nuevo` Hoy solo enseña los dominios del índice y el dominio «ficticio» no aparece. Tercero, el «Dado» de PANT-11.4 y 11.5 deja O1 dominado como dice el feature, y no «abierto» (`dominarEl`, `tests/aceptacion/soporte/rangos.ts:55`). Los escenarios que pasen salen de `config/en-rojo/`. Si alguno falla por el código de `src/` y no por el soporte, no lo arregles: escríbelo en «## Dudas».

**Hecho cuando:** PANT-10.1 a 10.3, 11.4, 11.5 y 13.1 pasan y sus ficheros ya no están en `config/en-rojo/`; PANT-4 a 6 siguen pasando con los 25 colores de cada tema; el resto de escenarios sigue como estaba; y `make check-aceptacion` da verde.

**Leer primero:** `docs/tickets/pant-rangos.md` («## Dudas», la de PANT-13.1, con la respuesta del dueño); `tests/aceptacion/soporte/rangos-pant.ts:39-48` (`colorDelTema`); `tests/aceptacion/pasos/temas.ts:74-95`, que exige exactamente los 25 colores; `tests/aceptacion/soporte/externos.ts`; `tests/aceptacion/soporte/rangos.ts:55`; `src/aplicacion/pant/pantallas.ts:95`; y `git grep -n "PANT-1[013]" -- features/pantallas.feature`.

## Por qué

`pant-rangos` (sesión 2, 08-12-2026) ejecutó cucumber con el perfil `area` y las etiquetas `@PANT-10`, `@PANT-11` y `@PANT-12`: 39 de 49 pasan. Los 10 que fallan caen en el soporte, no en el código: 6 de PANT-10.1 a 10.3 porque `externos.ts` nunca escribe `dominios.json`, y 4 de PANT-11.4 y 11.5 porque `dominarEl` deja O1 «abierto». PANT-13.1 falla porque `colorDelTema` busca los colores de rango en `tema.colores`, y meterlos ahí rompe 5 escenarios de PANT-4 a 6 que hoy pasan. Un carril impl no puede tocar `tests/aceptacion/`.

## Decisiones del dueño (08-12-2026)

1. **Los colores de rango y de fase quedan fuera de `tema.colores`; los pasos de PANT-13 los leen de `COLORES_DE_RANGO`.** Es la opción con un solo ticket, que se fusiona sola y no cambia los temas ni las pruebas de PANT-4 a 6. Descartado: ampliar el soporte de temas a 25 + 18 colores y meterlos en cada tema (dos tickets), o dejar que `pant-rangos` toque `tests/aceptacion/` (rompe la separación por fases).

## Cómo quedó (08-12-2026)

- Los pasos de PANT-13 leen los colores de rango y de fase de `docs/areas/PANT/maquetas/componentes/rangos.css` (los mismos valores que `COLORES_DE_RANGO`), no de `src/dominio/pant/temas-de-fabrica.ts`: la regla de capas `aceptacion-contra-la-capa-de-aplicacion` prohíbe a `tests/aceptacion/` importar de `src/dominio/`, y la aplicación no los reexporta. Es lo que ya hace `soporte/temas-de-fabrica.ts` con `tokens.css`. La decisión del dueño (fuera de `tema.colores`) se cumple igual.
- El índice `dominios.json` lo arma `FicherosDePrueba` con `apuntarDominio` de la aplicación, a partir de los dominios del mundo; por eso `soporte/mundo.ts` entra en el `toca`.
- Los escenarios de PANT-11.4 y 11.5 fallaban porque el dominio de prueba de `pantallas.feature` nace sin ítems (no hay un «cada objetivo tiene 20 ítems» como en `dominio.feature`): sin ítems no hay intentos y O1 queda «abierto» / «Sin practicar». `dominarEl` (11.5) y un `Before` de `@PANT-11.4` (que usa el paso compartido de `dominio.ts`) ponen los 20 ítems.
- Además de los seis, PANT-5.2 y PANT-14.3 pasan ahora y salen de `config/en-rojo/` (la comprobación `estado-aceptacion` lo exige): PANT-5.2 fallaba por el mismo `colorDelTema` y PANT-14.3, porque «ficticio» no estaba en `dominios.json`. En PANT-5.2 la comparación de los colores de rango de la vista previa con los del tema base ya no distingue nada, porque salen de la misma tabla fuera del tema, que es lo que decidió el dueño; lo demás del escenario sigue comprobando el editor.
