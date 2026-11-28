---
fase: impl
area: ARNES
depende: [arnes-deuda-ids]
toca: [docs/tickets/arnes-estado-por-area.md]
estado: abierto
---
# El reparto por área de `EstadoDominio` y `EstadoPersona` queda diseñado, con firmas, en el ticket que lo implementa

**Qué:** primera mitad del paso 4d del rediseño del arnés (decisión Q25). `EstadoDominio` (`src/aplicacion/estado.ts:92-230`) y `EstadoPersona` (`:231-248`) guardan juntos los datos de todas las áreas, así que cada área que añade estado edita las mismas líneas. Este ticket diseña con el skill `codebase-design` cómo se reparten por área: qué parte es de cada una, cómo se reúnen y qué ve el resto de `src/`. Hay que diseñarlo dos veces: el diseño elegido y otro radicalmente distinto, con el motivo del descarte. `Entorno` (`:251-255`) no tiene punto de extensión y solo cambia si el diseño lo pide. Las firmas y los comentarios de interfaz van a la sección «## Diseño» de `docs/tickets/arnes-estado-por-area.md`, no a `src/`, porque `knip` (paso `codigo-muerto` de `make check`) rechaza exportaciones sin uso.

**Hecho cuando:** «## Diseño» de `arnes-estado-por-area` dice a qué área va cada campo y cada método de `EstadoDominio` y de `EstadoPersona`, con las firmas y los comentarios de interfaz; dice cómo pasa a la interfaz nueva cada uno de los ficheros que importan `estado.ts`; trae el diseño descartado y por qué; enseña que un área nueva añade su estado con, como mucho, una línea en una lista ordenada de `estado.ts`; `make check` da verde.

**Leer primero:** `src/aplicacion/estado.ts`; las partidas D36 y D37 de `docs/deuda-diseno.md:43-44`; quién lo importa (`git grep -l "estado\.ts'" -- src tests`, 14 ficheros el 28-11-2026); `docs/tickets/arnes-estado-por-area.md`; el skill `codebase-design`.

## Por qué

- Prueba del área de juguete (28-11-2026): un área con estado propio añade campos a `EstadoDominio` (`estado.ts:93-100`), con sus métodos hasta `:225`, o a `EstadoPersona` (`:231-248`). Lo hicieron 6 de los 48 PR de producto (#11, #30, #40, #61 y #62, de impl, y #15, de aceptación), de MAST, RECU y PANT.
- Medida del acierto del `toca`: `estado.ts` se escapó del `toca` en 3 tickets (`mast-transferencia`, `recu-reintentos` y `pant-pasos`).
- D36 y D37 ya anotan fugas de información en el mismo fichero.
