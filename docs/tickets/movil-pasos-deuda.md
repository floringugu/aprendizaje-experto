---
fase: aceptacion
area: MOVI
depende: [movil-contrato-deuda]
toca: [tests/aceptacion/pasos/movil-*.ts, tests/aceptacion/pasos/revision.ts, tests/aceptacion/soporte/movil-*.ts, tests/aceptacion/soporte/mundo.ts, tests/aceptacion/soporte/marcas-de-revision.ts, docs/deuda-diseno.md, docs/tickets/movil-pasos-deuda.md]
estado: abierto
---
# MOVI: los pasos del móvil sin copias, sin cadenas de `if` y con un fichero por tema (deudas D-MOVI-8, 9, 11, 13 y 14)

**Qué:** pagar las partidas de `docs/deuda-diseno.md` que solo están en las pruebas de aceptación de MOVI. D-MOVI-8: las ayudas `camposDePeticionDeCorregir` y `esperarAlServicioYRecoger` en `soporte/`, y una sola tabla de pantalla a marca en `tests/aceptacion/soporte/marcas-de-revision.ts`, que usan `pasos/movil-revisar.ts` y `pasos/revision.ts`. D-MOVI-9: una tabla de acción a función en lugar de las cadenas de `if` de `pasos/movil-reglas.ts`, el corte de conexión de MOVI-9 hecho en su `When` y no en un `Before`, una comprobación observable de que el servicio no escucha en ningún puerto, y `NubeDelEmulador` reutilizando `comoDocumentos`. D-MOVI-11, su parte de las pruebas: los ficheros de pasos `-servicio` y `-resultado` se reparten por tema (reservados, idempotencia, acciones, ver la fuente), `encolarBorradorDevueltoAlMovil` se renombra o se parte, y el `20_000` lleva nombre. D-MOVI-13: un predicado `servicioEnMarcha(actual)` en `soporte/movil-nube.ts`, que actualizan `arrancar` y `apagar`, en lugar de los cinco `!== undefined`. D-MOVI-14: `programarRepaso(actual, {items, fecha, personas})` en `soporte/movil-practica.ts` y un método `Mundo.aplicarElInstanteDeclarado()`. Solo refactoriza las pruebas: no toca `src/` y ningún escenario cambia de estado.

**Hecho cuando:** D-MOVI-8, 9, 11, 13 y 14 salen de la tabla de `docs/deuda-diseno.md`; los escenarios MOVI en verde siguen en verde, los de `config/en-rojo/` siguen allí y los de MATE que usan `pasos/revision.ts` siguen en verde; y la comprobación de la fase aceptacion da verde.

**Leer primero:** las filas D-MOVI-8, 9, 11, 13 y 14 de `docs/deuda-diseno.md` (`git grep -n "D-MOVI-" -- docs/deuda-diseno.md`), con los ficheros y líneas de su columna «Dónde», que `movil-contrato-deuda` pudo mover (búscalos por nombre); en especial `tests/aceptacion/pasos/movil-reglas.ts:75-142`, `tests/aceptacion/soporte/movil-nube.ts:27-30` y `tests/aceptacion/soporte/mundo.ts:286-289`.

## Por qué

La revisión de `movil-pasos` (PR #353, 13-12-2026) dejó estas cinco partidas en las pruebas de MOVI. Los `campos` de una petición de corregir están copiados tres veces, «esperar al servicio y recoger» cinco y la tabla de marcas tres (D-MOVI-8). Y un escenario nuevo que mezcle un servicio parado con `encolarBorradorDevueltoAlMovil` se saltaría el `arrancar()` (D-MOVI-13). `movil-servidor` y `movil-practica` sacarán del rojo los escenarios que usan estos pasos.

## Decisiones del dueño (13-12-2026)

Entrevista del orquestador con `/grill-tickets`, tras la revisión de `movil-pasos`; el reparto de las once partidas está en la decisión 1 de `docs/tickets/movil-contrato-deuda.md`.

1. **Va después de `movil-contrato-deuda`**, porque los dos tocan `tests/aceptacion/soporte/movil-*.ts` y `tests/aceptacion/pasos/movil-*.ts`, **y a la vez que `movil-servidor`**: este no toca `src/`, y `movil-servidor` (impl) no toca `tests/aceptacion/`.
2. **Fase aceptacion**, porque todo está en `tests/aceptacion/`.
3. **D-MOVI-10 no va aquí**: la paga `deuda-hora-escenarios`, después de este.
4. **Sonnet.**

## Detalle

- Si una partida pide tocar `src/`, no se toca: va a «## Dudas».
- En «Por área» de `docs/deuda-diseno.md`, las partidas pagadas se anotan en la línea de MOVI.
