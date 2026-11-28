---
fase: impl
area: PLAN
depende: [arnes-push-ticket]
toca: [config/alcance.json, config/cerradas/, config/en-rojo/, scripts/arnes/comun/alcance.ts, scripts/arnes/rutas-fase.ts, scripts/arnes/comun/estado-tickets.ts, scripts/arnes/comun/estado-escenarios.ts, scripts/arnes/comun/ramas.ts, scripts/arnes/comun/registro-stop.ts, scripts/arnes/estado-aceptacion.ts, scripts/arnes/cobertura-ids.ts, scripts/arnes/tickets.ts, .claude/hooks/anunciar-fase.ts, cucumber.js, .github/CODEOWNERS, tests/arnes/, docs/tickets/, docs/areas/MATE.md, CLAUDE.md, docs/plan.md]
estado: abierto
---
# `config/alcance.json` se parte en un fichero por área cerrada y uno por escenario en rojo

**Qué:** paso 4a del rediseño del arnés (decisión Q13). `config/alcance.json` desaparece. Cada área cerrada pasa a ser un fichero vacío, `config/cerradas/<ÁREA>`, y cada escenario en rojo, otro, `config/en-rojo/<id>`. Así, cerrar un área o sacar un escenario del rojo ya no edita la misma línea que otro carril. La lectura sigue concentrada en `scripts/arnes/comun/alcance.ts` (`leerAlcance`, `escenariosEnRojo`, `seleccionEnAlcance`), y quienes leen el JSON por su cuenta pasan a usarla. `rutas-fase.ts` traduce su regla de impl (`problemaDeAlcance`, `:73-101`): impl solo puede crear ficheros en `cerradas/` y borrarlos en `en-rojo/`. En CODEOWNERS, `en-rojo/` queda sin dueño y `cerradas/` con dueño, porque cerrar un área es uno de los dos vistos buenos (Q18). `COMPARTIDOS` (`comun/estado-tickets.ts:76`) pierde `config/alcance.json`. Los tickets abiertos que lo llevan en `toca` pasan a la ruta nueva, y desaparece la excepción del plan (`docs/plan.md:537`).

**Hecho cuando:** `config/alcance.json` no existe y nada lo nombra (`git grep -n "alcance.json"`); cucumber selecciona los mismos escenarios que antes, por perfil (se compara la expresión de etiquetas de los dos perfiles de `cucumber.js` antes y después); `rutas-fase.ts` niega a impl crear en `en-rojo/` y borrar en `cerradas/`, con tests; ningún ticket abierto nombra `config/alcance.json`; `make cerrar-area`, `CLAUDE.md` («Rutas por fase») y el plan §6 y §16 dicen las rutas nuevas; `make check` da verde.

**Leer primero:** `scripts/arnes/comun/alcance.ts`; `scripts/arnes/rutas-fase.ts:66-140`; `cucumber.js`; `scripts/arnes/comun/estado-tickets.ts:70-90`; quién lo lee (`git grep -l "alcance\.json\|leerAlcance\|leerAreasCerradas" -- scripts .claude cucumber.js tests/arnes`); la duda de `docs/tickets/arnes-area.md`.

## Por qué

- Medida de los PR con `--admin` (28-11-2026):
  - `config/alcance.json` aparece en 18 de los 52; 7 no tocaban nada más fuera de la lista blanca (26, 30, 37, 40, 57, 60 y 65).
  - Con `en-rojo/` sin dueño, y tras `arnes-plan-md` y `arnes-lista-blanca`, 23 de los 52 habrían quedado en la lista blanca.
  - El par más repetido de producto es aceptación + alcance (6 PR).
- Medida del acierto del `toca`: es el fichero que más se escapa (5 tickets: los 4 de specs que lo tocaron y `mast-pasos-fase-avanzada`).
- Prueba del área de juguete: `areas_cerradas` es una lista en una línea (`config/alcance.json:2`), así que dos cierres en paralelo chocan; 19 de 48 PR de producto tocaron `escenarios_en_rojo`.
- Exploración del 28-11: está en el `toca` de 19 de los 40 tickets abiertos.

## Dudas

- La fase de este ticket depende de la duda de `arnes-area` («Qué puede tocar una rama ARNES»). Con la alternativa, `arnes-area` lo pasa a la fase aceptacion.
