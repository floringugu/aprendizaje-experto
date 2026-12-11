---
fase: aceptacion
area: CALI
depende: [specs-web-sin-practica]
toca: [tests/aceptacion/pasos/experimento.ts, tests/aceptacion/pasos/experimento-estudio-fuera.ts, tests/aceptacion/pasos/experimento-prueba.ts, tests/aceptacion/soporte/experimento*.ts, docs/tickets/cali-acept-experimento-app.md]
estado: abierto
---
# CALI: pasos del experimento de releer «en la app del móvil» (CALI-7, 8, 10.4 y 13.5)

**Qué:** deja con pasos los escenarios de `features/calibracion.feature` que `specs-web-sin-practica` reescribió para que empezar, cancelar y hacer el experimento de releer pase en la app del móvil y no en la web: CALI-7.1, 7.2, 7.4, 8.1, 8.2, 8.3, 8.5, 8.7, 10.4 y 13.5. Sus pasos ahora llevan «en la app del móvil» (`Cuando en la app del móvil la persona empieza el experimento…`, `…abre la pantalla «Ajustes» de la app del móvil`, `…lo cancela desde «Ajustes» de la app del móvil`) y hay que casarlos en `tests/aceptacion/pasos/experimento.ts` (`:60`, `:107`, `:155`, `:183`, `:185`), `experimento-estudio-fuera.ts:197` y `experimento-prueba.ts:69`. Los que solo leen (CALI-7.3, 10.3, 11.7 y 11.8) no cambian. Los escenarios siguen en `config/en-rojo/` y deben pasar o fallar en rojo como antes.

**Hecho cuando:** los diez escenarios tienen todos sus pasos y fallan en rojo (`estado-aceptacion`), y la comprobación de la fase aceptacion en verde. Su impl lo cubre `docs/tickets/cali.md`, que el dueño divide, y debe tener en cuenta que el experimento se ofrece solo en la app.

**Leer primero:** `features/calibracion.feature`, reglas CALI-7, CALI-8 y CALI-10 (`git grep -n "en la app del móvil" -- features/calibracion.feature`); `tests/aceptacion/pasos/experimento.ts`; `docs/tickets/specs-web-sin-practica.md`, la duda de «Ajustes».

## Por qué

El dueño respondió el 12-12-2026 que se reescriben los escenarios de CALI (duda de `specs-web-sin-practica`). CALI está abierta y `cali-pasos` está hecho, así que cambiar el texto de un escenario deja sus pasos sin casar hasta que un ticket de aceptación los reescriba. No hace falta ticket impl aparte: `docs/tickets/cali.md` es el impl abierto de CALI.
