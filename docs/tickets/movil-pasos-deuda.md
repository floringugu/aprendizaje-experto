---
fase: aceptacion
area: MOVI
depende: [movil-contrato-deuda]
toca: [tests/aceptacion/pasos/movil-*.ts, tests/aceptacion/pasos/revision.ts, tests/aceptacion/pasos/material-paginas-redactar.ts, tests/aceptacion/soporte/*movil*.ts, tests/aceptacion/soporte/mundo.ts, tests/aceptacion/soporte/marcas-de-revision.ts, tests/aceptacion/soporte/nube-en-memoria.ts, tests/aceptacion/soporte/tipos-de-parametro.ts, docs/deuda-diseno.md, docs/tickets/movil-pasos-deuda.md]
estado: hecho
---
# MOVI: los pasos del móvil sin copias, sin código muerto y con el estado en un sitio (deudas D-MOVI-8, 9, 11, 16, 18 a 21 y 23)

**Qué:** pagar las partidas de `docs/deuda-diseno.md` que solo están en las pruebas de aceptación de MOVI. D-MOVI-8: las ayudas `camposDePeticionDeCorregir` y `esperarAlServicioYRecoger` en `soporte/`, y una sola tabla de pantalla a marca en `tests/aceptacion/soporte/marcas-de-revision.ts`, que usan `pasos/movil-revisar.ts` y `pasos/revision.ts`. D-MOVI-9: una tabla de acción a función en lugar de las cadenas de `if` de `pasos/movil-reglas.ts`, el corte de conexión de MOVI-9 hecho en su `When` y no en un `Before`, una comprobación observable de que el servicio no escucha en ningún puerto, y `NubeDelEmulador` reutilizando `comoDocumentos`. D-MOVI-11, su parte de las pruebas: los ficheros de pasos `-servicio` y `-resultado` se reparten por tema (reservados, idempotencia, acciones, ver la fuente), `encolarBorradorDevueltoAlMovil` se renombra o se parte, y el `20_000` lleva nombre. D-MOVI-16: `Mundo.ahoraDeclarado()` y los métodos privados `contenidoAprobadoDelPc` y `dominiosDelPc`. D-MOVI-18: se borran `NubeEnMemoria.lotesAplicados`, `EscenarioMovil.clienteDelPreparador` y el envoltorio `comprobarIntentosEnLaNube`. D-MOVI-19: los pasos con el mismo cuerpo comparten función o texto opcional, con `materialDelDominioEnElMovil(actual)` y `volverLaConexion(actual)` en `soporte/`. D-MOVI-20: `EscenarioMovil` guarda `contenidoDelPc` y `dominiosDelPc` como campos, y el móvil de las pruebas deja de reescribir a mano los ficheros de la app. D-MOVI-21: el estado de un escenario MOVI pasa de los `WeakMap<Mundo, …>` de módulo a campos de `EscenarioMovil`, `listo()` aplica el instante declarado y `aplicacionDeMovil` usa `abrirLaApp()`. D-MOVI-23: un único tipo de parámetro para `documento_en_dominio` y `documento_para_dominio`, y `Trozo` extiende `RangoDePaginas` con otro nombre que no choque con los trozos de la nube. Solo refactoriza las pruebas: no toca `src/` y ningún escenario cambia de estado.

**Hecho cuando:** D-MOVI-8, 9, 11, 16, 18, 19, 20, 21 y 23 salen de la tabla de `docs/deuda-diseno.md`; los escenarios MOVI en verde siguen en verde, los de `config/en-rojo/` siguen allí y los de MATE que usan `pasos/revision.ts` siguen en verde; y la comprobación de la fase aceptacion da verde.

**Leer primero:** las filas D-MOVI-8, 9, 11, 16 y 18 a 23 de `docs/deuda-diseno.md` (`git grep -n "D-MOVI-" -- docs/deuda-diseno.md`), con los ficheros y líneas de su columna «Dónde», que `movil-contrato-deuda` pudo mover (búscalos por nombre); en especial `tests/aceptacion/soporte/escenario-movil.ts`, `tests/aceptacion/soporte/mundo.ts`, `tests/aceptacion/pasos/movil-reglas.ts` y `tests/aceptacion/soporte/movil-nube.ts`.

## Por qué

La revisión de `movil-pasos` (PR #353, 13-12-2026) dejó estas partidas en las pruebas de MOVI. Los `campos` de una petición de corregir están copiados tres veces, «esperar al servicio y recoger» cinco y la tabla de marcas tres (D-MOVI-8). El estado de un escenario está repartido entre `EscenarioMovil` y siete `WeakMap` de módulo, y `listo()` no aplica el instante declarado mientras `listoAsincrono` sí (D-MOVI-21). `movil-servidor` y `movil-practica` sacarán del rojo los escenarios que usan estos pasos.

## Decisiones del dueño (13-12-2026)

Entrevista del orquestador con `/grill-tickets`, tras la revisión de `movil-pasos`; el reparto de las partidas está en las decisiones 1 y 5 de `docs/tickets/movil-contrato-deuda.md`.

1. **Va después de `movil-contrato-deuda`**, porque los dos tocan `tests/aceptacion/soporte/*movil*.ts` y `tests/aceptacion/pasos/movil-*.ts`, **y a la vez que `movil-servidor`**: este no toca `src/`, y `movil-servidor` (impl) no toca `tests/aceptacion/`.
2. **Fase aceptacion**, porque todo está en `tests/aceptacion/`.
3. **D-MOVI-10 no va aquí**: la paga `deuda-hora-escenarios`, después de este.
4. **Sonnet.**
5. **Las partidas de la cuarta revisión de `movil-pasos` que solo están en las pruebas vienen aquí** (D-MOVI-16 y 18 a 21 y 23), por la misma regla. El dueño decidió fusionar el PR #353 sin más rondas de revisión. D-MOVI-13 y 14 salen de este ticket porque ya las pagó `movil-pasos`.
6. **D-MOVI-20: solo los campos.** `EscenarioMovil` guarda `contenidoDelPc` y `dominiosDelPc`. El móvil de las pruebas sigue empezando con datos, no con el almacenamiento vacío, porque hoy ningún escenario de MOVI pasa de su primer paso y el cambio no se podría comprobar. Lo demás queda en la fila de D-MOVI-20, reescrita. Esto sustituye lo que dice el «Detalle» sobre esa partida.
7. **D-MOVI-9: el corte de conexión de MOVI-9.4 se queda en el `Before`**, con una constante con nombre. La tabla de acciones, la comprobación observable del puerto y `NubeDelEmulador` con `comoDocumentos` sí se hacen. Lo que no se hace queda en la fila de D-MOVI-9, reescrita.

## Detalle

- Si una partida pide tocar `src/`, no se toca: va a «## Dudas». En D-MOVI-20, de las dos salidas que da su fila se elige la que no toca `src/` (el móvil de las pruebas empieza con un almacenamiento vacío). Exportar las rutas de los ficheros de la app pediría tocar `src/aplicacion/comun/`, que es de áreas cerradas.
- En «Por área» de `docs/deuda-diseno.md`, las partidas pagadas se anotan en la línea de MOVI.
