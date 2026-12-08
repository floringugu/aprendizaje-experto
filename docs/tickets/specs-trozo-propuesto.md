---
fase: specs
area: MATE
depende: []
toca: [features/material.feature, docs/tickets/specs-trozo-propuesto.md]
estado: abierto
---
# MATE: la fila «11 a 30» de MATE-2.26 propone las páginas 1 a 10

**Qué:** en los Ejemplos de MATE-2.26 (`features/material.feature`, cerca de la línea 458), la fila `| 11 a 30 | 1 | 20 |` pasa a `| 11 a 30 | 1 | 10 |`. Con las páginas 11 a 30 redactadas, el trozo que se propone empieza en la 1 y acaba donde empieza lo redactado, en la 10. No cambia ninguna otra fila ni otra regla.

**Hecho cuando:** la fila dice `11 a 30 | 1 | 10`, `npm run tickets` y la comprobación de la fase specs dan verde, y el PR espera al dueño, porque `features/` tiene dueño: no lleva la fusión automática.

**Leer primero:** `features/material.feature`, la Regla y los Ejemplos de MATE-2.26 (`git grep -n "MATE-2.26" -- features/material.feature`), y la respuesta 1 del dueño en `docs/tickets/specs-paginas-redactar.md` (`git grep -n "Respuesta (dueño" -- docs/tickets/specs-paginas-redactar.md`).

## Por qué

La fila contradice la respuesta 1 del dueño a `specs-paginas-redactar`: el trozo propuesto se corta donde empieza lo ya redactado. Con 1–20 y 31–50 redactadas propone 21–30, así que con 11–30 redactadas tiene que proponer 1–10, no 1–20. `mate-paginas-redactar` lo encontró al poner MATE-2.26 en verde y lo dejó en «## Dudas» de su ticket.

## Decisiones del dueño (08-12-2026)

1. **Pasos y la fila.** Para poner en verde MATE-2.25, 2.26, 2.28, 2.29 y 2.31, un ticket de pasos (`mate-pasos-trozos`) parte cada «N a M» en trozos de 20 páginas como mucho y atrapa el rechazo de la IA, y este ticket cambia la fila «11 a 30» de MATE-2.26 a «1 a 10». Se sigue la respuesta 1 del dueño a `specs-paginas-redactar`.
