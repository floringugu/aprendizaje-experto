# El sistema de diseño de PANT

Las maquetas de `maquetas/` son este sistema dibujado, y sus módulos de CSS (sección «Los ficheros del CSS») son su versión en CSS: las pantallas de verdad (`pant-pantallas`, `pant-pantallas-material`) copian sus variables y sus clases. Este fichero manda sobre el §17.1 y el §17.2 del plan mientras estos digan Frutiger Aero y Selawik (decisión 11 del ticket `pant-maquetas`).

## Tema y ambiente

Un cuaderno de estudio con un toque de juego. Fondo de papel cálido, tinta casi negra, Inter en pesos altos, bordes finos de tinta, bloques de color pastel y botones oscuros. El toque de juego es la banda de color que sube al comprobar una respuesta: verde si acierta y coral si falla, como en las apps de idiomas, pero sin rachas ni puntos inventados.

Hay dos temas, claro y oscuro. El tema sigue al del sistema, y Ajustes lo puede fijar (`<html data-tema="claro">` o `data-tema="oscuro"`). El tema oscuro no invierte: el papel pasa a un marrón casi negro, los pastel pasan a tonos hondos del mismo color, y la tinta sigue encima de todos ellos.

Los textos y los datos de las maquetas salen del dominio de prueba «ficticio» de las features (los objetivos O1-O3, los ítems I1 e I7-I10, el tema T3, «apuntes.pdf» p. 12, «https://ejemplo.org/solo-imagenes», «Porque b cumple la regla R1.»). No hay ninguna cifra inventada.

## Colores

Cada color es una variable con sus dos temas: `--nombre: light-dark(claro, oscuro);`. El contraste se calcula con la fórmula de WCAG 2.2: cada texto llega a 4,5:1 sobre todos sus fondos, y el foco y los bordes de los controles, a 3:1 (WCAG 1.4.11). La prueba `tests/unidad/interfaz/maquetas.test.ts` lo vuelve a medir.

| Variable | Claro | Oscuro | Papel | Contraste (claro · oscuro) |
| --- | --- | --- | --- | --- |
| `--papel` | `#f6f1e7` | `#171512` | Fondo de la página, de los controles segmentados y de las citas. | Fondo. |
| `--superficie` | `#fffdf8` | `#23201b` | Fondo de los bloques sin color, las opciones, los campos, la barra de pestañas y la hoja. | Fondo. |
| `--tinta` | `#1c1a17` | `#f3eee4` | Texto principal, sobre el papel, la superficie y los cuatro bloques. | Papel 15,4 · 15,8; superficie 17,1 · 14,0; bloques 13,1-14,1 · 10,7-11,8. |
| `--tinta-suave` | `#5a5348` | `#bdb5a6` | Texto secundario, la escala del deslizador, las pestañas sin elegir y el hueco reservado. | Papel 6,7 · 9,0; superficie 7,5 · 8,0; bloques 5,7-6,2 · 6,1-6,7. |
| `--linea` | `#1c1a17` | `#847c6e` | Borde de los bloques, los botones secundarios, las opciones, los campos y los filtros. | Papel 15,4 · 4,4; superficie 17,1 · 3,9 (mínimo 3). |
| `--linea-suave` | `#d8cfbe` | `#3a362f` | Separador entre las filas de una lista y marco de los diagramas. Es decoración: no delimita ningún control. | Sin mínimo. |
| `--bloque-melocoton` | `#ffd8c2` | `#4a2c1f` | Bloque de lo que pide atención (un diagnóstico pendiente) y la marca de aviso. | Fondo de texto. |
| `--bloque-menta` | `#cdebd8` | `#1d3a2a` | Bloque de lo que está listo y la marca de hecho. | Fondo de texto. |
| `--bloque-cielo` | `#cfe3f6` | `#1c2f45` | Bloque informativo y la opción elegida antes de comprobar. | Fondo de texto. |
| `--bloque-limon` | `#f6e8a8` | `#3b3416` | La pestaña activa y el resaltado (`mark`) de la cita de la fuente. | Fondo de texto. |
| `--boton` | `#1c1a17` | `#f3eee4` | Fondo del botón principal, el filtro y el segmento elegidos, el interruptor encendido y el aviso de «Deshacer». | Fondo. |
| `--boton-texto` | `#fffdf8` | `#171512` | Texto sobre `--boton`. | 17,1 · 15,8. |
| `--acierto` | `#8fdca6` | `#1f5a35` | Banda del acierto y la opción correcta. | Fondo. |
| `--acierto-tinta` | `#0c2416` | `#e6faec` | Texto sobre `--acierto`. | 10,1 · 7,5. |
| `--fallo` | `#ffb39f` | `#6e2617` | Banda del fallo y la opción fallada. | Fondo. |
| `--fallo-tinta` | `#2e0c04` | `#ffeae3` | Texto sobre `--fallo`. | 10,4 · 9,3. |
| `--error` | `#a1260e` | `#ffa38c` | El borde del campo con error y su mensaje, debajo del campo. | Papel 6,7 · 9,4; superficie 7,4 · 8,4. |
| `--foco` | `#0b57d0` | `#8ab4f8` | El anillo del foco (3 px, separado 3 px). | Papel 5,7 · 8,6; superficie 6,3 · 7,7 (mínimo 3). |
| `--velo` | `rgb(28 26 23 / 45%)` | `rgb(0 0 0 / 60%)` | El velo detrás de la hoja. Con «reducir transparencia» pasa a opaco: `#5a5348` · `#000`. | Sin texto encima. |

El QR va siempre sobre blanco (`#fff`), en los dos temas, para que lo lea cualquier cámara.

Nada es violeta ni lavanda, y ningún color copia la paleta de una marca.

## Tipografía

Inter (SIL OFL 1.1), la variable `InterVariable.woff2` con todos los pesos en un fichero, servida por el propio servidor desde `src/interfaz/publico/fuentes/`. Si no carga: Roboto, Segoe UI y la del sistema. Se activan las variantes `cv11` (la a de un piso) y `ss03` (las comas y comillas redondas). Sin cursiva.

| Uso | Tamaño | Peso | Interlineado |
| --- | --- | --- | --- |
| `h1`, el título de la pantalla | 2rem (32 px) desde 412 px; fluido hasta 1,625rem (26 px) | 800, tracking −0,02em | 1,15 |
| `h2`, el título de un bloque; el título de Sesión de práctica | 1,25rem (20 px) | 750 | 1,25 |
| `h3` | 1,0625rem (17 px) | 700 | 1,3 |
| Enunciado de un ítem | 1,375rem (22 px) desde 412 px; fluido hasta 1,25rem (20 px) | 700 | 1,35 |
| Título de la banda de feedback | 1,5rem (24 px) desde 412 px; fluido hasta 1,3125rem (21 px) | 800 | 1,5 |
| Valor del deslizador de confianza | 1,75rem (28 px) | 800, cifras tabulares | 1,5 |
| Cuerpo | 1rem (16 px) | 400 | 1,5 |
| Botón | 1,0625rem (17 px) | 700 | 1,2 |
| Etiqueta, marca, escala, pestaña | 0,8125-0,875rem (13-14 px) | 650-700 | 1,5 |

Una sola escala de títulos: cada pantalla tiene un `h1` y los títulos van en orden, sin saltos. Los tres pasos grandes son fluidos (`clamp()` en `tokens.css`): llegan a su tamaño a 412 px y encogen hacia 320 px, para que un título largo no se parta palabra a palabra.

## Componentes

**Botón.** Un par y nada más. El principal: fondo `--boton`, texto `--boton-texto`, 52 px de alto, radio 14 px, peso 700. El secundario: transparente, con borde `--linea` y texto `--tinta`. Los dos dicen un verbo y su objeto («Empezar la práctica», «Comprobar la respuesta»), salvo los textos que fija una feature («Ver fuente», «Deshacer», «Iniciar sesión en Claude Code»), que mandan. Un botón que aún no se puede usar lleva `aria-disabled` y se ve con borde de rayas y `--tinta-suave`. Al pulsarlo encoge a 0,97 en 90 ms y vuelve con un muelle en 380 ms (§17.3). El botón de icono es redondo, de 44 × 44 px, y lleva nombre (`aria-label`).

**Bloque.** La única caja: fondo `--superficie` o uno de los cuatro pastel, borde de 1,5 px de `--linea`, radio 22 px, 18 px de relleno. Dentro de un bloque solo cabe otra caja (una cita, un campo, una marca): nunca más de dos una dentro de otra. El color del bloque dice su papel (tabla de colores) y no decora. El hueco reservado de Hoy para la racha y los puntos (decisión 5) es un bloque vacío, sin fondo y de borde de rayas: sin texto ni números, y escondido de los lectores de pantalla.

**Barra de pestañas.** Fija abajo: Hoy · Material · Ajustes, con icono de trazo y nombre. Cada pestaña mide 48 px de alto; la activa lleva `aria-current="page"`, fondo `--bloque-limon`, tinta y peso 800. Sesión de práctica no la tiene; Revisión del material se abre desde Material y la conserva con Material activa. En las transiciones entre pantallas la barra no se mueve (`view-transition-name: pestanas`).

**Banda de feedback.** Sube desde abajo al comprobar la respuesta, en 260 ms y sin rebote. Ocupa el ancho de la columna, con el radio del bloque arriba. Acierto: `--acierto` con `--acierto-tinta`, un círculo con la marca de visto y «Tu respuesta es correcta». Fallo: `--fallo` con `--fallo-tinta`, un círculo con una equis, «Tu respuesta es incorrecta» y cuál era la correcta. Debajo, el feedback del ítem y los botones en columna: «Pasar al siguiente ítem» como principal y «Ver fuente» como secundario, este solo si el ítem tiene fuente (MATE-7.3): las maquetas de la banda usan I1, escrito a mano, y por eso no lo llevan. Las opciones de la pregunta se quedan a la vista, la correcta en verde y la elegida, si falló, en coral, y la página deja debajo el hueco de la banda para que nada quede tapado.

**Deslizador de confianza.** Va antes del feedback y empieza vacío (§17.7): ni pulgar ni valor hasta que la persona toca la pista. La pista ocupa 44 px de alto con una barra de 12 px dentro; encima, el valor elegido en 28 px y cifras tabulares («Sin declarar» mientras no lo hay), y debajo, la escala con sus dos extremos, 0 % y 100 %, sin marca en medio que sugiera un valor. «Comprobar la respuesta» sigue desactivado hasta que hay valor.

**Hoja.** Sube desde abajo encima de un velo (`--velo`): fondo `--superficie`, el radio del bloque arriba, un asa de 44 × 5 px, como mucho el 85 % del alto y con desplazamiento propio. Se usa para la fuente de una pieza en Revisión del material: la cita con el trozo resaltado (`mark`) y su página.

**Otros controles.** El interruptor (60 × 36 px, con una zona táctil invisible de 44 px de alto, dentro de una fila de 44 px), el control segmentado (segmentos de 44 px; el elegido con los colores del botón; en un bloque estrecho, cada segmento mide lo que su palabra), los filtros en pastilla (44 px), los campos (52 px, con la etiqueta siempre a la vista y el error debajo del campo, solo tras un envío real) y las marcas (pastillas de 13 px que dicen un estado: «Dominado», «Diagnóstico pendiente»). El aviso de «Deshacer», tras descartar una pieza, es una barra oscura con su botón, fija encima de la barra de pestañas.

## Maquetación

- **Una columna** de hasta 30rem (480 px), centrada en el PC (§17.1); en el móvil ocupa todo el ancho.
- **Márgenes:** 20 px a los lados desde 412 px, fluidos hasta unos 18 px a 320 px (`--margen`, nunca menos que el área segura del sistema); 24 px arriba; 16 px entre bloques y 12 px dentro de un bloque.
- **Separación de los controles:** 8 px entre zonas táctiles (`--hueco`).
- **Abajo:** la página deja libre el alto de la barra fija que tenga (pestañas, aviso o banda) más el área segura del sistema (`env(safe-area-inset-bottom)`), para que nada quede debajo.
- **Radios:** una escala de tres: 14 px los controles, 22 px los bloques, la banda y la hoja, y pastilla (999 px) las marcas, los filtros y los botones de icono.

## Profundidad

Plana. La profundidad la dan los bordes de tinta de 1,5 px y el color del fondo, no las sombras: no hay `box-shadow`, degradados ni brillos. Lo único que flota es lo que está fijo abajo (barra de pestañas, aviso, banda y hoja), y se separa del contenido por su borde y su fondo. La hoja oscurece lo de detrás con el velo.

## Qué sí y qué no

**Sí:**

- Cada control responde a la pulsación de forma visible (encoge a 0,97 y vuelve), y el foco se ve siempre con un anillo de 3 px.
- Las transiciones entre pantallas con `@view-transition`, solo si no se pide reducir el movimiento.
- Con «reducir movimiento» nada se anima: el botón pulsado muestra el anillo del foco en vez de encoger, y la banda aparece ya en su sitio. Con «reducir transparencia», el velo es opaco. Con «más contraste», la tinta suave pasa a tinta, las líneas suaves a líneas y los bordes a 2 px.
- Zonas táctiles de 44 px como mínimo, con 8 px entre ellas.
- Cada título nombra lo que hay debajo, y cada error va debajo de su campo.

**No:**

- Nada se inclina ni gira: sin `rotate` ni `skew`.
- Sin fundidos al desplazar, parallax, desplazamiento secuestrado ni parpadeos. Nada se mueve más de 5 s.
- Sin violeta ni lavanda, sin sombras ni degradados.
- Sin dibujos que imiten un logo real, sin mascota y sin cifras inventadas: la racha y los puntos esperan a su ticket specs.
- De un sitio de referencia no se copian su código, sus textos, sus imágenes ni su efecto más característico.
- Sin frases hechas ni confirmaciones antes de un envío real.

## Según el ancho

Todos los móviles, sin diseño de escritorio (decisión 13 del ticket y §17.1 del plan): ningún ancho desborda en horizontal, ningún texto queda cortado y las zonas táctiles miden 44 px.

- **320 px** (el más estrecho): los títulos, el enunciado y los márgenes encogen con `clamp()`. Los botones de una fila se apilan (`flex-wrap`, base de 9rem), los filtros y las marcas pasan a otra línea, y la marca de un título baja debajo de él en vez de partirlo. En un bloque de menos de 20rem, el control segmentado deja a cada segmento el ancho de su palabra (consulta de contenedor `bloque`). Las palabras largas se parten (`overflow-wrap: anywhere`; el enlace de emparejar, en monoespaciada y partido por cualquier letra). Un campo con una dirección más larga que él la corta con puntos suspensivos mientras no se edita.
- **412 px** (el móvil del dueño, Chrome en Android): el ancho de las fotos de `reports/maquetas/`; todo está ya a su tamaño máximo. Los cuatro botones de una pieza de Revisión del material van en dos filas de dos, y en uno por fila si no caben dos de 8rem.
- **Móviles grandes y en horizontal** (hasta 915 × 412): la columna llega a 30rem y se centra; la barra de pestañas, la banda, el aviso y la hoja miden lo mismo que la columna y se centran con ella. La hoja no pasa del 85 % del alto y se desplaza por dentro.
- **PC:** la misma columna de 30rem, centrada.

## Los ficheros del CSS

`maquetas/estilo.css` es el punto de entrada: declara las capas (`@layer tokens, base, maquetacion, componentes;`) e importa los módulos en ese orden. Cada módulo va entero dentro de su capa y mide como mucho 150 líneas, así que unirlos en ese orden, sin compilar, da lo mismo que importarlos (decisión 12 del ticket). La anidación nativa se usa donde acorta.

| Fichero | Capa | Qué lleva |
| --- | --- | --- |
| `tokens.css` | `tokens` | Las variables: colores con `light-dark()`, la escala tipográfica, los espacios, los radios y el movimiento; el tema fijado (`data-tema`) y las preferencias que solo cambian variables (más contraste, reducir transparencia). |
| `base.css` | `base` | La `@font-face` de Inter, el reinicio, la tipografía (`h1`-`h3`, etiqueta, enunciado, enlaces, `mark`), el foco, las transiciones entre pantallas y «reducir movimiento». |
| `maquetacion.css` | `maquetacion` | La columna (`.pantalla` y sus variantes), las secciones, la cabecera, las filas y la pregunta. |
| `componentes/bloque.css` | `componentes` | El bloque, sus pastel y el hueco reservado; es el contenedor (`container: bloque`) de las consultas de contenedor. |
| `componentes/boton.css` | `componentes` | El botón y sus variantes, los iconos, la pulsación de todos los controles y los grupos de botones. |
| `componentes/opciones.css` | `componentes` | Las opciones de un ítem, antes y después de comprobar. |
| `componentes/deslizador.css` | `componentes` | El deslizador de confianza. |
| `componentes/banda.css` | `componentes` | La banda de feedback. |
| `componentes/pestanas.css` | `componentes` | La barra de pestañas. |
| `componentes/formularios.css` | `componentes` | El control segmentado, el interruptor y los campos. |
| `componentes/listas.css` | `componentes` | Las listas, las marcas, los filtros y los pasos numerados. |
| `componentes/fuente.css` | `componentes` | La cita y el diagrama del material. |
| `componentes/aviso.css` | `componentes` | El aviso de «Deshacer». |
| `componentes/hoja.css` | `componentes` | El velo y la hoja. |
| `componentes/qr.css` | `componentes` | El QR y el enlace para escribir a mano. |
