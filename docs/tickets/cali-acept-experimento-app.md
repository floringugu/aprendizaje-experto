---
fase: aceptacion
area: CALI
depende: [specs-web-sin-practica]
toca: [tests/aceptacion/pasos/experimento.ts, tests/aceptacion/pasos/experimento-estudio-fuera.ts, tests/aceptacion/pasos/experimento-prueba.ts, tests/aceptacion/pasos/experimento-resultado.ts, tests/aceptacion/pasos/calibracion-tarjetas.ts, tests/aceptacion/soporte/experimento*.ts, tests/aceptacion/soporte/calibracion.ts, docs/tickets/cali-acept-experimento-app.md, docs/tickets/cali-acept-siluetas.md, docs/tickets/cali.md]
estado: hecho
---
# CALI: pasos del experimento de releer «en la app del móvil» (CALI-7, 8, 10.4 y 13.5)

**Qué:** deja con pasos los escenarios de `features/calibracion.feature` que `specs-web-sin-practica` reescribió para que empezar, cancelar y hacer el experimento de releer pase en la app del móvil y no en la web: CALI-7.1, 7.2, 7.4, 8.1, 8.2, 8.3, 8.5, 8.7, 10.4 y 13.5. Sus pasos ahora llevan «en la app del móvil» (`Cuando en la app del móvil la persona empieza el experimento…`, `…abre la pantalla «Ajustes» de la app del móvil`, `…lo cancela desde «Ajustes» de la app del móvil`) y hay que casarlos en `tests/aceptacion/pasos/experimento.ts` (`:60`, `:107`, `:155`, `:183`, `:185`), `experimento-estudio-fuera.ts:197` y `experimento-prueba.ts:69`. Los que solo leen (CALI-7.3, 10.3, 11.7 y 11.8) no cambian. Los escenarios siguen en `config/en-rojo/` y deben pasar o fallar en rojo como antes.

**Hecho cuando:** los diez escenarios tienen todos sus pasos y fallan en rojo (`estado-aceptacion`), y la comprobación de la fase aceptacion en verde. Su impl lo cubren `cali-experimento-estudio` (CALI-7, 8, 9 y 13) y `cali-experimento-prueba` (CALI-10, 11 y 12), en que se divide `cali`, y debe tener en cuenta que el experimento se ofrece solo en la app.

**Leer primero:** `features/calibracion.feature`, reglas CALI-7, CALI-8 y CALI-10 (`git grep -n "en la app del móvil" -- features/calibracion.feature`); `tests/aceptacion/pasos/experimento.ts`; `docs/tickets/specs-web-sin-practica.md`, la duda de «Ajustes».

## Por qué

El dueño respondió el 12-12-2026 que se reescriben los escenarios de CALI (duda de `specs-web-sin-practica`). CALI está abierta y `cali-pasos` está hecho, así que cambiar el texto de un escenario deja sus pasos sin casar hasta que un ticket de aceptación los reescriba. No hace falta ticket impl aparte: `docs/tickets/cali.md` es el impl abierto de CALI.

## Qué se hizo

Se casaron los pasos nuevos con el texto «en la app del móvil» sin tocar la aplicación: la app del móvil y la web del PC comparten hoy la misma lógica, así que los pasos hacen lo mismo que antes. Los textos viejos siguen definidos porque otros escenarios no cambiaron: `planificador.feature` (el paso de «Hoy»), CALI-7.3, CALI-10.3 y CALI-11.7/11.8 (abrir «Ajustes» sin decir dónde). Cada texto viejo y su nuevo comparten función. `abre la pantalla {texto} de la app del móvil` abre la pantalla con `abrirPantalla` de `pantalla-abierta.ts`, que mantiene `pant-acept-web-sin-practica`; cuando ese ticket cambie la firma, este paso la sigue por la importación.

## Dudas

**¿Cómo se pasa la comprobación de la fase aceptacion si 26 escenarios de CALI ya no fallan y no son de este ticket?** Respuesta (dueño, 12-12-2026): los saca del rojo `cali-acept-siluetas`, y los dos carriles se juntan en este PR.
- **Hallazgo.** `make check-aceptacion` falla en `estado-aceptacion` con «@CALI-2.1 … 2.6, 4.1 … 4.10, 5.2, 5.3, 5.7, 5.8, 5.9, 6.1, 6.2, 6.4, 12.2 y 12.3 no fallan», y ninguno de los diez de este ticket (7.1, 7.2, 7.4, 8.1, 8.2, 8.3, 8.5, 8.7, 10.4 y 13.5) sale en la lista: todos tienen sus pasos y fallan en rojo. Esos 26 siguen en `config/en-rojo/` pero ya pasan, también en `origin/main` sin mis cambios (comprobado con `cucumber-js --profile area --tags '@CALI-2.1 or @CALI-12.2'` antes y después de aplicar el diff). El propio ticket `cali` lo dice: «De sus 32 escenarios en `config/en-rojo/`, 23 ya pasan en `origin/main`». Los borra `cali` (CALI-1 a 6) y `cali-experimento-prueba` (CALI-12), que llevan esos ficheros en su `toca`. Así que el hook del push niega el PR de este ticket por algo ajeno.
- **Propuesta (recomendada).** No borrar esos ficheros aquí: solaparía con `cali` y `cali-experimento-prueba`, y esos tickets pueden necesitar el rojo de un escenario que hoy pasa por casualidad. Fusionar este PR con la comprobación en rojo por ese motivo (con el bypass del dueño, `gh pr merge <n> --rebase --admin`, o con el push hecho por el dueño), o primero un ticket pequeño de aceptacion que saque de `config/en-rojo/` los 26 que ya pasan.
- **Alternativa.** Que este ticket borre los 26 ficheros de `config/en-rojo/`. Deja la comprobación en verde y es seguro porque pasan, pero `cali` y `cali-experimento-prueba` tendrían que quitarlos de su `toca` y de su «Hecho cuando».
