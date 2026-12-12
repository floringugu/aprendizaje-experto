---
fase: impl
area: CALI
depende: [cali, cali-acept-experimento-app, mate-iconos-datos, pant-pasos-iconos]
toca: [src/aplicacion/cali/, src/dominio/cali/, tests/unidad/aplicacion/cali/, tests/unidad/dominio/cali/, config/en-rojo/CALI-{7,8,9,13}.*, docs/deuda-diseno.md, docs/tickets/cali-experimento-estudio.md]
modelo: opus
estado: abierto
---
# CALI: el experimento de releer, del ofrecimiento al estudio de las dos mitades (CALI-7, 8, 9 y 13)

**Qué:** implementa la primera mitad del experimento de releer frente a recuperar. Se ofrece solo desde «Ajustes» (CALI-7). Usa ítems de un objetivo no dominado, repartidos al azar (CALI-8, con el nombre corto del objetivo en CALI-8.3). Las dos mitades se estudian en una sesión (CALI-9), y el modo releer solo existe en el experimento (CALI-13). También se puede cancelar. Son los casos de uso de `src/aplicacion/cali/casos-de-experimento.ts:7-14` que piden esas reglas: `consultarExperimento`, `repartirItems`, `empezarExperimento`, `consultarEstudio`, `verItemReleido`, `pasarAlSiguiente` y `cancelarExperimento`, hoy `sinImplementar`. `iniciarPrueba` queda para `cali-experimento-prueba`. Las reglas del experimento van en `src/dominio/cali/` como funciones puras, y los casos de uso solo las llaman. Antes de escribirlo, el módulo se diseña dos veces (plan §0, «Diseño de módulos»): la interfaz elegida y otra radicalmente distinta que se descarta, con su motivo, en una sección «## Diseño» de este ticket. El experimento se ofrece solo en la app del móvil; el bloqueo de la web es PANT-1.3 y lo hace `pant-impl-web-sin-practica`. Los intentos del experimento no cuentan en el bucle desde que `cali` pagó D-BUCL-9.

**Hecho cuando:** pasan los escenarios de CALI-7, 8, 9 y 13 (`npx cucumber-js --profile area --tags '@CALI-7 or @CALI-8 or @CALI-9 or @CALI-13'`), sus ficheros `config/en-rojo/` están borrados, y `make check` da verde, mutación incluida, sobre `src/dominio/cali/`.

**Leer primero:** `features/calibracion.feature`, las reglas de CALI-7 a CALI-9 y CALI-13 (`git grep -n "Regla:" -- features/calibracion.feature`); `src/aplicacion/cali/experimento.ts` y `casos-de-experimento.ts`; `tests/aceptacion/pasos/experimento.ts`, `experimento-reparto.ts`, `experimento-estudio.ts` y `experimento-estudio-fuera.ts`; `src/aplicacion/comun/sesiones.ts` (`QUE_HACE_CADA_CONTEXTO`); la tabla «Cómo se dividió (12-12-2026)» de `docs/tickets/cali.md`.

## Por qué

Medido el 12-12-2026 en `origin/main` (62a9f823): de los 46 escenarios en rojo de CALI-7 a CALI-13, 45 fallan con «Sin implementar», porque los 8 casos de uso del experimento son `sinImplementar` (`src/aplicacion/cali/casos-de-experimento.ts:7-14`), y 12 no tienen pasos hasta `cali-acept-experimento-app`. El experimento entero no cabe en una sesión sin relevo, así que se divide en el estudio (este ticket, 23 escenarios) y la prueba (`cali-experimento-prueba`, 23 escenarios).

## Decisiones del dueño (12-12-2026)

Las de la división, en `docs/tickets/cali.md`. Las de este ticket:

1. **En Opus**, porque diseña el módulo del experimento, que reparte su lógica por el dominio y los casos de uso.
2. **Solo la lógica.** Las pantallas del experimento en la app las hace `movil-calibracion`, sobre la maqueta de `movil-calibracion-maquetas`.
