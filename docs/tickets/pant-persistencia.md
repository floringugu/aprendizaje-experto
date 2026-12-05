---
fase: impl
area: PANT
depende: [pant, pant-pasos, MAST, plan, mate-num-borrador, mate-primer-release]
toca: [src/aplicacion/comun/aplicacion.ts, src/aplicacion/comun/estado.ts, src/aplicacion/comun/estado-partes.ts, src/aplicacion/mast/estado-avance.ts, src/aplicacion/diag/estado-respuestas.ts, src/aplicacion/ayud/estado-ayuda.ts, src/aplicacion/plan/estado-repasos.ts, src/aplicacion/comun/persistencia.ts, tests/unidad/aplicacion/comun/persistencia*.test.ts, tests/unidad/aplicacion/comun/persistencia-fabricas.ts, tests/unidad/aplicacion/mast/estado-*.test.ts, tests/unidad/aplicacion/diag/estado-*.test.ts, tests/unidad/aplicacion/ayud/estado-*.test.ts, tests/unidad/aplicacion/plan/estado-*.test.ts, tests/unidad/aplicacion/recu/estado-*.test.ts, docs/tickets/pant-persistencia.md, docs/deuda-diseno.md]
estado: abierto
---
# PANT: el progreso sobrevive a un reinicio (PANT-2)

**Qué:** la «Persistencia del progreso» del «Mecanismo» de `docs/areas/PANT.md`: `abrirAplicacion(dependencias)`, hoy `sinImplementar`, carga `progreso.json` y lo guarda; `EstadoPersona` lleva el contador `cambios`, con un getter en cada parte que se guarda (`respuestas`, `avance`, `ayuda` y, ahora que PLAN está cerrada, las tarjetas FSRS de `repasos`), y un envoltorio en todos los casos de uso guarda el fichero cuando el contador cambia, antes de devolver el resultado. Un fichero que no cumple el formato hace rechazar `abrirAplicacion`, sin pisarlo. `crearAplicacion` sigue en memoria. Sale del ticket `pant` (dividido el 30-11-2026) y hereda sus dependencias; espera a `pant`, que paga D9 en `estado.ts`.

**Hecho cuando:** PANT-2.1, PANT-2.2 y PANT-2.3 dan verde, con pruebas unitarias del formato de `progreso.json` (también que `ts-fsrs` reconstruye la tarjeta desde el JSON), y `make check` da verde.

**Leer primero:** «Persistencia del progreso (PANT-2)» en `docs/areas/PANT.md`; `features/pantallas.feature`, regla PANT-2; `src/aplicacion/comun/estado.ts` y `src/aplicacion/comun/estado-partes.ts`; `tests/aceptacion/pasos/pantallas.ts` y `Mundo.reiniciarServidor` en `tests/aceptacion/soporte/`.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). La persistencia es la parte que más toca el estado, y por eso va sola y después de la deuda.
