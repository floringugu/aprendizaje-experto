---
fase: impl
area: PANT
depende: []
toca: [src/interfaz/iconos/, src/dominio/pant/nombre-de-respaldo.ts, tests/unidad/interfaz/iconos/, tests/unidad/dominio/pant/nombre-de-respaldo.test.ts, docs/areas/PANT/maquetas/catalogo-iconos.html, docs/areas/PANT.md, docs/deuda-diseno.md, docs/tickets/pant-iconos-dibujos.md]
estado: abierto
---
# PANT: los 148 iconos de los objetivos dibujados en la aplicación, y el nombre de respaldo de un objetivo

**Qué:** pasa a `src/interfaz/iconos/` los 148 dibujos del catálogo, que hoy solo están en la maqueta (`docs/areas/PANT/maquetas/catalogo-iconos.html`, cada uno con su id en `data-icono`), con una función que da el dibujo de un id para pintarlo en una pantalla, a cualquier tamaño y con el color del texto. Redibuja el casco de «Obra civil» (`casco`), que a 20 px no se reconoce, en la maqueta y en la aplicación. Escribe además, como función pura de `src/dominio/pant/`, la regla del nombre de respaldo de PANT-14 (`features/pantallas.feature:783`): la instrucción, con los saltos de línea y los espacios seguidos como un solo espacio y sin los de los extremos, se queda entera si cabe en el límite, y si no se corta antes de la primera palabra que no cabe, con «…», que cuenta como un carácter; el caso de la primera palabra que no cabe sola, como lo dice la regla. El límite llega como argumento (`config/parametros/longitud_maxima_nombre_objetivo.json`). Ninguna pantalla la usa todavía: la usan `pant-rangos` y `mate-iconos-datos`, para que haya una sola.

**Hecho cuando:** cada id de `config/parametros/catalogo_iconos_objetivo.json` tiene su dibujo en `src/interfaz/iconos/`, y una prueba lo comprueba en los dos sentidos (ni un id sin dibujo ni un dibujo sin id) y que cada dibujo es el mismo que el de la maqueta, para que no se separen; el casco nuevo se reconoce a 20 px, visto con `agent-browser` en claro y en oscuro, con la captura enlazada en el PR, y `tests/unidad/interfaz/maqueta-catalogo-iconos.test.ts` sigue en verde; la regla del recorte tiene sus pruebas con los casos de PANT-14.3 y la cobertura del dominio sigue en el 100 %; `make check` da verde; y el PR está fusionado.

**Leer primero:** `docs/areas/PANT/maquetas/catalogo-iconos.html` y su prueba, `tests/unidad/interfaz/maqueta-catalogo-iconos.test.ts`; `config/parametros/catalogo_iconos_objetivo.json`, solo su `descripcion` y el primer ámbito; `features/pantallas.feature:783-850` (PANT-14); `docs/areas/PANT/DESIGN.md`, «Iconos de los objetivos» (`git grep -n "Iconos de los objetivos" -- docs/areas/PANT/DESIGN.md`); `docs/areas/PANT.md`, «Mecanismo».

## Por qué

Los 148 dibujos solo están en la maqueta (`arnes-catalogo-iconos`, 07-12-2026) y `src/interfaz/iconos/` no existe. Los necesitan tres tickets: `pant-rangos` (Progreso), `mate-iconos-revision` (la rejilla y «Ver todos») y `pant-iconos-nombres`. La regla del recorte la necesitan `pant-rangos` (el nombre de respaldo en Progreso) y `mate-iconos-datos` (el nombre con que se enseña un objetivo, que usan después `pant-iconos-nombres`, `bucl-nombres-rangos` y `cali`). Escrita aquí, antes que todos, no se repite, como sí pasó con la regla de `D-PANT-9` (`docs/deuda-diseno.md`).

## Decisiones del dueño (07-12-2026)

1. **Un ticket pequeño antes, para los dibujos.** Lo usan los otros tres sin pisarse la misma carpeta («Un ticket pequeño antes (recomendado)», en la entrevista de los tickets de iconos).
2. **El casco se redibuja aquí.** Lo vio el orquestador al revisar las capturas de `pant-maqueta-rangos` y estaba apuntado en `docs/tickets/pant-rangos.md`.
3. **La regla del recorte va aquí, como función pura y en un solo sitio.** Es la respuesta del dueño a la duda «¿Cómo se llama un objetivo que no tiene nombre ni propuesta?» de `docs/tickets/specs-icono-objetivo.md`: la instrucción recortada a 30 caracteres, con la palabra entera y «…», y el icono «tema-general» (resumen de la entrevista, confirmado por el dueño).
