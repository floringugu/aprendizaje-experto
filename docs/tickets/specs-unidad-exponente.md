---
fase: specs
area: MATE
depende: [mate-unidad-que-se-lee]
toca: [features/material.feature]
estado: abierto
---
# La regla de MATE-2 dice todas las unidades que la corrección no puede leer

**Qué:** la validación del contenido rechaza, en `unidades`, toda unidad que no se lee detrás de un número (`seLeeComoUnidad` en `src/dominio/numero-escrito.ts`, ticket `mate-unidad-que-se-lee`). Eso incluye dos casos que el texto de la regla de MATE-2 no nombra: una unidad que empieza como un exponente («×10³ m», «· 10^-3 m»), que `leerNumero` lee como parte del número, y una hecha solo de espacios, que no deja nada detrás del número. Hoy la regla solo habla de la unidad que, sin espacios, empieza por un dígito, una coma o un punto.

**Hecho cuando:** el texto de la regla (`features/material.feature`, párrafo del ítem numérico) nombra los dos casos, o el dueño decide que no hace falta y el ticket pasa a `descartado`; si se añaden filas a MATE-2.14, pasan sin tocar los pasos ni `src/`; `make check-specs` da verde.

**Leer primero:** `features/material.feature:98-103` (regla) y `:225-236` (MATE-2.14); `src/dominio/numero-escrito.ts` (`seLeeComoUnidad`, `EXPONENTE`, `leerNumero`).

## Detalle

- Dato: `leerNumero('1 ×10³ m')` devuelve `{ valor: 1000, resto: 'm' }`, no la unidad «×10³m»; `leerNumero('1    ')`, `{ valor: 1, resto: '' }`. Con cualquiera de las dos unidades nadie puede acertar el ítem: la primera cambia el valor y la segunda deja la respuesta sin unidad (`falta`).
- Una «e» o una «x» que no completan un exponente sí se leen: «eV» y «x» valen como unidad.
- Los pasos de MATE-2.14 (`tests/aceptacion/pasos/redaccion-rechazos.ts`) toman la lista de unidades de la fila, así que una fila nueva con «×10³ m» no necesita pasos nuevos.
