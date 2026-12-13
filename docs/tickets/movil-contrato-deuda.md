---
fase: aceptacion
area: MOVI
depende: [movil-pasos]
toca: [src/aplicacion/movil/, src/aplicacion/mate/revision.ts, src/aplicacion/comun/dependencias.ts, src/aplicacion/comun/aplicacion.ts, tests/aceptacion/soporte/*movil*.ts, tests/aceptacion/soporte/nube-en-memoria.ts, tests/aceptacion/soporte/vista-de-la-nube.ts, tests/aceptacion/soporte/mundo.ts, tests/aceptacion/pasos/movil-*.ts, docs/deuda-diseno.md, docs/tickets/movil-contrato-deuda.md]
estado: hecho
---
# MOVI: el contrato del móvil, sin fugas ni tipos repetidos, antes del servicio (deudas D-MOVI-5, 6, 7, 17 y 22)

**Qué:** pagar las partidas de `docs/deuda-diseno.md` que están en el contrato del móvil (`src/aplicacion/movil/`), antes de que `movil-servidor` construya el servicio encima. D-MOVI-5: `Nube.listar` deja de prometer un orden, y solo ordenan por `creada` el servicio, al leer las peticiones, y `peticionesDeLaNube`. D-MOVI-6: `rutas.ts` exporta el nombre de la subcolección de los trozos y `VERSION_DE_LA_COPIA`, y los dobles y los pasos los usan en vez de escribirlos a mano. D-MOVI-7: el contrato del móvil reutiliza `Accion` y `Revision` de `src/aplicacion/mate/revision.ts`, `pedirBorradorEnElMovil` rechaza por un solo canal y se borra el adaptador de `tests/aceptacion/soporte/movil-revisar.ts`. D-MOVI-17: el formato del documento de material de la nube (`{huella, contenido}`) y qué es `huella` quedan escritos junto a `rutaDelMaterial`, y las pruebas lo construyen con una sola función. D-MOVI-22: `DependenciasDelMovil` con `nube` y `notificaciones` obligatorias, uniones literales derivadas de las constantes para `EstadoDeSincronizacion.resultado` y `PeticionDeLaNube.estado`, un tipo común para `MaterialDelMovil` y `BorradorEnElMovil`, y `CAUSA_SIN_MATERIAL` en lugar de `MOTIVO_SIN_MATERIAL`. Y la parte de `src/` de D-MOVI-11: los comentarios de `Dependencias.nube` (`src/aplicacion/comun/dependencias.ts`) y de `src/aplicacion/movil/servicio.ts` dicen que el servicio recibe la nube por argumento. Solo refactoriza: la app hace lo mismo y ningún escenario cambia de estado.

**Hecho cuando:** D-MOVI-5, 6, 7, 17 y 22 salen de la tabla de `docs/deuda-diseno.md`, y la fila de D-MOVI-11 se queda solo con su parte de las pruebas, que paga `movil-pasos-deuda`; ningún fichero de `tests/aceptacion/` escribe a mano el nombre de la subcolección de los trozos, la versión de la copia ni el documento de material; el adaptador de `tests/aceptacion/soporte/movil-revisar.ts` ya no existe; los escenarios MOVI en verde siguen en verde y los de `config/en-rojo/` siguen allí; y la comprobación de la fase aceptacion da verde.

**Leer primero:** las filas D-MOVI-5, 6, 7, 11, 17 y 22 de `docs/deuda-diseno.md` (`git grep -n "D-MOVI-" -- docs/deuda-diseno.md`), con los ficheros y líneas de su columna «Dónde», y su «Cómo se paga» (`docs/deuda-diseno.md:5`); en especial `src/aplicacion/movil/rutas.ts`, `src/aplicacion/movil/revisar.ts`, `src/aplicacion/movil/redactar.ts`, `src/aplicacion/mate/revision.ts:61` y `:72`, `tests/aceptacion/soporte/movil-revisar.ts`, y `docs/areas/MOVI.md:60-70`.

## Por qué

La revisión de `movil-pasos` (PR #353, 13-12-2026) dejó en MOVI las partidas D-MOVI-5 a 12 y 16 a 23, y el propio PR pagó la 13, la 14 y la 15. Estas cinco están en el contrato que usarán `movil-servidor` y `movil-practica`: pagadas después, habría que cambiar también el código nuevo del servicio. Hoy el contrato se reescribe a mano en cinco ficheros de prueba (D-MOVI-6), el orden de `listar` se aplica en tres sitios (D-MOVI-5), un adaptador de prueba se inventa `reservado`, `tipo` y `aprobablesEnBloque` porque el móvil repite los tipos de MATE (D-MOVI-7), el documento de material solo está definido en las pruebas (D-MOVI-17), y los tipos del contrato no dicen sus valores válidos (D-MOVI-22).

## Decisiones del dueño (13-12-2026)

Entrevista del orquestador con `/grill-tickets`, tras la revisión de `movil-pasos`.

1. **La deuda de `movil-pasos` va en dos tickets y uno aparte.** Este paga el contrato (D-MOVI-5, 6, 7, 17 y 22, y la parte de `src/` de la 11). `movil-pasos-deuda` paga lo que solo está en las pruebas (D-MOVI-8, 9, 16, 18, 19, 20, 21, 23 y la parte de pruebas de la 11). `deuda-hora-escenarios` paga D-MOVI-10, que toca los pasos de todas las áreas. D-MOVI-12 la paga `movil-servidor`, como propone su fila. Así cada ticket se queda en 10 rutas o menos (regla del dueño del 12-12-2026).
2. **Va antes de `movil-servidor`**, que pasa a depender de este, para que el servicio se escriba sobre el contrato limpio. No pueden ir a la vez, porque `movil-servidor` toca todo `src/`.
3. **Fase aceptacion**, porque impl no toca `tests/aceptacion/` («Rutas por fase» de `CLAUDE.md`) y cada partida tiene una mitad allí. `movil-pasos` escribió este mismo contrato en la fase aceptacion.
4. **Sonnet.**
5. **Las partidas de la cuarta revisión de `movil-pasos` siguen el mismo reparto.** El dueño decidió fusionar el PR #353 sin más rondas de revisión. Lo del contrato viene aquí (D-MOVI-17 y 22) y lo de las pruebas va a `movil-pasos-deuda`. D-MOVI-15 sale de este ticket porque ya la pagó `movil-pasos`.

## Detalle

- `src/aplicacion/mate/` es de un área cerrada. Si reutilizar `Accion` y `Revision` pide algo más que exportarlos, no se hace: va a «## Dudas».
- No toca `features/`. Si pagar una partida obliga a cambiar un escenario, la partida se queda y va a «## Dudas».
- En «Por área» de `docs/deuda-diseno.md`, las partidas pagadas se anotan en la línea de MOVI.
