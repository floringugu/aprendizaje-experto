---
fase: impl
area: ARNES
depende: [specs-icono-objetivo]
toca: [config/parametros/catalogo_iconos_objetivo.json, docs/areas/PANT/maquetas/catalogo-iconos.html, docs/areas/PANT/maquetas/revision-icono.html, docs/areas/PANT/maquetas/revision-icono-todos.html, docs/areas/PANT/maquetas/index.html, docs/areas/PANT/maquetas/componentes/revision-iconos.css, tests/unidad/interfaz/maqueta-catalogo-iconos.test.ts, docs/tickets/arnes-catalogo-iconos.md, docs/tickets/specs-icono-objetivo.md, docs/areas/PANT/DESIGN.md]
estado: hecho
---
# El catálogo de iconos de los objetivos, con sus unos 150 dibujos en la maqueta

**Qué:** escribe `config/parametros/catalogo_iconos_objetivo.json`, el catálogo fijo de MATE-10, y dibuja en la maqueta los iconos que aún no tienen dibujo. El catálogo tiene unos 150 iconos, unos 10 por ámbito, en los 15 ámbitos de la decisión 6 de `docs/tickets/specs-icono-objetivo.md`, en este orden: matemáticas, física, química, biología, medicina, ingeniería, informática, economía y empresa, derecho, filosofía, historia y geografía, lenguas y literatura (con filología inglesa), arte y música, psicología y educación, y «Tema general», el de respaldo, al final.
- **Formato:** el de los demás parámetros (`descripcion`, `valor`, `seccion`, `nivel_evidencia`, `extrapolacion` y `nota`, que comprueba `scripts/arnes/comun/parametros.ts`). `valor` es la lista de ámbitos en su orden, como la tabla de los Antecedentes de MATE-10 (`features/material.feature:976`), y cada ámbito lleva su nombre y sus iconos en orden, cada uno con su `id` y su `tema`. El `tema` es lo que la petición pasa a la IA para elegir: una frase corta con los temas que ese icono representa.
- **Ids:** son únicos, en minúsculas y sin tildes, con guiones. Los 68 de la muestra de `docs/areas/PANT/maquetas/catalogo-iconos.html` conservan su id y su dibujo, salvo tres que cambian de nombre en todas las páginas de la maqueta: «limite» pasa a «limites», «derivada» a «derivadas» y «carpeta» a «tema-general». Así el catálogo lleva los cuatro que ya usan las features: «limites», «derivadas», «cadena» y «tema-general».
- **Dibujos:** los que faltan, unos 82, van en la misma página de la muestra, con el mismo trazo y la misma retícula que los 68. Son dibujos propios: ninguno copia el logo ni el icono de una marca o de una aplicación, y ningún texto las nombra. «Ver todos» (`revision-icono-todos.html`) enseña el catálogo entero, por ámbitos.
- **Prueba:** `tests/unidad/interfaz/maqueta-catalogo-iconos.test.ts` comprueba que cada id del catálogo tiene un dibujo en `catalogo-iconos.html` y que no sobra ninguno, para que `impl-icono-objetivo-pant` copie los dibujos sin perder ninguno.
- **Ticket de partida:** en `docs/tickets/specs-icono-objetivo.md`, la nota 6 de «Tickets que hacen falta después» y la duda e dicen que el catálogo lo hace este ticket y no `specs-catalogo-iconos`.

**Hecho cuando:**
- El catálogo tiene unos 150 iconos en los 15 ámbitos, con los cuatro ids que usan las features, y pasa la comprobación de los parámetros.
- Cada id tiene su dibujo en la muestra, y la prueba nueva lo comprueba.
- La muestra y «Ver todos» se ven a 412 px, en claro y en oscuro, con `agent-browser`, y las capturas van en el PR.
- El dueño ha visto los dibujos en la página que publica el orquestador y ha fusionado el PR, porque `config/parametros/` tiene dueño.
- `make check` da verde.

**Leer primero:** `docs/tickets/specs-icono-objetivo.md`, las decisiones 3, 6 y 7, la nota 6 y la duda e (`git grep -n "catálogo" -- docs/tickets/specs-icono-objetivo.md`); `features/material.feature:938-980`, la regla de MATE-10 y sus Antecedentes; `docs/areas/PANT/maquetas/catalogo-iconos.html`, `revision-icono.html` y `revision-icono-todos.html`; `config/parametros/longitud_maxima_nombre_objetivo.json`, el modelo de un parámetro de decisión del dueño; `scripts/arnes/comun/parametros.ts`.

## Por qué

`impl-icono-objetivo-mate` necesita el catálogo antes de empezar (duda e de `docs/tickets/specs-icono-objetivo.md`). Un ticket `specs` de MATE no puede escribirlo, y se bloquearían el uno al otro:
- specs no empieza en un área cerrada con escenarios en rojo de otro cambio (`scripts/arnes/comun/estado-tickets.ts:129-133`), y MATE-10 sigue en rojo hasta que exista el catálogo;
- `config/parametros/` solo lo escriben specs y ARNES (`scripts/arnes/rutas-fase.ts:60-63`).

## Decisiones del dueño (07-12-2026)

1. **Un ticket ARNES y no uno specs de MATE.** Desbloquea el catálogo en un solo PR y sin cambiar la regla del arnés.
2. **Solo cambian de nombre tres ids de la maqueta:** «limite», «derivada» y «carpeta», a «limites», «derivadas» y «tema-general». Los otros 65 y los dibujos se quedan como los aprobó el dueño en #231. No se toca ninguna feature: «limites», «derivadas», «cadena» y «tema-general» salen en `features/pantallas.feature:685` y `:788`, `features/bucle.feature:154` y `features/material.feature:1037`.
3. **Los unos 82 iconos que faltan se dibujan aquí, en la maqueta.** Así el dueño aprueba los ids y los dibujos juntos, en el mismo PR, antes de que `impl-icono-objetivo-pant` los lleve a la aplicación.

Ya estaban decididas en `docs/tickets/specs-icono-objetivo.md` (07-12-2026): el catálogo fijo (decisión 3), unos 150 iconos en unos 15 ámbitos (decisión 6) y los 12 sugeridos con «Ver todos» (decisión 7).
