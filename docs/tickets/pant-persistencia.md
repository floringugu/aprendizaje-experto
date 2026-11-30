---
fase: impl
area: PANT
depende: [pant, pant-pasos, MAST, plan, mate-num-borrador, mate-primer-release]
toca: [src/aplicacion/aplicacion.ts, src/aplicacion/estado.ts, src/aplicacion/estado-partes.ts, src/aplicacion/estado-avance.ts, src/aplicacion/estado-respuestas.ts, src/aplicacion/estado-ayuda.ts, src/aplicacion/estado-repasos.ts, src/aplicacion/persistencia.ts, tests/unidad/persistencia*.test.ts, tests/unidad/estado-*.test.ts, docs/tickets/pant-persistencia.md, docs/deuda-diseno.md]
estado: abierto
---
# PANT: el progreso sobrevive a un reinicio (PANT-2)

**Qué:** la «Persistencia del progreso» del «Mecanismo» de `docs/areas/PANT.md`: `abrirAplicacion(dependencias)`, hoy `sinImplementar`, carga `progreso.json` y lo guarda; `EstadoPersona` lleva el contador `cambios`, con un getter en cada parte que se guarda (`respuestas`, `avance`, `ayuda` y, ahora que PLAN está cerrada, las tarjetas FSRS de `repasos`), y un envoltorio en todos los casos de uso guarda el fichero cuando el contador cambia, antes de devolver el resultado. Un fichero que no cumple el formato hace rechazar `abrirAplicacion`, sin pisarlo. `crearAplicacion` sigue en memoria. Sale del ticket `pant` (dividido el 30-11-2026) y hereda sus dependencias; espera a `pant`, que paga D9 en `estado.ts`.

**Hecho cuando:** PANT-2.1, PANT-2.2 y PANT-2.3 dan verde, con pruebas unitarias del formato de `progreso.json` (también que `ts-fsrs` reconstruye la tarjeta desde el JSON), y `make check` da verde.

**Leer primero:** «Persistencia del progreso (PANT-2)» en `docs/areas/PANT.md`; `features/pantallas.feature`, regla PANT-2; `src/aplicacion/estado.ts` y `src/aplicacion/estado-partes.ts`; `tests/aceptacion/pasos/pantallas.ts` y `Mundo.reiniciarServidor` en `tests/aceptacion/soporte/`.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). La persistencia es la parte que más toca el estado, y por eso va sola y después de la deuda.
