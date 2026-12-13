---
fase: aceptacion
area: MOVI
depende: [movil-pasos]
toca: [config/en-rojo/MOVI-*, docs/tickets/movil-en-rojo.md]
estado: abierto
---
# MOVI: la lista de escenarios en rojo, para que los tickets de impl vayan sacándolos uno a uno

**Qué:** crea en `config/en-rojo/` un fichero vacío por cada escenario de `features/movil.feature` (los 75 `@MOVI-n.m`, con su id por nombre, como `config/en-rojo/MOVI-2.1`), todos los que fallan hoy. `movil-pasos` dejó los pasos hechos, pero no creó la lista, y `escenariosEnRojo` (`scripts/arnes/comun/alcance.ts`) trata un área en curso sin ningún fichero como «todos en rojo».

**Hecho cuando:** hay un fichero por cada escenario `@MOVI-n.m` de `features/movil.feature` y ninguno más; y `npm run estado-aceptacion` y la comprobación de la fase aceptacion dan verde.

**Leer primero:** `scripts/arnes/comun/alcance.ts`, `escenariosEnRojo` (líneas 92-102), y `scripts/arnes/comun/estado-escenarios.ts`, `esperadoEnCurso` y `problemasDeEscenario`.

## Por qué

La fase impl solo puede borrar ficheros de `config/en-rojo/`, no crearlos (plan §6, «Rutas por fase»; `scripts/arnes/rutas-fase.ts:87`). Mientras `MOVI` no tenga ningún fichero allí, `npm run estado-aceptacion` espera que los 75 escenarios fallen: en cuanto un ticket de impl del área (`movil-servidor`, `movil-practica`) haga pasar uno solo, la comprobación da «no falla: algún Then debe comprobar un estado observable que la aplicación aún no produce» y el hook del push niega el PR. Con la lista, cada ticket borra los de su parte y deja los demás.

Dato: en `impl/MOVI/movil-servidor` desde `origin/main` (1b4df1c1), `git ls-tree --name-only origin/main config/en-rojo/ | grep -c MOVI` da 0, y `npm run estado-aceptacion` da «Los 75 escenarios en rojo de MOVI fallan».
