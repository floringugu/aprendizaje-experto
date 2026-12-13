---
fase: aceptacion
area: MOVI
depende: [movil-pasos]
toca: [src/aplicacion/movil/, src/aplicacion/mate/revision.ts, src/aplicacion/comun/dependencias.ts, tests/aceptacion/soporte/movil-*.ts, tests/aceptacion/soporte/nube-en-memoria.ts, tests/aceptacion/soporte/vista-de-la-nube.ts, tests/aceptacion/pasos/movil-*.ts, docs/deuda-diseno.md, docs/tickets/movil-contrato-deuda.md]
estado: abierto
---
# MOVI: el contrato del móvil, sin fugas ni tipos repetidos, antes del servicio (deudas D-MOVI-5, 6, 7 y 15)

**Qué:** pagar las cuatro partidas de `docs/deuda-diseno.md` que están en el contrato del móvil (`src/aplicacion/movil/`), antes de que `movil-servidor` construya el servicio encima. D-MOVI-5: `Nube.listar` deja de prometer un orden, y solo ordenan por `creada` el servicio, al leer las peticiones, y `peticionesDeLaNube`. D-MOVI-6 y D-MOVI-15: `rutas.ts` exporta el nombre de la subcolección de los trozos, `VERSION_DE_LA_COPIA` y `TIPO_CORREGIR`, `TIPO_REDACTAR` y `TIPO_REVISAR`, y los dobles y los pasos los usan en vez de escribirlos a mano; `decision` pasa a ser obligatoria en una petición de revisar. D-MOVI-7: el contrato del móvil reutiliza `Accion` y `Revision` de `src/aplicacion/mate/revision.ts`, `pedirBorradorEnElMovil` rechaza por un solo canal y se borra el adaptador de `tests/aceptacion/soporte/movil-revisar.ts`. Y la parte de `src/` de D-MOVI-11: los comentarios de `Dependencias.nube` (`src/aplicacion/comun/dependencias.ts:46`) y de `src/aplicacion/movil/servicio.ts:21` dicen que el servicio recibe la nube por argumento. Solo refactoriza: la app hace lo mismo y ningún escenario cambia de estado.

**Hecho cuando:** D-MOVI-5, 6, 7 y 15 salen de la tabla de `docs/deuda-diseno.md`, y la fila de D-MOVI-11 se queda solo con su parte de las pruebas, que paga `movil-pasos-deuda`; ningún fichero de `tests/aceptacion/` escribe a mano el nombre de la subcolección de los trozos, la versión de la copia ni un tipo de petición; el adaptador de `tests/aceptacion/soporte/movil-revisar.ts` ya no existe; los escenarios MOVI en verde siguen en verde y los de `config/en-rojo/` siguen allí; y la comprobación de la fase aceptacion da verde.

**Leer primero:** las filas D-MOVI-5, 6, 7, 11 y 15 de `docs/deuda-diseno.md` (`git grep -n "D-MOVI-" -- docs/deuda-diseno.md`) y su «Cómo se paga» (`docs/deuda-diseno.md:5`); `src/aplicacion/movil/rutas.ts`, `nube.ts:25`, `revisar.ts:25-36` y `redactar.ts:12-26`; `src/aplicacion/mate/revision.ts:61` y `:72`; `tests/aceptacion/soporte/movil-revisar.ts:57-85`; y `docs/areas/MOVI.md:60-70`.

## Por qué

La revisión de `movil-pasos` (PR #353, 13-12-2026) dejó once partidas de deuda en MOVI. Estas cuatro están en el contrato que usarán `movil-servidor` y `movil-practica`: pagadas después, habría que cambiar también el código nuevo del servicio. Hoy el contrato se reescribe a mano en cinco ficheros de prueba (D-MOVI-6), los tipos de petición en ocho sitios (D-MOVI-15), el orden de `listar` se aplica en tres sitios (D-MOVI-5), y un adaptador de prueba se inventa `reservado`, `tipo` y `aprobablesEnBloque` porque el móvil repite los tipos de MATE (D-MOVI-7).

## Decisiones del dueño (13-12-2026)

Entrevista del orquestador con `/grill-tickets`, tras la revisión de `movil-pasos`.

1. **La deuda de `movil-pasos` va en dos tickets y uno aparte.** Este paga el contrato (D-MOVI-5, 6, 7 y 15, y la parte de `src/` de la 11). `movil-pasos-deuda` paga lo que solo está en las pruebas (D-MOVI-8, 9, 13, 14 y la parte de pruebas de la 11). `deuda-hora-escenarios` paga D-MOVI-10, que toca los pasos de todas las áreas. D-MOVI-12 la paga `movil-servidor`, como propone su fila. Así cada ticket se queda en 10 rutas o menos (regla del dueño del 12-12-2026).
2. **Va antes de `movil-servidor`**, que pasa a depender de este, para que el servicio se escriba sobre el contrato limpio. No pueden ir a la vez, porque `movil-servidor` toca todo `src/`.
3. **Fase aceptacion**, porque impl no toca `tests/aceptacion/` («Rutas por fase» de `CLAUDE.md`) y cada partida tiene una mitad allí. `movil-pasos` escribió este mismo contrato en la fase aceptacion.
4. **Sonnet.**

## Detalle

- `src/aplicacion/mate/` es de un área cerrada. Si reutilizar `Accion` y `Revision` pide algo más que exportarlos, no se hace: va a «## Dudas».
- No toca `features/`. Si pagar una partida obliga a cambiar un escenario, la partida se queda y va a «## Dudas».
- En «Por área» de `docs/deuda-diseno.md`, las partidas pagadas se anotan en la línea de MOVI.
