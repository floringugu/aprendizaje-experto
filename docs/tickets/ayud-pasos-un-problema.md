---
fase: aceptacion
area: AYUD
depende: [specs-exploracion-un-problema]
toca: [tests/aceptacion/pasos/ayuda-prepreguntas.ts, config/en-rojo/AYUD-5.9, docs/tickets/ayud-pasos-un-problema.md, docs/tickets/ayud-exploracion-un-problema.md]
estado: abierto
---
# El paso «O4 solo tiene un ítem de tipo «problema»» existe, y AYUD-5.9 sale del rojo

**Qué:** escribir el paso que le falta a AYUD-5.9 (`features/ayuda.feature:325`), «Dado que O4 solo tiene un ítem de tipo «problema»», en `tests/aceptacion/pasos/ayuda-prepreguntas.ts`, con `reemplazarItems` y un solo ítem de tipo `problema`, como los pasos vecinos de ese fichero (`:69`, `:92` y `:106`). Las otras frases del escenario ya existen (`ayuda-exploracion.ts:61` y `:65`, `ayuda-instruccion.ts:77`). El código ya está en `main` (#207, `src/dominio/ayud/primera-sesion.ts`), así que el escenario debería pasar: entonces borra `config/en-rojo/AYUD-5.9`, como hizo `ayud-pasos-argumentos` con los que ya pasaban, y pasa `docs/tickets/ayud-exploracion-un-problema.md` a `estado: hecho`. Si no pasa, no toques `src/`: déjalo en rojo y escribe en «## Dudas» por qué falla, con su `fichero:línea`.

**Hecho cuando:** el paso existe y no rompe ningún otro escenario; AYUD-5.9 pasa con el código de `main` y ya no está en `config/en-rojo/`; `ayud-exploracion-un-problema` tiene `estado: hecho`; `make check`, `make check-aceptacion` y `npm run tickets` dan verde; y el PR está fusionado.

**Leer primero:** `features/ayuda.feature:209-240` (la regla 5, con la frase de AYUD-5.9 en `:234`) y `:325-335` (el escenario); `tests/aceptacion/pasos/ayuda-prepreguntas.ts:60-115` (los pasos que reemplazan ítems); la duda de `docs/tickets/specs-exploracion-un-problema.md` («## Dudas»); `docs/tickets/ayud-pasos-argumentos.md` (un ticket de pasos vecino que sacó escenarios del rojo).

## Por qué

`ayud-exploracion-un-problema` (#207, 06-12-2026) programó la regla con tests unitarios, pero AYUD-5.9 se quedó en rojo: su paso no existía y un carril impl no toca `tests/aceptacion/` («Rutas por fase» de `CLAUDE.md`). Lo pedían las dudas de `specs-exploracion-un-problema` y de `ayud-exploracion-un-problema`.

## Decisiones del dueño (06-12-2026)

1. **Un ticket de pasos pequeño escribe la frase**, como proponían los dos carriles. `ayud-cierre` lo espera.
2. **Este ticket saca AYUD-5.9 del rojo y cierra `ayud-exploracion-un-problema`.** El código ya está en `main`, así que con el paso el escenario pasa, y la comprobación de aceptación no deja un escenario en `config/en-rojo/` que no falla (`scripts/arnes/comun/estado-escenarios.ts`). Ya no hace falta un relevo del ticket de código (el orquestador, dentro de la misma decisión).
