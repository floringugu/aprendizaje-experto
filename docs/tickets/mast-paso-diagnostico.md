---
fase: aceptacion
area: MAST
depende: [mast-rangos]
toca: [tests/aceptacion/soporte/rangos-pant.ts, tests/aceptacion/soporte/mundo.ts, config/en-rojo/MAST-12.2, docs/areas/MAST.md, docs/tickets/mast-paso-diagnostico.md]
estado: abierto
---
# El paso «la persona está en la fase «diagnostico»» deja al dominio en el diagnóstico, y MAST-12.2 sale del rojo

**Qué:** arregla el paso `que la persona está en la fase {texto}` cuando la fase es «diagnostico» (`ponerElDominioEnFase`, `tests/aceptacion/soporte/rangos-pant.ts:128-135`): hoy deja en la cola de preparación el «novato» de los Antecedentes de `features/dominio.feature:24-27`, que corre antes y deja a la persona en esa fase; después `abrirDominio` no la devuelve al diagnóstico. El paso tiene que descartar lo que haya en la cola de fases (`pendientes` de `tests/aceptacion/soporte/mundo.ts:98`, hoy privado) antes de poner el diagnóstico, con un método de `Mundo` que lo diga, sin abrir el campo. Después borra `config/en-rojo/MAST-12.2` y, si cambia lo que cuenta el archivo del área, `docs/areas/MAST.md`.

**Hecho cuando:** MAST-12.2 pasa con la implementación de `mast-rangos` (ya en `main`), su fichero de `config/en-rojo/` está borrado, los escenarios de PANT que usan el mismo paso con «diagnostico» (si los hay) siguen como estaban, y `make check` y `make cerrar-area A=MAST` dan verde.

**Leer primero:** `tests/aceptacion/soporte/rangos-pant.ts:128-140`; `tests/aceptacion/soporte/mundo.ts:90-175,205-235` (la cola `pendientes`, `preparar`, `tomarCola`); `features/dominio.feature:24-27,696-702`; la sección «## Diseño» y las notas de `docs/tickets/mast-rangos.md`.

## Por qué

Con `mast-rangos` hecho, 15 de los 16 escenarios de MAST-9 a 12 pasan y salen de `config/en-rojo/`. MAST-12.2 sigue en rojo por el paso, no por la aplicación: se comprobó con un parche temporal que vacía la cola al poner el diagnóstico, y con él el escenario pasa (7 pasos de 7) sin tocar `src/`. Es un cambio de `tests/aceptacion/`, que impl no puede tocar (plan §6, rutas por fase), y por eso va a un ticket aparte. `rangos-pant.ts` lo escribió `pant-pasos-rangos` y `contenido.ts` lo llama desde `ponerEnFase`, pero el paso era ya así desde `mast-pasos-rangos` (`c6d739f`), que no pudo verlo: todos los escenarios caían antes por «Sin implementar».
