---
fase: aceptacion
area: PANT
depende: [pant-pasos-temas, pant-cierre]
toca: [tests/aceptacion/pasos/temas-ficheros.ts, tests/aceptacion/pasos/temas-borrar.ts, config/cerradas/PANT, config/en-rojo/PANT-*, docs/tickets/pant-pasos-temas-listo.md]
estado: abierto
---
# Cuatro pasos de los temas de PANT piden el nombre del tema antes de ejecutar la preparación pendiente, y con ellos se cierra PANT

**Qué:** dos cosas, en el PR #168. Primero, el arreglo: en `tests/aceptacion/pasos/temas-ficheros.ts` (los pasos `lo exporta`, línea 99, y el de importar, línea 122) y en `tests/aceptacion/pasos/temas-borrar.ts` (`lo borra` y `lo renombra dejando el nombre vacío`, líneas 69 y 76), `ultimoNombre()` se llama antes de `mundo().listo()`. Los «Dado» de esos escenarios aún están en la cola de preparación y no han guardado el tema, así que `ultimoNombre()` falla con «La aplicación no ha dado ningún tema personal con el que trabajar» aunque la aplicación funcione. Los pasos tienen que ejecutar `mundo().listo()` antes de leer el nombre. Segundo, el último paso del cierre de PANT (plan §16, paso 8): con el arreglo puesto, `make cerrar-area A=PANT` en verde, crear `config/cerradas/PANT` y borrar los cuatro ficheros de `config/en-rojo/` (PANT-7.1, PANT-7.3, PANT-8.3 y PANT-8.9), todo en ese mismo PR.

**Hecho cuando:** PANT-7.1, PANT-7.3, PANT-8.3 y PANT-8.9 pasan con la aplicación de `pant-temas` (368 de 372 escenarios del área pasaban sin este arreglo y 372 con él, según el implementador de `pant-temas`), `make cerrar-area A=PANT` y `make check-aceptacion` dan verde, `config/cerradas/PANT` existe, no queda ningún `PANT-*` en `config/en-rojo/` y el dueño ha fusionado el PR, porque `config/cerradas/` tiene dueño.

**Leer primero:** `tests/aceptacion/soporte/acciones-de-temas.ts` (`ultimoNombre`) y `Mundo.listo` en `tests/aceptacion/soporte/mundo.ts`; el plan §16, pasos 6 a 8 (`git grep -n "^## 16" -- docs/plan.md`); `escenariosEnRojo` en `scripts/arnes/comun/alcance.ts:97`.

## Por qué

Lo encontró el carril `pant-temas` (fase impl), que no puede tocar `tests/aceptacion/`: sus cuatro ficheros siguen en `config/en-rojo/` hasta que este ticket pase. Con el arreglo, esos cuatro escenarios pasan y no pueden seguir en `config/en-rojo/`. Pero son los últimos de PANT en esa carpeta, y el arnés trata un área abierta sin ningún fichero ahí como «fallan todos» (`escenariosEnRojo`, `scripts/arnes/comun/alcance.ts:97`). La única salida verde es que salgan de la lista con el cierre de PANT (`Makefile:57`, plan §16). El carril de `pant-cierre` es impl y no puede tocar `tests/aceptacion/`, mientras que la fase aceptacion sí puede crear `config/cerradas/` y borrar `config/en-rojo/` (`scripts/arnes/rutas-fase.ts:114`). Por eso el último paso del cierre va con este arreglo, y este ticket depende de `pant-cierre`, que deja hecho todo lo demás.

## Decisiones del dueño (06-12-2026)

1. **Esperar al cierre: el PR #168 de este ticket queda abierto sin fusionar, y el último paso del cierre de PANT (`make cerrar-area A=PANT`, `config/cerradas/PANT` y el borrado de los cuatro ficheros de `config/en-rojo/`) va en él, junto con el arreglo de los pasos.** Porque el arreglo y el borrado no pueden fusionarse por separado: sin el arreglo los cuatro escenarios fallan y no se pueden sacar de `config/en-rojo/`; con el arreglo y sin el cierre, PANT queda con cero ficheros en `config/en-rojo/` y el arnés lo lee como «fallan todos». Y `pant-cierre`, al ser impl, no puede tocar `tests/aceptacion/` para hacer el arreglo él.

## Cómo queda

- Este ticket no toca `src/` ni `features/`. Toca `config/cerradas/PANT` y `config/en-rojo/PANT-*`, que la fase aceptacion puede crear y borrar. Su PR espera el visto bueno del dueño.
- Depende de `pant-cierre`, que hace los pasos 3 a 7 del plan §16. El borrado de los cuatro ficheros ya no es del último PR de `pant-temas`: `pant-temas` ajusta su «Hecho cuando» por su cuenta.
