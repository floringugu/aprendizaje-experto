---
fase: aceptacion
area: CALI
depende: [cali-acept-siluetas]
toca: [tests/aceptacion/soporte/planificador.ts, tests/aceptacion/soporte/tarjetas.ts, tests/aceptacion/soporte/instrumentacion.ts, tests/aceptacion/soporte/nombres-objetivos.ts, config/en-rojo/CALI-3.2, config/en-rojo/CALI-5.5, config/en-rojo/CALI-5.6, config/en-rojo/CALI-5.10, config/en-rojo/CALI-6.4, docs/tickets/cali-acept-tarjetas.md]
estado: abierto
---
# CALI: el soporte de aceptación de CALI-3.2, 5.5, 5.6, 5.10 y 6.4

**Qué:** arregla cuatro fallos del soporte de `tests/aceptacion/` que dejan en rojo cinco escenarios de CALI aunque el código de `cali` ya los cumple. (1) CALI-3.2: el FSRS de prueba (`PlanificadorFsrsDePrueba` en `soporte/planificador.ts:33`) recalcula siempre desde `ahora`, y el paso 4 del bucle mueve así las fechas de repaso de quien ve las pantallas; que `programar` guarde en su tarjeta el momento del repaso y `recalcular` cuente desde él (`last_review`, o desde `ahora` si la tarjeta no lo tiene), como `recalcularConFsrs` de `src/infraestructura/plan/planificador-fsrs.ts:68`. (2) CALI-5.5 y 5.10: `ejecutarLosPlanes` (`soporte/tarjetas.ts:~275`) responde los ítems con solo exploración o prepregunta únicamente con ese contexto, que no es intento del ítem; que además tengan un intento de práctica con confianza baja (< 80), para que el objetivo se domine y `iniciarSesion retencion` lo acepte. (3) CALI-5.6: `abrirLaTarjeta` (`soporte/instrumentacion.ts:135`) solo ve la pantalla si `actual.bucle.resultado` es `undefined`; basta `!hayResultado(actual)`. (4) CALI-6.4: `nombrarObjetivo` (`soporte/nombres-objetivos.ts`) deja solo el `nombre`, y la aplicación enseña el del contenido solo si lleva también `icono` (MATE-10.12); que deje además un icono del catálogo si el objetivo no lo tiene. No toca `src/` ni `features/`; borra de `config/en-rojo/` los ficheros de CALI-3.2, 5.5, 5.6, 5.10 y 6.4, porque pasan (decisión del dueño, 13-12-2026, en «Dudas»).

**Hecho cuando:** con el código de `cali` en `main`, `npx cucumber-js --profile area --tags '@CALI-3.2 or @CALI-5.5 or @CALI-5.6 or @CALI-5.10 or @CALI-6.4'` da los cinco en verde y el resto de escenarios de `@CALI-1` a `@CALI-6` sigue como estaba, y la comprobación de la fase aceptacion da verde.

**Leer primero:** la sección «## Dudas» de `docs/tickets/cali.md` (hallazgo de cada arreglo, con su fichero y su línea); `tests/aceptacion/soporte/planificador.ts`; `src/infraestructura/plan/planificador-fsrs.ts:63-76`; `tests/aceptacion/soporte/tarjetas.ts` (`ejecutarLosPlanes`); `tests/aceptacion/soporte/instrumentacion.ts` (`abrirLaTarjeta`); `tests/aceptacion/soporte/nombres-objetivos.ts`.

## Por qué

El carril `cali` (PR #339) dejó el código de CALI-1 a CALI-6 listo. Con arreglos temporales en cada soporte, ya revertidos, solo fallan estos cinco escenarios, y los cinco por `tests/aceptacion/`, que un carril impl no puede tocar. El dueño decidió el 12-12-2026 que `cali` se queda abierto hasta que pasen, y que el FSRS de prueba se arregle así (respuesta a la duda CALI-3.2 de `docs/tickets/cali.md`) y no cambiando cómo se programan los repasos.

## Dudas

**¿Quién saca de `config/en-rojo/` los cinco escenarios, este ticket o `cali`?** Respuesta (dueño, 13-12-2026): opción 1. El PR de este carril quita de `config/en-rojo/` las cinco marcas (CALI-3.2, 5.5, 5.6, 5.10 y 6.4) junto con el arreglo de los tests; después el ticket `cali` solo se pone como hecho.
- **Hallazgo.** Los cuatro arreglos del soporte están hechos y los cinco escenarios pasan: `npx cucumber-js --profile area --tags '@CALI-3.2 or @CALI-5.5 or @CALI-5.6 or @CALI-5.10 or @CALI-6.4'` da 5 de 5, y los 49 de `@CALI-1` a `@CALI-6` pasan. Pero `make check-aceptacion` falla en `estado-aceptacion`: «@CALI-3.2, 5.5, 5.6, 5.10 y 6.4 no falla», porque siguen en `config/en-rojo/` (`CALI-3.2`, `CALI-5.5`, `CALI-5.6`, `CALI-5.10`, `CALI-6.4`). El hook del push no deja abrir el PR con la comprobación en rojo, y el «Hecho cuando» de este ticket pide que dé verde. El ticket dice que esos ficheros los borra `cali`, y `cali` los tiene en su `toca` (`config/en-rojo/CALI-[1-6].*`) y depende de este ticket: ninguno de los dos puede avanzar solo.
- **Propuesta (recomendada).** Este PR borra los cinco ficheros de `config/en-rojo/` (se añaden al `toca` de este ticket). Es la misma lista de borrados que le quedaba a `cali`, así que no hay conflicto al fusionar, y la CI de este PR comprueba que los cinco pasan. `cali` solo pondría `estado: hecho`.
- **Alternativa.** Un PR de `cali` (impl) que borre los cinco a la vez que pone el código: necesita que este PR esté fusionado, pero este no puede abrirse con la comprobación en rojo; solo sirve si el dueño la salta con el bypass.
