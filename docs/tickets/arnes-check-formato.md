---
fase: impl
area: ARNES
depende: []
toca: [Makefile, package.json, .prettierignore, docs/plan.md, .claude/agents/revisor-codigo.md, src/aplicacion/sesiones.ts, tests/aceptacion/pasos/dominio.ts, tests/aceptacion/pasos/prepreguntas.ts, tests/aceptacion/pasos/reintentos.ts, tests/aceptacion/pasos/tareas.ts, tests/arnes/tablero.test.ts]
estado: abierto
---
# make check comprueba el formato de Prettier

**Qué:** añadir un paso `formato` (`prettier --check .`) a los pasos estáticos de `make check`: la variable `ESTATICOS` del `Makefile`, un script en `package.json` y la tabla de pasos del plan §5. También hay que formatear los 7 ficheros que hoy no pasan (abajo). Ahora el formato solo lo aplica el hook PostToolUse `formatear-y-lintear`, y solo a lo que se edita con Edit, Write o MultiEdit. Lo que se escribe con Bash (un heredoc, `sed` o un script) llega sin formatear, y nada lo frena.

**Hecho cuando:** `npx prettier --check .` pasa en el carril. `make check` falla en el paso `formato` con un fichero sin formatear y queda en verde cuando todo está formateado. La tabla del plan §5 lista el paso, y las referencias por número a esa tabla siguen siendo ciertas, como «Del 1 al 7» en `docs/plan.md:223`.

**Leer primero:** `Makefile:29-36` y `:62-63`, `package.json:10-25`, `docs/plan.md:168-182` y `:223`, `.claude/hooks/formatear-y-lintear.ts` y `.prettierignore`.

## Por qué

- 29-11-2026, `main` en `7240433`: `npx prettier --check .` señala 7 ficheros: `.claude/agents/revisor-codigo.md`, `src/aplicacion/sesiones.ts`, `tests/aceptacion/pasos/dominio.ts`, `tests/aceptacion/pasos/prepreguntas.ts`, `tests/aceptacion/pasos/reintentos.ts`, `tests/aceptacion/pasos/tareas.ts` y `tests/arnes/tablero.test.ts`.
- El mismo día, el carril `arnes-fase-de-la-rama` (PR #96) vio `tests/arnes/tablero.test.ts` sin formatear y lo dejó así porque no era de su ticket. `make check` no lo detectó: sus pasos son `tipos lint duplicacion codigo-muerto capas unidad tickets` (`Makefile:29`), y ninguno mira el formato.

## Notas

- Formatear los ficheros de `src/` y de `tests/aceptacion/` no cambia su comportamiento. Hay que hacerlo en un commit aparte, para que el diff del paso nuevo se lea solo.
- `check-implementador` usa `ESTATICOS` sin `codigo-muerto` (`Makefile:62-63`), así que también heredaría el paso. Hay que decidir si el implementador debe pasarlo, porque formatea con el mismo hook.
