---
fase: aceptacion
area: BUCL
depende: [bucl]
toca: [tests/aceptacion/soporte/calibracion.ts, config/en-rojo/BUCL-2.5, docs/tickets/bucl-pasos-sesion.md]
estado: abierto
---
# El soporte de BUCL-2.5 abre la práctica con un objetivo

**Qué:** BUCL-2.5 falla antes de llegar al bucle. `abrirSesionDePracticaAntesDelBucle` (`tests/aceptacion/soporte/calibracion.ts:221`) llama a `iniciarSesionDePractica(mundo)` sin objetivo, y RECU exige uno (`src/aplicacion/recu/practica.ts:50`). Pásale `{ objetivo: 'O1' }`, o el objetivo que nombre el escenario si `features/bucle.feature:84-96` nombra otro. Mira con `git grep -n abrirSesionDePracticaAntesDelBucle -- tests/aceptacion/` qué otros escenarios usan esa función: tienen que seguir como estaban. Comprueba que BUCL-2.5 pasa con el código de `bucl` y borra `config/en-rojo/BUCL-2.5`. Si después del arreglo falla por otra cosa del código, no la arregles aquí: déjalo en rojo y escribe en «## Dudas» por qué falla, con su `fichero:línea`.

**Hecho cuando:** BUCL-2.5 pasa con `npx cucumber-js --profile area --tags '@BUCL-2.5'`; `config/en-rojo/BUCL-2.5` está borrado; los demás escenarios que usan `abrirSesionDePracticaAntesDelBucle` siguen como estaban; `make check` da verde; y el PR está fusionado.

**Leer primero:** `features/bucle.feature:84-96` (BUCL-2.5 y 2.6); `tests/aceptacion/soporte/calibracion.ts:200-230`; `src/aplicacion/recu/practica.ts:40-60`; el «Hecho cuando» de `docs/tickets/bucl.md`.

## Por qué

`bucl` (PR #188) dejó BUCL-2.5 en rojo porque su arreglo es de la fase aceptación, y un carril impl no toca `tests/aceptacion/` (`docs/tickets/bucl.md:12`).

## Decisiones del dueño (06-12-2026)

1. **Arreglar la prueba, no el código.** La aplicación hace bien en pedir un objetivo para practicar; lo que falla es el soporte de la prueba.
