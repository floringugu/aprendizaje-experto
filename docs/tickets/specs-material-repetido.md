---
fase: specs
area: MATE
depende: []
toca: [features/material.feature, config/peticion-ia.md, config/en-rojo/MATE-*, docs/tickets/specs-material-repetido.md, docs/tickets/*-repetidos.md]
estado: abierto
---
# La IA no redacta lo que ya existe, y señala lo que puede estar repetido

**Qué:** hoy la IA recibe solo los objetivos, las categorías y las tareas aprobados (`config/peticion-ia.md:5`). No ve lo que espera revisión ni ningún ítem, así que con varios documentos que se solapan redacta objetivos e ítems que ya existen, y solo la persona los encuentra al revisar. Especificar que la IA reciba además los objetivos y las tareas pendientes de revisar y el enunciado de cada ítem, aprobado o pendiente, sin su respuesta; que no redacte lo que ya existe; y que, si duda, lo diga en un campo del borrador con el id de la pieza que podría repetir. La aplicación comprueba que ese id existe y pone la marca «Posible repetida de `<id>`», y la revisión enseña la pieza junto a la otra para que la persona la apruebe o la descarte. Crea los tickets que le siguen, como `specs-rangos`.

**Hecho cuando:** los escenarios fijan qué recibe la IA (con lo pendiente y los enunciados, nunca las respuestas); que no redacta lo que ya existe; el campo del borrador, la marca y qué pasa si el id no existe o es de la propia pieza; que la revisión enseña las dos piezas lado a lado; y que la marca no aprueba ni descarta nada sola. `config/peticion-ia.md` dice lo mismo, los escenarios nuevos están en `config/en-rojo/`, los tickets que le siguen están escritos y `make check-specs` da verde.

**Leer primero:** `config/peticion-ia.md:5` (lo que recibe la IA), `:19` (G1) y `:20` (G2: crea un objetivo nuevo solo si ninguno aprobado sirve); `features/material.feature:138` (MATE-2, los borradores), `:574` (MATE-3, las marcas las pone la aplicación), `:669` (la revisión, y el «antes de» que la IA escribe en una tarea) y `:789` (cada pieza se aprueba una a una); `docs/tickets/specs-rangos.md`, como modelo de los tickets que siguen; y `docs/tickets/specs-paginas-redactar.md:41` («Fuera de este ticket»).

## Por qué

El 12-12-2026, al añadir material de varios documentos que se solapan, el dueño vio objetivos e ítems repetidos en los borradores. La petición explica por qué: la IA recibe los objetivos aprobados (id e instrucción), las categorías aprobadas y las tareas aprobadas (id y enunciado) (`config/peticion-ia.md:5`). No ve lo que espera revisión, que con varios documentos seguidos es casi todo, ni ningún ítem. G2 le pide crear un objetivo nuevo solo si ninguno aprobado sirve (`config/peticion-ia.md:20`), y no puede cumplirlo con lo que no ve. Nada avisa de un repetido: las marcas solo comprueban la fuente, la cita y los pasos (`features/material.feature:574`).

## Decisiones del dueño (12-12-2026)

1. **La IA recibe también lo pendiente y los enunciados**: los objetivos y las tareas que esperan revisión, y el enunciado de cada ítem, aprobado o pendiente. Nunca la respuesta: no la necesita para ver si un ítem pregunta lo mismo, y la petición no crece con lo que no hace falta.
2. **No redacta lo que ya existe, y si duda lo señala.** La revisión enseña la pieza señalada junto a la otra, y la persona elige. Ya decidido: las marcas las pone la aplicación, no la IA (`features/material.feature:574`, MATE-3). Por eso la IA no pone la marca. Escribe el id en un campo del borrador, como el «antes de» de las tareas (`features/material.feature:669`), y la aplicación comprueba que existe y pone la marca. Nada se descarta solo: cada pieza se aprueba una a una (`features/material.feature:789`).
3. **Respaldo: `@extrapolacion`, decisión del autor.** El informe no trata la detección de repetidos.
4. **Sin dependencias.** Mientras MATE tenga escenarios pendientes de otro cambio, el ticket queda bloqueado solo (`scripts/arnes/comun/estado-tickets.ts:132`). Va antes que `specs-dominio-entrevista`, que depende de él: con las fuentes que propone la app, los repetidos crecerían.
5. **Fuera de este ticket.**
   - El solape de páginas entre trozos de un mismo documento sigue en «Fuera de este ticket» de `docs/tickets/specs-paginas-redactar.md`.
   - Colocar y reordenar objetivos, y los niveles, van a `specs-grafo-prerrequisitos`.
6. **Crea los tickets que le siguen**, como `specs-rangos`: el de los pasos de aceptación y el de impl, con ids acabados en `-repetidos`.
7. **Lo fusiona el dueño:** `features/` y `config/peticion-ia.md` tienen dueño en `.github/CODEOWNERS`.
