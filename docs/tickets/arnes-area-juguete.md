---
fase: impl
area: ARNES
depende: [arnes-parametros-pasos]
toca: [scripts/arnes/area-juguete.ts, scripts/arnes/comun/, tests/arnes/, Makefile, CLAUDE.md, docs/plan.md]
estado: hecho
---
# `make juguete` añade un área de prueba en un worktree temporal y enumera los ficheros existentes que tuvo que editar

**Qué:** paso 4f del rediseño del arnés, el último del paso 4 (decisión Q17). Un script a demanda, fuera de la CI: en un worktree temporal desde `origin/main` añade un área de juguete, JUGU, solo con ficheros nuevos (su feature, sus pasos y su `Escenario<Área>`, sus casos de uso, su estado, un parámetro, su archivo de área y su deuda). Después aplica las ediciones mínimas que aún haga falta hacer en ficheros existentes, ejecuta `make check`, enumera esas ediciones por fichero y por tipo, y borra el worktree. Los tipos son los de la prueba a mano: 1, una línea en una lista ordenada; 2, una edición de estructura; 3, prosa o una tabla de docs.

**Hecho cuando:** `make juguete` acaba con `make check` en verde en el worktree temporal, lo borra y enumera 0 ficheros existentes, o solo ediciones de tipo 1, una por fichero; con eso el paso 4 del rediseño está hecho; tiene tests; `CLAUDE.md` y el plan dicen cuándo se ejecuta (antes de abrir varios carriles a la vez, paso 6).

**Leer primero:** la tabla de la prueba a mano, abajo; `scripts/arnes/worktrees.ts`, que ya crea worktrees; `Makefile` (objetivo `check`).

## Por qué

- Prueba del área de juguete hecha a mano (28-11-2026; tabla en `reports/medida-juguete.md` del carril `arnes-medir`, fuera de git). Un área nueva edita hoy 6 ficheros existentes, aparte de los suyos:
  - tipo 1: la lista de las áreas cerradas, una línea del fichero de alcance (hoy, un fichero por área en `config/cerradas/`: `arnes-alcance-ficheros`);
  - tipo 2: `config/parametros.json` (final), `src/aplicacion/aplicacion.ts` (tres sitios), `src/aplicacion/estado.ts` y `tests/aceptacion/soporte/mundo.ts`;
  - tipo 3: `docs/deuda-diseno.md` (D40 correlativo y la línea de «Por área»).
- Además, 2 opcionales de tipo 3 (`docs/plan.md:20` y `docs/cobertura-investigacion.md`) y hasta 6 condicionales de tipo 2, según el área (puertos, dependencias, contenido, acciones, sesiones).
- Los tickets 4a a 4g atacan los 6. Este mide si lo han conseguido, y el paso 6 lo exige antes de abrir varios carriles de la misma fase (Q28).

## Dudas

**¿La medida de `make juguete` cierra el paso 4?** Respuesta (dueño, 29-11-2026): la propuesta. La medida cierra el paso 4: 4 ficheros existentes, cada edición es una línea en su sitio de una lista ordenada, y la deuda la une git con `merge=union`. `bastanParaElPaso4` acepta las de tipo 1 en cualquier número y las de tipo 3 solo en un fichero con `merge=union`, y el ticket queda hecho en este PR.

- **Hallazgo.** La primera medida (29-11-2026, `make check` en verde en el worktree, unos 20 s): 4 ficheros existentes y 9 ediciones, ninguna de tipo 2.
  - `src/aplicacion/aplicacion.ts`: 4 de tipo 1, cada una en su lista: dos `import`, su tipo en la tupla `GruposDeCasos` y la llamada a `crearCasosDe<Área>`. Las 4 listas se ordenan por el nombre del área.
  - `src/aplicacion/estado-partes.ts`: 1 de tipo 1, que es para lo que se diseñó (`docs/tickets/arnes-estado-por-area.md:43`).
  - `tests/aceptacion/soporte/mundo.ts`: 2 de tipo 1, su `import` y su `Escenario<Área>`.
  - `docs/deuda-diseno.md`: 2 de tipo 3, la partida y la línea de «Por área».
  - Con el criterio de «Hecho cuando» (una línea de tipo 1 por fichero) daba ✗. A mano, el 28-11-2026, eran 6 ficheros, 4 con ediciones de tipo 2.
- **Propuesta (recomendada).** Aceptarla. El número de líneas por fichero apenas cambia el riesgo de choque: dos áreas chocan en una lista ordenada cuando sus nombres quedan seguidos, y las 4 listas de `aplicacion.ts` se ordenan por el mismo nombre. La deuda la une git en local (`merge=union`); GitHub no, y el segundo PR pide un rebase en su carril (plan §11).
- **Alternativa.** Tickets `ARNES` para dejar una línea por fichero: los grupos de casos en una lista de reexportaciones como `estado-partes.ts` (ver por qué `GruposDeCasos` es una tupla en `docs/tickets/deuda-casos-por-area.md`), los `Escenario<Área>` igual en `mundo.ts`, y la deuda en un fichero por área. Más indirección, y `arnes-hooks-de-main` (paso 5), que depende de este ticket, esperaría.
