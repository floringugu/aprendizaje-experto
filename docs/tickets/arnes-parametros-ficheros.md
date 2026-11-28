---
fase: impl
area: PLAN
depende: [arnes-mundo-por-area]
toca: [config/parametros.json, config/parametros/, scripts/arnes/comun/parametros.ts, scripts/arnes/rutas-fase.ts, scripts/arnes/comun/fases.ts, scripts/arnes/comun/pistas-lint.ts, scripts/arnes/comun/frases-vagas.ts, scripts/arnes/cobertura-ids.ts, eslint.config.js, tests/aceptacion/soporte/mundo.ts, tests/aceptacion/pasos/configuracion.ts, tests/aceptacion/pasos/bucle.ts, tests/aceptacion/soporte/tipos-de-parametro.ts, src/aplicacion/contenido.ts, src/aplicacion/dependencias.ts, src/aplicacion/parametros.ts, src/aplicacion/puertos.ts, src/dominio/unidades.ts, tests/unidad/, tests/arnes/, .claude/agents/, docs/areas/PANT.md, CLAUDE.md, docs/plan.md]
estado: abierto
---
# `config/parametros.json` se parte en un fichero por parámetro, y el paso de configuración acepta la redacción nueva

**Qué:** primera parte del paso 4g del rediseño del arnés (decisiones Q24 y Q32). Cada una de las 27 claves de `config/parametros.json` pasa a su fichero, `config/parametros/<clave>.json`, con los mismos campos. Así, añadir un parámetro es crear un fichero, y no editar el final de uno compartido. Lo leen tres sitios, que pasan a leer la carpeta con una sola función: `scripts/arnes/comun/parametros.ts` (`RUTA_PARAMETROS`, `:5`, y `leerParametros`, `:15`), la ruta protegida de `scripts/arnes/rutas-fase.ts:27` y `leerParametrosDelRepositorio` en `tests/aceptacion/soporte/mundo.ts:38`. El paso de `tests/aceptacion/pasos/configuracion.ts:36-40` («que se cambia en config/parametros.json …») acepta además la redacción nueva, «que se cambia el parámetro «x» a y», para que `arnes-parametros-specs` pueda cambiar las features sin romper la CI. Los demás que nombran el fichero (mensajes, lint, agentes, comentarios de `src/` y de los tests, `CLAUDE.md` y el plan) pasan a la carpeta.

**Hecho cuando:** `config/parametros.json` no existe; `config/parametros/` tiene un fichero por clave, y el objeto que reúne la carpeta es igual al JSON de antes; la validación de `comun/parametros.ts` mira cada fichero, con tests; `rutas-fase.ts` protege `config/parametros/` igual que protegía el fichero, con tests; las dos redacciones del paso pasan; `git grep -n "parametros\.json"` solo da `features/` y la redacción vieja de `configuracion.ts`; `make check` da verde.

**Leer primero:** `scripts/arnes/comun/parametros.ts`; `scripts/arnes/rutas-fase.ts:20-40`; `tests/aceptacion/soporte/mundo.ts:30-45`; `tests/aceptacion/pasos/configuracion.ts:30-45`; quién lo nombra (`git grep -c "parametros\.json"`); la duda de `docs/tickets/arnes-area.md`.

## Por qué

- Prueba del área de juguete (28-11-2026): un parámetro nuevo es un bloque de 7 u 8 líneas al final de `config/parametros.json` (`:231-240`), y cambia la coma de la entrada anterior. Así lo hicieron los 5 PR specs que añadieron parámetros (#18, #20, #25, #34 y #35). Dos carriles que añaden un parámetro chocan en esas líneas.
- Medida de los PR con `--admin`: 5 de los 52 tocaron `config/parametros.json`.
- Medida del acierto del `toca`: nunca se escapó. El problema es el choque entre carriles, no la previsión.

## Dudas

- La fase de este ticket depende de la duda de `arnes-area` («Qué puede tocar una rama ARNES»): impl no puede tocar hoy `config/parametros.json` ni `tests/aceptacion/`. Con la alternativa, `arnes-area` reescribe este ticket y los otros dos `arnes-parametros-*` en el orden aceptación → specs → aceptación.
