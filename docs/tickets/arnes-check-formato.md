---
fase: impl
area: ARNES
depende: []
toca: [Makefile, package.json, .prettierignore, docs/plan.md, .claude/agents/revisor-codigo.md, .claude/agents/implementador.md, .claude/hooks/exigir-check-implementador.ts, scripts/arnes/comun/juguete.ts, tests/arnes/juguete.test.ts, src/aplicacion/sesiones.ts, tests/aceptacion/pasos/dominio.ts, tests/aceptacion/pasos/prepreguntas.ts, tests/aceptacion/pasos/reintentos.ts, tests/aceptacion/pasos/tareas.ts, tests/arnes/tablero.test.ts]
estado: hecho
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
- **Hecho** (29-11-2026). La tabla de pasos está en el plan §4 (`make check`), no en el §5. `formato` es el paso 3, detrás de `lint`: tarda unos 2 s, como `tipos`, y así un fichero sin formatear se ve antes que `unidad`, que es lento. Por eso se corren los números del 3 al 10 y cambian las referencias: «Los 11», «Del 1 al 9» (`check-specs` y `check-aceptacion`) y «Del 1 al 8» (`check-implementador` y `cerrar-area`). `prettier --check .` deja fuera lo de `.gitignore` y `.prettierignore`, así que `.prettierignore` no cambia.
- **El implementador sí pasa `formato`** (decisión del carril). El hook PostToolUse le formatea lo que escribe con Edit y Write, pero tiene Bash, como la conversación principal, y lo que escriba con él llegaría sin formatear al push de la conversación principal. El paso tarda 2 s y, si falla, `implementador.md` le dice cómo arreglarlo. Ya pasa así con `tipos` y `lint`, que miran todo el repositorio.
- **El área de juguete** escribía `config/parametros/capacidad_caja_juguetes.json` con `JSON.stringify`, que pone `"seccion"` en varias líneas, y Prettier lo señalaba: con el paso nuevo, `make juguete` habría fallado en `formato`. Medido el 29-11-2026, con la receta aplicada sobre una copia del carril: era el único fichero del área sin formato. `juguete.ts` lo escribe ya formateado, y `tests/arnes/juguete.test.ts` comprueba que lo que escribe la receta, nuevo o editado, tiene el formato de Prettier.
