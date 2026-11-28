---
fase: impl
area: ARNES
depende: [deuda-casos-por-area]
toca: [docs/deuda-diseno.md, .gitattributes, .claude/agents/revisor-codigo.md, CLAUDE.md, docs/plan.md]
estado: abierto
---
# Las partidas nuevas de la deuda llevan `D-<ÁREA>-n`, y git une `docs/deuda-diseno.md` sin conflicto

**Qué:** paso 4c del rediseño del arnés (decisión Q14). Hoy cada partida nueva toma el siguiente número (D40 después de D39) y va al final de la tabla de `docs/deuda-diseno.md`, y cada área nueva añade su línea al final de «Por área». Dos carriles que anotan deuda a la vez eligen el mismo número y escriben en el mismo sitio. Con este ticket, las partidas nuevas llevan el id `D-<ÁREA>-n`, numerado dentro de su área, y las viejas (D2…D39) conservan el suyo. Un `.gitattributes` nuevo declara `docs/deuda-diseno.md merge=union`, para que git se quede con las filas que añaden las dos ramas. `revisor-codigo`, `CLAUDE.md` y el plan dicen el formato nuevo.

**Hecho cuando:** `CLAUDE.md`, `.claude/agents/revisor-codigo.md` y el plan piden `D-<ÁREA>-n` para las partidas nuevas, y las viejas no cambian; `.gitattributes` tiene la regla; una prueba en git local con dos ramas que añaden una fila cada una a la tabla y una línea cada una al final de «Por área» se rebasa sin conflicto y conserva las cuatro líneas; se ha comprobado si GitHub aplica la unión al fusionar y, si no la aplica, el plan §11 lo dice; `make check` da verde.

**Leer primero:** `docs/deuda-diseno.md:1-16` (cabecera y tabla) y `:46-55` (final de la tabla y «Por área»); `.claude/agents/revisor-codigo.md:18`; `CLAUDE.md:43`; `docs/plan.md:56` y `:980`; `git help attributes`, apartado «Built-in merge drivers», `union`.

## Por qué

- Prueba del área de juguete (28-11-2026): un área nueva añade la fila D40, con el número siguiente, al final de la tabla (`docs/deuda-diseno.md:46`), y su línea al final de «Por área» (`:55`). Dos áreas en paralelo escriben en las mismas dos líneas.
- 9 de los 48 PR de producto tocaron `docs/deuda-diseno.md` (#11, #26, #37, #44, #46, #57, #60, #61 y #62).
- El PR #56 (`lote/1` → `main`) no pudo fusionarse, y `docs/deuda-diseno.md` era uno de los cuatro ficheros que chocaban (`docs/plan.md:794`).
- Medida del acierto del `toca`: se escapó en 2 tickets.
- No hay `.gitattributes` en el repositorio.

## Detalle

- La unión de git solo es segura cuando las dos ramas **añaden** líneas. Si las dos cambian líneas vecinas (por ejemplo, dos áreas que reescriben su línea de «Por área»), deja las dos versiones de cada línea, duplicadas y sin avisar. La prueba lo comprueba también y, si pasa, la regla de `CLAUDE.md` dice que una línea de «Por área» solo la cambia su área y que se añade al final, sin reordenar.
