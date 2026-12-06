---
fase: impl
area: AYUD
depende: [PANT, mast-pasos-fase-avanzada, ayud-pasos, ayud]
toca: [src/aplicacion/comun/sesiones.ts, src/aplicacion/recu/, src/dominio/recu/, src/dominio/ayud/primera-sesion.ts, tests/unidad/aplicacion/recu/, tests/unidad/dominio/recu/, tests/unidad/dominio/ayud/primera-sesion.test.ts, config/en-rojo/AYUD-4.*, config/en-rojo/AYUD-5.*, config/en-rojo/AYUD-7.1, config/en-rojo/AYUD-7.5, config/en-rojo/AYUD-8.*, docs/tickets/ayud-primera-sesion.md, docs/deuda-diseno.md]
estado: abierto
---
# AYUD: la primera sesión de un objetivo, con exploración, prepreguntas e instrucción

**Qué:** la segunda parte de la cadena de AYUD (`docs/tickets/ayud.md`, «Cómo se dividió»). La primera sesión de un objetivo no dominado muestra su instrucción, con su diagrama y su fuente, antes de cualquier ejemplo o problema (reglas 4 y 7); en las fases intermedia y avanzada empieza antes con un intento de exploración (regla 5), y en la intermedia, con las prepreguntas tras la exploración (regla 8). Cada uno se registra con su propio contexto y pide la confianza y da feedback como cualquier ítem. Rellena la `fuente` de `InstruccionPresentada`, que añadió `ayud`, para el «Ver en tu documento» de `ayud-pantallas`. El orden de la primera sesión es una regla del dominio (`src/dominio/ayud/primera-sesion.ts`); la sesión solo la aplica.

**Hecho cuando:** pasan AYUD-4.1, 4.2, 4.4, 5.1, 5.2, 5.3, 5.5, 5.7, 5.8, 7.1, 7.5, 8.1, 8.3 a 8.9, 8.11 y 8.13, y sus ficheros de `config/en-rojo/` están borrados (AYUD-5.6 y 8.12 siguen en rojo: necesitan el bucle semanal, decisión 3 de `ayud`); la interfaz elegida y la descartada están en «## Diseño» de este ticket; y `make check` da verde.

**Leer primero:** `features/ayuda.feature:148-316` (reglas 4 y 5), `:421-474` (regla 7) y `:476-632` (regla 8); la fila «Lo que entra del informe» del plan §0 (`docs/plan.md:71`); `config/parametros/numero_prepreguntas.json`; `src/aplicacion/comun/sesiones.ts:105-140`; `tests/aceptacion/pasos/ayuda-instruccion.ts`, `ayuda-exploracion.ts` y `ayuda-prepreguntas.ts`; «## Diseño» de `docs/tickets/ayud.md`.

## Por qué

Son 21 de los 43 escenarios en rojo de AYUD (`config/en-rojo/`), y todos cambian el orden en que `src/aplicacion/recu/practica.ts` monta la sesión, igual que `ayud`: por eso va después de ella (decisión 1 de `ayud`, 06-12-2026).

## Decisiones del dueño (06-12-2026)

1. **Va en cadena tras `ayud` y antes de `ayud-autoexplicacion`**, porque las tres cambian el fichero que monta la sesión (decisión 1 de `docs/tickets/ayud.md`).
2. **AYUD-5.6 y AYUD-8.12 no son de esta parte:** dicen que la exploración y las prepreguntas no cuentan para el ajuste semanal, y se comprueban con el bucle; salen del rojo en `ayud-cierre` (decisión 3 de `ayud`).
