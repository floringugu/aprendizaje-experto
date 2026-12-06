---
fase: aceptacion
area: INTE
depende: []
toca: [tests/aceptacion/pasos/reintentos.ts, tests/aceptacion/pasos/intercalado.ts, tests/aceptacion/soporte/, docs/tickets/recu-pasos-intercalada.md]
estado: abierto
---
# El paso de RECU-6.8 falla el ítem en una sesión intercalada de verdad

**Qué:** `fallarEnIntercalada` (`tests/aceptacion/pasos/reintentos.ts:276-285`) pide una sesión del grupo G1 sin poner la fase intermedia y sin dominar ningún objetivo. Desde `inte`, la app rechaza esa petición (decisión 1), así que las dos filas «en una sesión intercalada» de RECU-6.8 fallarían. El paso tiene que preparar lo mismo que los antecedentes de `features/intercalado.feature` antes de pedir la sesión: la fase de intercalado configurada «intermedio», la persona en la fase «intermedio» y dominados los objetivos del grupo, incluido el del ítem, para que entre en la mezcla (INTE-4.1). Reutiliza los ayudantes de `tests/aceptacion/pasos/intercalado.ts` (p. ej. el de `:82`, «que {objetivo} queda dominado»). No cambia `features/` ni `src/`.

**Hecho cuando:** `fallarEnIntercalada` ya no pide una sesión de grupo fuera de la fase intermedia ni con objetivos sin dominar; RECU-6.8 pasa entero (`npx cucumber-js --profile area --tags '@RECU-6.8'`) con el código de `origin/main`; y `make check` da verde.

**Leer primero:** `features/recuperacion.feature:337` (RECU-6.8); `tests/aceptacion/pasos/reintentos.ts:260-290`; `tests/aceptacion/pasos/intercalado.ts`, los pasos de los antecedentes y el de `:82`; `features/intercalado.feature:25-35` (INTE-1) y `:86-96` (INTE-4); `docs/tickets/inte.md`, «## Dudas»; `docs/tickets/recu-pasos-reintentos-aridad.md`, un arreglo vecino de los pasos de RECU.

## Por qué

El carril `inte` lo encontró al conectar la regla del intercalado a la sesión: la regla no da mezcla fuera de la fase intermedia (INTE-1.1) ni con objetivos sin dominar (INTE-4.1), y el paso de RECU-6.8 pide justo eso. Hoy pasa porque `sesionIntercalada` (`src/aplicacion/recu/practica.ts:70-95`) mezcla cualquier grupo.

Va en el área INTE, no en RECU: RECU está cerrada y sin pendientes, y `make abrir` solo deja entrar en un área cerrada a aceptacion si tiene pendientes (plan §6, «Pendientes de un área cerrada»). RECU-6.8 no cambia y sigue en verde durante todo el arreglo; cambia la preparación que pide la regla de INTE (INTE-1.1, INTE-4.1). Es lo que hizo `plan-pasos-repasos`, que arregló un paso de RECU-6.7 desde PLAN.

## Decisiones del dueño (06-12-2026)

1. **Fuera de la fase intermedia no hay sesión de grupo.** La app rechaza la petición; lo programa `inte`. El dueño eligió «Rechazar y arreglar el paso (recomendado)» frente a presentar el grupo por bloques, que añadía una conducta que no pide ninguna regla.
2. **El paso se arregla en este ticket, antes de que `inte` abra su PR.** Así RECU-6.8 se prueba en una sesión intercalada de verdad.
