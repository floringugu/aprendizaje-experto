---
fase: aceptacion
area: MATE
depende: [mate-pasos-iconos]
toca: [tests/aceptacion/soporte/escenario-material.ts, docs/tickets/mate-pasos-objetivo-nombrado.md]
estado: abierto
---
# El objetivo de prueba de los pasos de MATE-2 trae nombre e icono, como pide MATE-10.1

**Qué:** `objetivoDePrueba` (`tests/aceptacion/soporte/escenario-material.ts:253`) devuelve el objetivo que entrega la IA en los escenarios de MATE-2 sin `nombre` ni `icono`. Con la validación de `mate-iconos-datos` (MATE-10.1 y 10.2: un objetivo sin nombre o sin icono se aparta del borrador) ese objetivo ya no entra y falla el escenario `features/material.feature:183` (MATE-2.1, ejemplo «un objetivo»), que está en el perfil por defecto porque MATE está cerrada. Añade al objeto `nombre: `Nombre de ${id}`` e `icono: 'tema-general'`, los mismos valores por defecto que ya usa `tests/aceptacion/soporte/nombres-iconos.ts:152`. No cambia lo que prueba ningún escenario: el nombre y el icono son válidos con el límite y el catálogo de `config/parametros/`.

**Hecho cuando:** `make check` da verde sobre `origin/main` y, aplicando encima los commits de `mate-iconos-datos` (`git -C /home/florin/aprendizaje-experto-mate-iconos-datos log --oneline origin/main..HEAD`, con `git diff origin/main <hash> -- src/ config/en-rojo/ | git apply` y después `git checkout -- src/ config/`), `npx cucumber-js` (perfil por defecto) da 551 escenarios en verde.

**Leer primero:** la duda 3 de `docs/tickets/mate-iconos-datos.md` (`git grep -n "objetivoDePrueba" -- docs/tickets/mate-iconos-datos.md`); `tests/aceptacion/soporte/escenario-material.ts:253-260`; `tests/aceptacion/soporte/nombres-iconos.ts:150-153`.

## Por qué

Con la validación de `mate-iconos-datos`, `npx cucumber-js` da 550 escenarios en verde y 1 en rojo (`features/material.feature:183`): el borrador queda con `objetivos: []` porque el objetivo de prueba no trae nombre ni icono. Con esas dos líneas añadidas en local, 551 en verde. La regla de rutas por fase no deja a un carril impl tocar `tests/aceptacion/`, así que sin este ticket el push de `mate-iconos-datos` queda bloqueado.
