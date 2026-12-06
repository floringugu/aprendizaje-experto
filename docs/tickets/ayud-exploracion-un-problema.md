---
fase: impl
area: AYUD
depende: [specs-exploracion-un-problema, ayud-pasos-un-problema]
toca: [src/dominio/ayud/primera-sesion.ts, tests/unidad/dominio/ayud/primera-sesion.test.ts, config/en-rojo/AYUD-5.9, docs/tickets/ayud-exploracion-un-problema.md, docs/deuda-diseno.md]
estado: abierto
---
# AYUD: sin exploración cuando el objetivo tiene un solo problema

**Qué:** el código de la regla que añade `specs-exploracion-un-problema` a la regla 5 de `features/ayuda.feature`. Si el objetivo tiene un solo problema, `ordenarPrimeraSesion` (`src/dominio/ayud/primera-sesion.ts:76`) no pone intento de exploración, igual que hace hoy con un objetivo sin problemas (AYUD-5.7). Ya recibe los ítems y `esProblema`, así que no necesita datos nuevos. AYUD-5.9, el escenario nuevo, sale del rojo y se borra `config/en-rojo/AYUD-5.9`. D-AYUD-1 pasa a pagada en `docs/deuda-diseno.md`, como las demás partidas pagadas.

**Hecho cuando:** AYUD-5.9 pasa y `config/en-rojo/AYUD-5.9` está borrado; los demás escenarios de AYUD-5 siguen como estaban; hay un test unitario con un objetivo de un solo problema en cada fase; D-AYUD-1 está pagada; `make check` da verde; y el PR está fusionado.

**Leer primero:** la regla 5 de `features/ayuda.feature` (`git grep -n "un intento de exploración" -- features/ayuda.feature`) y AYUD-5.9; `docs/tickets/specs-exploracion-un-problema.md`; `src/dominio/ayud/primera-sesion.ts`; `tests/unidad/dominio/ayud/primera-sesion.test.ts`; D-AYUD-1 en `docs/deuda-diseno.md`.

## Por qué

Con un solo problema, la primera sesión en fase intermedia o avanzada se queda en la instrucción, sin ejemplo ni práctica (D-AYUD-1). El dueño cambió la regla el 06-12-2026.

## Decisiones del dueño (06-12-2026)

1. **Un ticket de código propio, pequeño**, que se lanza en cuanto se fusiona la especificación, sin esperar a BUCL ni al cierre de AYUD. `ayud-cierre` lo espera.

## Dudas

**AYUD-5.9 no puede salir del rojo todavía: su paso «que O4 solo tiene un ítem de tipo «problema»» no existe, y no hay ticket aceptacion que lo escriba. ¿Quién lo escribe?** Respuesta (dueño, 06-12-2026): un ticket de pasos pequeño, `ayud-pasos-un-problema`, escribe el paso, saca AYUD-5.9 del rojo y pasa este ticket a `estado: hecho`; `ayud-cierre` lo espera.
- **Hallazgo.** El código está hecho: `ordenarPrimeraSesion` no pone exploración con un solo problema, con tests unitarios en las dos fases (`tests/unidad/dominio/ayud/primera-sesion.test.ts`, `@AYUD-5.9`), y `make check` da verde. Pero `npx cucumber-js --profile area --name "Un objetivo con un solo problema"` deja el paso sin definir (pendiente): ni `tests/aceptacion/pasos/` ni `docs/tickets/` tienen nada para él. La duda de `specs-exploracion-un-problema` («¿quién escribe sus pasos?») sigue sin respuesta, y su propuesta dice que ese paso debe fusionarse antes de quitar el escenario del rojo. Un carril impl no toca `tests/aceptacion/` (CLAUDE.md, «Rutas por fase»).
- **Propuesta (recomendada).** Un ticket aceptacion pequeño que escriba el paso con `reemplazarItems` (un solo ítem `problema`) en `tests/aceptacion/pasos/ayuda-prepreguntas.ts`, y que `ayud-cierre` lo espere. Con él fusionado, este ticket vuelve a abrirse en un carril, borra `config/en-rojo/AYUD-5.9` y se marca `estado: hecho`. Este PR deja `config/en-rojo/AYUD-5.9` y el ticket en `abierto` para no dejar un escenario pendiente fuera del rojo.
- **Alternativa.** Borrar `config/en-rojo/AYUD-5.9` ya, en este mismo ticket, y dejar que el paso lo exija `make cerrar-area` en `ayud-cierre`. Es más rápido, pero el escenario queda pendiente sin ticket que lo cubra hasta el cierre.
