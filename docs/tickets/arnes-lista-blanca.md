---
fase: impl
area: ARNES
depende: [arnes-plan-md]
toca: [.github/CODEOWNERS, CLAUDE.md, docs/plan.md]
estado: abierto
---
# `tests/aceptacion/` queda sin dueño: un PR de pasos se fusiona solo con la CI en verde

**Qué:** paso 3b del rediseño del arnés (decisión Q18). El visto bueno del dueño queda en dos momentos por área: la spec (`features/` y la configuración de specs) y el cierre del área. Todo lo demás se fusiona solo si pasa la CI, y eso incluye `tests/aceptacion/`, que pasa a la lista blanca de `.github/CODEOWNERS`. El arnés sigue esperando su fusión. `CLAUDE.md` (la lista blanca, en «Carriles, commits y PR») y el plan §6 lo dicen.

**Hecho cuando:** `.github/CODEOWNERS` lista `/tests/aceptacion/` sin dueño; `CLAUDE.md` y el plan §6 dan la lista blanca nueva; el aviso de `anunciar-carril` la enseña, porque la lee de CODEOWNERS; `make check` da verde.

**Leer primero:** `.github/CODEOWNERS`; `CLAUDE.md`, los párrafos de la lista blanca en «Carriles, commits y PR»; el plan §6 (`git grep -n "lista blanca" -- docs/plan.md`).

## Por qué

- Medida de los PR con `--admin` (28-11-2026): `tests/aceptacion/` aparece en 14 de los 52.
- 8 de ellos no tocaban nada más fuera de la lista blanca, y con esta regla se habrían fusionado solos: 15, 21, 24, 28, 49, 51, 54 y 70.
- Ninguno de los 62 PR fusionados a `main` tiene una reseña APPROVED: las 52 fusiones con `--admin` fueron un paso a mano, no una revisión registrada.
