---
fase: aceptacion
area: MATE
depende: [mate-paginas-redactar, specs-trozo-propuesto]
toca: [tests/aceptacion/pasos/material-paginas-redactar.ts, config/en-rojo/MATE-2.*, docs/tickets/mate-pasos-trozos.md]
estado: abierto
---
# MATE: los pasos de redactar por trozos parten cada «N a M» en trozos de 20 y atrapan el rechazo de la IA

**Qué:** en `tests/aceptacion/pasos/material-paginas-redactar.ts`, el «Dado … ha redactado … N a M» (cerca de la línea 181) deja de llamar a `redactarBorrador` una vez por rango: parte cada rango en trozos de 20 páginas como mucho y redacta cada uno, como haría el dueño desde la pantalla. `redactarTrozo` (cerca de la línea 100) atrapa el rechazo de la IA y lo guarda para el «Entonces», en vez de dejar que el escenario caiga. Con eso, MATE-2.25, 2.26, 2.28, 2.29 y 2.31 salen de `config/en-rojo/`.

**Hecho cuando:** los cinco escenarios pasan sin estar en `config/en-rojo/` y salen de allí, y `npm run tickets` y la comprobación de la fase aceptacion dan verde. El PR solo toca la lista blanca y se fusiona solo.

**Leer primero:** `tests/aceptacion/pasos/material-paginas-redactar.ts:95-110` y `:175-190`; las Reglas MATE-2.25 a 2.31 de `features/material.feature` (`git grep -n -E "MATE-2\.(25|26|28|29|31)" -- features/material.feature`); y la duda respondida de `docs/tickets/mate-paginas-redactar.md` (`git grep -n "Respuesta (dueño" -- docs/tickets/mate-paginas-redactar.md`).

## Por qué

`mate-paginas-redactar` dejó los cinco escenarios en `config/en-rojo/`. Para el código ya funcionan, pero los pasos piden de una vez rangos de más de 20 páginas, que la aplicación rechaza, y el rechazo de la IA tira el escenario antes de su «Entonces». Lo apuntó en «## Dudas» de su ticket.

## Decisiones del dueño (08-12-2026)

1. **Pasos y la fila.** Este ticket arregla los pasos (trozos de 20 como mucho y el rechazo atrapado), y `specs-trozo-propuesto` cambia la fila «11 a 30» de MATE-2.26 a «1 a 10». Los cinco siguen en `config/en-rojo/` hasta que los dos estén en `main`.
