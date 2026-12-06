---
fase: aceptacion
area: PANT
depende: [pant-pasos-temas]
toca: [tests/aceptacion/pasos/temas-ficheros.ts, tests/aceptacion/pasos/temas-borrar.ts, docs/tickets/pant-pasos-temas-listo.md]
estado: abierto
---
# Cuatro pasos de los temas de PANT piden el nombre del tema antes de ejecutar la preparación pendiente

**Qué:** en `tests/aceptacion/pasos/temas-ficheros.ts` (los pasos `lo exporta`, línea 99, y el de importar, línea 122) y en `tests/aceptacion/pasos/temas-borrar.ts` (`lo borra` y `lo renombra dejando el nombre vacío`, líneas 69 y 76), `ultimoNombre()` se llama antes de `mundo().listo()`. Los «Dado» de esos escenarios aún están en la cola de preparación y no han guardado el tema, así que `ultimoNombre()` falla con «La aplicación no ha dado ningún tema personal con el que trabajar» aunque la aplicación funcione. Los pasos tienen que ejecutar `mundo().listo()` antes de leer el nombre.

**Hecho cuando:** PANT-7.1, PANT-7.3, PANT-8.3 y PANT-8.9 pasan con la aplicación de `pant-temas` (368 de 372 escenarios del área pasaban sin este arreglo y 372 con él, según el implementador de `pant-temas`), y `make check-aceptacion` da verde.

**Leer primero:** `tests/aceptacion/soporte/acciones-de-temas.ts` (`ultimoNombre`) y `Mundo.listo` en `tests/aceptacion/soporte/mundo.ts`.

## Por qué

Lo encontró el carril `pant-temas` (fase impl), que no puede tocar `tests/aceptacion/`: sus cuatro ficheros siguen en `config/en-rojo/` hasta que este ticket pase. `pant-temas` no puede dar su «Hecho cuando» (los 39 ficheros fuera de `config/en-rojo/`) antes de que este ticket esté fusionado; al fusionarlo, el último PR de `pant-temas` borra esos cuatro ficheros.

## Cómo queda

- Este ticket no toca `src/`, `features/` ni `config/`. El borrado de los cuatro ficheros de `config/en-rojo/` es del último PR de `pant-temas`.
