---
fase: specs
area: AYUD
depende: []
toca: [features/ayuda.feature, config/en-rojo/AYUD-5.9, docs/tickets/specs-exploracion-un-problema.md]
estado: hecho
---
# Un objetivo con un solo problema no lo gasta en la exploración

**Qué:** en las fases intermedia y avanzada, la primera sesión de un objetivo nuevo empieza con un intento de exploración (regla 5, `features/ayuda.feature:209`). Si el objetivo tiene un solo problema, la exploración se lo lleva. Como un ítem no sale dos veces en la misma sesión, después de la instrucción ya no queda ejemplo ni problema (D-AYUD-1 en `docs/deuda-diseno.md`). El dueño decidió que en ese caso no hay exploración. Así, la primera sesión se ordena igual que la de un objetivo sin problemas (AYUD-5.7): empieza por la instrucción, y lo que viene después sigue las reglas de siempre. Escríbelo en el texto de la regla 5, junto a la frase de AYUD-5.7 («Un objetivo sin ítems de tipo «problema» no tiene intento de exploración»), con su porqué: el único problema hace falta para el ejemplo y la práctica. Añade el escenario AYUD-5.9, el siguiente id libre de la regla (hoy el último es AYUD-5.8, `features/ayuda.feature:309`; si al empezar ya existe un 5.9, usa el siguiente libre y cámbialo también en `toca`), con la etiqueta `@extrapolacion`, porque el informe no dice cuántos problemas hacen falta. Usa frases de pasos que ya existan, como las de AYUD-5.7. Si hace falta una frase nueva, escríbela en «## Dudas»: sus pasos son de la fase aceptación. Crea vacío el fichero del escenario nuevo en `config/en-rojo/`, porque el código de hoy aún hace lo contrario.

**Hecho cuando:** la regla 5 dice el caso y su porqué; el escenario nuevo existe con `@extrapolacion` y su fichero está en `config/en-rojo/`; la comprobación de la fase specs da verde; y el dueño ha fusionado el PR, porque `features/` tiene dueño (`.github/CODEOWNERS`).

**Leer primero:** `features/ayuda.feature:209-317` (la regla 5, con AYUD-5.7 en la línea 301); D-AYUD-1 en `docs/deuda-diseno.md` (`git grep -n "D-AYUD-1" -- docs/deuda-diseno.md`); la duda (c) de `docs/tickets/ayud-primera-sesion.md`; `src/dominio/ayud/primera-sesion.ts:76-95` (cómo se elige hoy la exploración).

## Por qué

`ayud-primera-sesion` (PR #189) encontró el caso y lo anotó como D-AYUD-1. Con un solo problema, la primera sesión en fase intermedia o avanzada se queda en la instrucción, sin ejemplo ni práctica.

## Decisiones del dueño (06-12-2026)

1. **Sin exploración si el objetivo tiene un solo problema.** Ese problema queda para el ejemplo y la práctica, como cuando no hay exploración.
2. **El código lo cambia otro ticket**, `ayud-exploracion-un-problema`, que se lanza cuando se fusione este.

## Dudas

**AYUD-5.9 usa una frase de paso nueva: ¿quién escribe sus pasos, y con qué ticket?** Respuesta (dueño, 06-12-2026): el ticket de pasos `ayud-pasos-un-problema`, como en la propuesta.
- **Hallazgo.** Ninguna frase existente deja a un objetivo con un solo problema (`tests/aceptacion/pasos/ayuda.ts:65` «tiene problemas» da varios; `ayuda-prepreguntas.ts:49` y `:72` reemplazan los ítems por hechos). El escenario usa «Dado que O4 solo tiene un ítem de tipo «problema»». Las otras frases del escenario ya existen (`ayuda-exploracion.ts:61` y `:65`, `ayuda-instruccion.ts:77`). Sus pasos son de la fase aceptación; el fichero `config/en-rojo/AYUD-5.9` ya cubre el rojo hasta entonces.
- **Propuesta (recomendada).** Un ticket aceptacion pequeño, hermano de `ayud-exploracion-un-problema`, que escriba el paso con `reemplazarItems` (un solo ítem `problema`) en `tests/aceptacion/pasos/ayuda-prepreguntas.ts`. Debe fusionarse antes de que el ticket de código quite el escenario del rojo.
- **Alternativa.** Reescribir el escenario con una frase existente: no hay ninguna que deje un solo problema, así que habría que cambiar un paso ya usado por otros escenarios.
