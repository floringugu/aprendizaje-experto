---
fase: impl
area: ARNES
depende: []
toca: [tests/arnes/juguete.test.ts, scripts/arnes/comun/juguete.ts, scripts/arnes/comun/area-de-prueba.ts]
estado: abierto
---
# `make juguete` puede acabar con ✓: su propio test no falla en el worktree del juguete

**Qué:** el test «ninguno de sus ficheros existe ya» (`tests/arnes/juguete.test.ts:12-14`) mira en el árbol de trabajo que no exista ningún fichero de la receta del área de juguete. Corre en el paso «unidad» de `make check`, porque `vitest.config.ts:7` incluye `tests/arnes/**/*.test.ts`. `make juguete` pasa `make check` en un worktree temporal donde ya ha escrito esos ficheros, así que el test siempre falla allí, y `make juguete` acaba con código 1 aunque las ediciones basten. El arreglo hace que el test siga avisando en un checkout normal sin fallar en el worktree del juguete. Dos opciones: que mire lo que git sigue (`git ls-files`, porque el juguete no hace commit de sus ficheros) en vez del árbol de trabajo, o que `area-de-prueba.ts` le diga que está en el worktree del juguete. Elige el carril, con la que no añada mecanismo.

**Hecho cuando:** `make juguete` sobre `origin/main` acaba con ✓ y código 0; el test sigue fallando en el checkout si un fichero de la receta ya existe en git, y `make check` da verde.

**Leer primero:** `tests/arnes/juguete.test.ts:1-15`; `scripts/arnes/comun/area-de-prueba.ts:30-60` (`medirAreaDePrueba`); `scripts/arnes/comun/juguete.ts`; el plan §6, «`make juguete`» (`git grep -n "make juguete" -- docs/plan.md`).

## Por qué

- **El dato:** el 29-11-2026, hacia las 18:06, en el carril `plan`, dos ejecuciones seguidas de `make juguete` sobre `origin/main` (con `arnes-plan-ts-fsrs`, `plan-deuda` y `plan-adaptador` recién fusionados) acabaron con «✗ Falla el paso «unidad»» y `make: *** [Makefile:123: juguete] Error 1`. El único test en rojo, de 1978, fue `tests/arnes/juguete.test.ts > AREA_DE_JUGUETE > ninguno de sus ficheros existe ya`, que recibió los 10 ficheros de la receta, de `features/juguete.feature` a `docs/areas/JUGU.md`. Las ediciones sí bastaban: «✓ Bastan para el paso 4 del rediseño del arnés» (4 ficheros, de tipo 1, y de tipo 3 en `docs/deuda-diseno.md`).
- **Lo que cuesta:** por `CLAUDE.md`, si `make juguete` no acaba con ✓, Claude da un solo `make abrir` por fase. Con el test así, eso pasa siempre: hoy había tres tickets impl listos (`plan-deuda`, `plan-adaptador` y `arnes-plan-ts-fsrs`), y solo se dio uno.
- **No es un mecanismo nuevo:** se arregla un test que ya existe para que la comprobación de `make juguete` (plan §6) pueda dar el resultado para el que se hizo.
