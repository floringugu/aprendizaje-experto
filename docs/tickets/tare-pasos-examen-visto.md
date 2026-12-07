---
fase: aceptacion
area: TARE
depende: [tare-examen]
toca: [tests/aceptacion/pasos/examen-entregado.ts, tests/aceptacion/soporte/examen-final.ts, config/en-rojo/TARE-3.3, docs/tickets/tare-pasos-examen-visto.md]
estado: abierto
---
# TARE-3.3 domina O1, O2 y O3 de verdad antes de pedir el examen

**Qué:** el escenario TARE-3.3 (`features/tareas.feature:282-294`) dice «Y que O1, O2 y O3 están dominados», pero está en la regla de TARE-3, cuyos antecedentes (`features/tareas.feature:254-257`) no dan a O1, O2 y O3 sus ítems, como sí hacen los de TARE-2 (`:147-148`, «tiene además los objetivos O1, O2 y O3»). Sin ítems, el paso `que {ids} están dominados` (`tests/aceptacion/pasos/dominio.ts:186`) no domina nada: con el ejemplo del ítem I1, `asegurarItem` da a O1 un único ítem y solo O1 queda dominado; con el del examen del 2026-01-15, ninguno. La aplicación responde, con razón, que el examen aparece al dominar todos los objetivos, y el escenario falla antes de llegar a la comprobación de TARE-3.3. Que los pasos de TARE-3.3 aseguren los ítems de los objetivos antes de dominarlos, sin tocar `features/` ni el paso compartido de `dominio.ts` (por ejemplo, en el `Cuando` de `examen-entregado.ts:155`, con `asegurarItemsPorObjetivo` y `dominarTodos` de `soporte/examen-final.ts`), y borra `config/en-rojo/TARE-3.3`.

**Hecho cuando:** los dos ejemplos de TARE-3.3 pasan con `npx cucumber-js --profile area --tags @TARE-3.3`; `config/en-rojo/TARE-3.3` está borrado; los demás escenarios de TARE pasan o fallan igual que antes; `make check` da verde; y el PR está fusionado.

**Leer primero:** `features/tareas.feature:242-294`; `tests/aceptacion/pasos/examen-entregado.ts:20-48` y `:155-173`; `tests/aceptacion/soporte/examen-final.ts:139-147` (`dominarTodos`) y `:180-217` (el examen sembrado); `tests/aceptacion/soporte/contenido.ts:277-284` (`asegurarItemsPorObjetivo`).

## Por qué

En el carril `tare-examen` (07-12-2026), con los casos del examen ya hechos, `npx cucumber-js --profile area --tags "@TARE-2.1 or … or @TARE-3.3"` da 16 de 18 escenarios en verde; los dos de TARE-3.3 fallan con «El examen final aparece al dominar todos los objetivos del dominio». Al depurarlo, en el paso «están dominados» `itemsDe('O2')` e `itemsDe('O3')` dan `[]`, y `avance.cambiosDominado` solo lleva O1 (o nada). Con un parche temporal que llama a `asegurarItemsPorObjetivo(5)` antes de dominar (revertido, fuera de la fase impl), los dos ejemplos pasan: el código de la aplicación ya rechaza la pregunta repetida (`repite_enunciado_del_contenido`, `repite_enunciado_de_examen_anterior`). La alternativa de añadir el antecedente de O1, O2 y O3 a la regla de TARE-3 es de la fase specs y pide el visto bueno del dueño; esta no.
