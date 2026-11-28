---
fase: impl
area: ARNES
depende: [arnes-mundo-por-area]
toca: [config/parametros.json, config/parametros/, scripts/arnes/comun/parametros.ts, scripts/arnes/rutas-fase.ts, scripts/arnes/comun/fases.ts, scripts/arnes/comun/pistas-lint.ts, scripts/arnes/comun/frases-vagas.ts, scripts/arnes/cobertura-ids.ts, eslint.config.js, tests/aceptacion/soporte/mundo.ts, tests/aceptacion/pasos/configuracion.ts, tests/aceptacion/pasos/bucle.ts, tests/aceptacion/soporte/tipos-de-parametro.ts, src/aplicacion/contenido.ts, src/aplicacion/dependencias.ts, src/aplicacion/parametros.ts, src/aplicacion/puertos.ts, src/dominio/unidades.ts, tests/unidad/, tests/arnes/, .claude/agents/, docs/areas/PANT.md, CLAUDE.md, docs/plan.md]
estado: hecho
---
# `config/parametros.json` se parte en un fichero por parámetro, y el paso de configuración acepta la redacción nueva

**Qué:** primera parte del paso 4g del rediseño del arnés (decisiones Q24 y Q32). Cada una de las 27 claves de `config/parametros.json` pasa a su fichero, `config/parametros/<clave>.json`, con los mismos campos. Así, añadir un parámetro es crear un fichero, y no editar el final de uno compartido. Lo leen tres sitios, que pasan a leer la carpeta con una sola función: `scripts/arnes/comun/parametros.ts` (`RUTA_PARAMETROS`, `:5`, y `leerParametros`, `:15`), la ruta protegida de `scripts/arnes/rutas-fase.ts:60` y `leerParametrosDelRepositorio` en `tests/aceptacion/soporte/mundo.ts:38`. El paso de `tests/aceptacion/pasos/configuracion.ts:36-40` («que se cambia en config/parametros.json …») acepta además la redacción nueva, «que se cambia el parámetro «x» a y», para que `arnes-parametros-specs` pueda cambiar las features sin romper la CI. Los demás que nombran el fichero (mensajes, lint, agentes, comentarios de `src/` y de los tests, `CLAUDE.md` y el plan) pasan a la carpeta.

**Hecho cuando:** `config/parametros.json` no existe; `config/parametros/` tiene un fichero por clave, y el objeto que reúne la carpeta es igual al JSON de antes; la validación de `comun/parametros.ts` mira cada fichero, con tests; `rutas-fase.ts` protege `config/parametros/` igual que protegía el fichero, con tests; las dos redacciones del paso pasan; `git grep -n "parametros\.json"` solo da `features/` y la redacción vieja de `configuracion.ts`; `make check` da verde.

**Leer primero:** `scripts/arnes/comun/parametros.ts`; `scripts/arnes/rutas-fase.ts:50-80`; `tests/aceptacion/soporte/mundo.ts:30-45`; `tests/aceptacion/pasos/configuracion.ts:30-45`; quién lo nombra (`git grep -c "parametros\.json"`); las rutas de una rama `ARNES` (plan §6, «Rutas de cada fase»).

## Por qué

- Prueba del área de juguete (28-11-2026): un parámetro nuevo es un bloque de 7 u 8 líneas al final de `config/parametros.json` (`:231-240`), y cambia la coma de la entrada anterior. Así lo hicieron los 5 PR specs que añadieron parámetros (#18, #20, #25, #34 y #35). Dos carriles que añaden un parámetro chocan en esas líneas.
- Medida de los PR con `--admin`: 5 de los 52 tocaron `config/parametros.json`.
- Medida del acierto del `toca`: nunca se escapó. El problema es el choque entre carriles, no la previsión.

## Cómo quedó (28-11-2026)

- **Una sola función.** `leerParametros` de `scripts/arnes/comun/parametros.ts` reúne la carpeta: la clave es el nombre del fichero sin `.json`, en orden alfabético. Lanza un error que nombra el fichero si uno no es JSON o si la carpeta tiene algo que no es un `.json`. `cobertura-ids` la valida con `validarParametros`, que pone la ruta del fichero delante de cada problema, y `mundo.ts` la importa (la regla de capas solo impide que el arnés importe `src/`, no que la aceptación importe el arnés). `rutas-fase.ts` no la usa: solo protege la ruta, y no importa nada del repositorio.
- **Igual que antes.** El objeto que reúne la carpeta es `deepStrictEqual` al `config/parametros.json` del commit c89ed6a (27 claves).
- **Las dos redacciones.** Con una copia de `features/` fuera de git en la que los 15 pasos dicen «que se cambia el parámetro …», cucumber da el mismo estado en los 571 escenarios, sin filtro de etiquetas, que con la redacción vieja, y los 19 pasos que se ejecutan casan con una sola definición.
- **El `git grep` del «Hecho cuando».** Fuera de `features/` y de `configuracion.ts`, el nombre del fichero sigue en `docs/tickets/`: en este ticket y en los dos siguientes del paso 4g, que tienen que nombrarlo, y en el `toca` de los tickets specs abiertos `specs-formulas-anclas`, `specs-mate-primer-release`, `specs-parametros-adaptativos`, `specs-troceo-material` y `specs-tutor-socratico`. No los cambio: el parámetro que añade cada uno aún no tiene nombre, y cada carril añade a su `toca` el `config/parametros/<clave>.json` que cree (regla del `toca`). Mientras, `make tickets` los sigue viendo solapados por esa ruta, como antes.
