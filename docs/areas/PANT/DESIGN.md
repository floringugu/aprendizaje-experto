# El sistema de diseño de PANT

Las maquetas de `maquetas/` son este sistema dibujado, y sus módulos de CSS (sección «Los ficheros del CSS») son su versión en CSS: las pantallas de verdad (`pant-pantallas`, `pant-pantallas-material`) copian sus variables y sus clases. Este fichero manda sobre el §17.1 y el §17.2 del plan mientras estos digan Frutiger Aero y Selawik (decisión 11 del ticket `pant-maquetas`).

## Tema y ambiente

Un cuaderno de estudio con un toque de juego. Fondo de papel cálido, tinta casi negra, Inter en pesos altos, bordes finos de tinta, bloques de color pastel y, en Base, botones oscuros. El toque de juego es la banda de color que sube al comprobar una respuesta: verde si acierta y coral, melocotón o ámbar si falla, como en las apps de idiomas, pero sin rachas ni puntos inventados.

Hay cuatro temas base, Base, Mar, Arcilla y Prado (sección «Los temas base»), y cada uno tiene dos modos, claro y oscuro. Base es la paleta de este documento y el tema de una instalación nueva; los otros tres se eligen con `<html data-paleta="mar">` (`arcilla`, `prado`), y sin el atributo sale Base. Un tema solo cambia los colores: la fuente, los tamaños, las formas, los bordes y las sombras son los mismos. El modo sigue al del sistema, y Ajustes lo puede fijar (`<html data-tema="claro">` o `data-tema="oscuro"`). El modo oscuro no invierte: el papel pasa a un tono hondo del color del tema (en Base, un marrón casi negro), los pastel pasan a tonos hondos del mismo color, y la tinta sigue encima de todos ellos. Las maquetas no tienen aún selector: el de tema base va en Ajustes, con los temas personales, en `specs-temas` y su ticket impl, después de `pant-pantallas`.

Los textos y los datos de las maquetas salen del dominio de prueba «ficticio» de las features (los objetivos O1-O3, los ítems I1 e I7-I10, el tema T3, «apuntes.pdf» p. 12, «https://ejemplo.org/solo-imagenes», «Porque b cumple la regla R1.»). No hay ninguna cifra inventada.

## Colores

Cada color es una variable con sus dos modos: `--nombre: light-dark(claro, oscuro);`. Esta tabla es Base, con lo que significa cada variable; los otros tres temas, más abajo, dan las mismas variables con otros valores. El contraste se calcula con la fórmula de WCAG 2.2 y vale para los cuatro temas: cada texto llega a 4,5:1 sobre todos sus fondos, y el foco y los bordes de los controles, a 3:1 (WCAG 1.4.11). Además, el acierto, el fallo y la opción elegida se distinguen entre sí (ΔE en OKLab por cien, al menos 8) con visión normal, deuteranopia y protanopia (matrices de Machado, Oliveira y Fernandes, 2009). La prueba `tests/unidad/interfaz/maquetas.test.ts` lo vuelve a medir en los cuatro temas y en los dos modos.

| Variable | Claro | Oscuro | Papel | Contraste (claro · oscuro) |
| --- | --- | --- | --- | --- |
| `--papel` | `#f6f1e7` | `#171512` | Fondo de la página, de los controles segmentados y de las citas. | Fondo. |
| `--superficie` | `#fffdf8` | `#23201b` | Fondo de los bloques sin color, las opciones, los campos, la barra de pestañas y la hoja. | Fondo. |
| `--tinta` | `#1c1a17` | `#f3eee4` | Texto principal, sobre el papel, la superficie, los cuatro bloques y la pista del deslizador. | Mínimo 13,1 · 10,7. |
| `--tinta-suave` | `#5a5348` | `#bdb5a6` | Texto secundario, la escala del deslizador y las pestañas sin elegir. | Mínimo 5,7 · 6,1 (papel, superficie y bloques). |
| `--linea` | `#1c1a17` | `#847c6e` | Borde de los bloques, los botones secundarios, las opciones, los campos y los filtros. | Mínimo 13,1 · 3,0 (mínimo exigido 3). |
| `--linea-suave` | `#d8cfbe` | `#3a362f` | Separador entre las filas de una lista y marco de los diagramas. Es decoración: no delimita ningún control. | Sin mínimo. |
| `--bloque-melocoton` | `#ffd8c2` | `#4a2c1f` | Bloque de lo que pide atención (un diagnóstico pendiente) y la marca de aviso. | Fondo de texto. |
| `--bloque-menta` | `#cdebd8` | `#1d3a2a` | Bloque de lo que está listo y la marca de hecho. | Fondo de texto. |
| `--bloque-cielo` | `#cfe3f6` | `#1c2f45` | Bloque informativo. | Fondo de texto. |
| `--bloque-limon` | `#f6e8a8` | `#3b3416` | El resaltado (`mark`) de la cita de la fuente. | Fondo de texto. |
| `--elegida` | `#cfe3f6` | `#1d3350` | Fondo de la opción elegida antes de comprobar: un color propio del tema, ni acierto ni fallo. | Fondo. |
| `--elegida-tinta` | `#1c1a17` | `#f3eee4` | Texto, borde (3 px) y marca de la opción elegida. | 13,2 · 11,1 sobre `--elegida` (texto y borde). |
| `--boton` | `#1c1a17` | `#f3eee4` | Fondo del botón principal, el filtro y el segmento elegidos, el interruptor encendido y el aviso de «Deshacer». En Base es oscuro en claro y claro en oscuro; en los otros temas es el acento. | Fondo; mínimo 7,8 · 5,4 sobre los demás fondos. |
| `--boton-texto` | `#fffdf8` | `#171512` | Texto sobre `--boton` y `--boton-pulsado`. | Mínimo 17,1 · 15,8. |
| `--boton-pulsado` | `#1c1a17` | `#f3eee4` | Fondo y borde del botón principal mientras se pulsa (no el secundario, ni el desactivado, ni el del aviso). | Fondo. |
| `--pestana-activa` | `#f6e8a8` | `#3b3416` | Fondo de la pestaña activa. | Fondo de texto. |
| `--pestana-activa-tinta` | `#1c1a17` | `#f3eee4` | Texto y icono de la pestaña activa. | 14,1 · 10,8. |
| `--pista` | `#fffdf8` | `#23201b` | Fondo de la pista del deslizador de confianza. | Fondo de texto. |
| `--pista-borde` | `#1c1a17` | `#847c6e` | Borde de la pista del deslizador y, cuando lo haya, su pulgar. | Mínimo 13,1 · 3,0 (mínimo exigido 3). |
| `--acierto` | `#9ff5b7` | `#296d40` | Banda del acierto y la opción correcta. | Fondo. |
| `--acierto-tinta` | `#0c2416` | `#e6faec` | Texto sobre `--acierto`, y borde y marca de la opción correcta. | 12,7 · 5,7. |
| `--fallo` | `#ee9781` | `#611f0e` | Banda del fallo y la opción fallada. | Fondo. |
| `--fallo-tinta` | `#2e0c04` | `#ffeae3` | Texto sobre `--fallo`, y borde y marca de la opción fallada. | 8,0 · 10,6. |
| `--error` | `#a1260e` | `#ffa38c` | El borde del campo con error y su mensaje, debajo del campo. | Papel 6,7 · 9,4; superficie 7,4 · 8,4. |
| `--foco` | `#014ec4` | `#96befe` | El anillo del foco (3 px, separado 3 px). | Mínimo 3,25 · 3,31 (también sobre las bandas; mínimo exigido 3). |

**El velo.** Con `--velo` (`rgb(28 26 23 / 45%)` · `rgb(0 0 0 / 60%)`, sin texto encima) se oscurece lo que queda detrás de la hoja. Con «reducir transparencia» pasa a opaco, y cada tema tiene el suyo: en Base, `#5a5348` · `#000`.

**Acierto y fallo, separados por luz.** El verde y el coral de la paleta de antes casi se confundían con deuteranopia (ΔE 2,07). En los cuatro temas se separan por luz: en claro, el acierto es el más luminoso y el fallo queda más abajo; en oscuro, el acierto es medio y el fallo hondo, casi marrón. Siguen llevando su texto («Tu respuesta es correcta», «Tu respuesta es incorrecta»), su signo (✓ o ✕) y su nota en la opción, así que no dependen del color. Con deuteranopia y protanopia, el acierto y el fallo dan ΔE de 9,8 como mínimo en los cuatro temas.

**La opción elegida** lleva el color de su tema (`--elegida`), nunca el de un bloque, y no se confunde con el acierto, con el fallo ni con una opción sin elegir. Su borde y su marca van en `--elegida-tinta`; el borde y la marca de la correcta y de la fallada, en la tinta de su banda.

El QR va siempre sobre blanco (`#fff`), en los dos temas, para que lo lea cualquier cámara.

Nada es violeta ni lavanda, y ningún color copia la paleta de una marca.

## Los temas base

Base es la tabla de arriba. Los otros tres dan las mismas variables, con el mismo significado, y solo cambian los valores. Con el acento (`--boton`) como color del tema, el botón principal, el filtro y el segmento elegidos, el interruptor encendido, la pestaña activa y la pista del deslizador toman su color. En Mar, Arcilla y Prado el botón principal ya no es oscuro: es el acento, y en el modo oscuro es claro. El foco es un azul propio de cada tema, distinto del acento y de las líneas. Los nombres de los bloques (`--bloque-melocoton`, `--bloque-menta`…) se quedan aunque el color del tema los cambie.

### Mar

Agua clara y tinta de petróleo: fresca y tranquila, con el coral de las rocas para lo que pide atención. Papel aguamarina claro y, en oscuro, azul petróleo hondo; acento petróleo en claro y aguamarina luminosa en oscuro; la opción elegida es un azul mar medio.

| Variable | Claro | Oscuro | Contraste (claro · oscuro) |
| --- | --- | --- | --- |
| `--papel` | `#d0f1f5` | `#0a2933` | Fondo. |
| `--superficie` | `#e6fbfc` | `#153944` | Fondo. |
| `--tinta` | `#022330` | `#e9f7f7` | mín. 10,99 · 7,71 sobre 7 fondos (≥ 4.5) |
| `--tinta-suave` | `#2f596a` | `#b3d3d7` | mín. 5,12 · 5,33 sobre 6 fondos (≥ 4.5) |
| `--linea` | `#025066` | `#76b3be` | mín. 6,03 · 3,62 sobre 6 fondos (≥ 3) |
| `--linea-suave` | `#b1d5dc` | `#325660` | Fondo. |
| `--bloque-melocoton` | `#fec8b3` | `#6a3829` | Fondo. |
| `--bloque-menta` | `#a2ebd3` | `#195344` | Fondo. |
| `--bloque-cielo` | `#aeddfc` | `#244b6b` | Fondo. |
| `--bloque-limon` | `#f7e890` | `#564d20` | Fondo. |
| `--elegida` | `#89beeb` | `#2b568b` | Fondo. |
| `--elegida-tinta` | `#022330` | `#e9f7f7` | 8,27 · 6,81 sobre elegida (≥ 4.5)<br>8,27 · 6,81 sobre elegida (≥ 3) |
| `--boton` | `#04596b` | `#5edada` | mín. 4,11 · 3,72 sobre 8 fondos (≥ 3) |
| `--boton-texto` | `#f3fcfd` | `#011922` | mín. 7,62 · 7,92 sobre boton, boton-pulsado (≥ 4.5) |
| `--boton-pulsado` | `#034251` | `#3abdbf` | Fondo. |
| `--pestana-activa` | `#8ae2e7` | `#02646d` | Fondo. |
| `--pestana-activa-tinta` | `#022e3a` | `#dcf9f8` | 9,70 · 6,22 sobre pestana-activa (≥ 4.5) |
| `--pista` | `#b4eaee` | `#124e57` | Fondo. |
| `--pista-borde` | `#04596b` | `#5edada` | mín. 5,34 · 5,05 sobre 6 fondos (≥ 3) |
| `--acierto` | `#a6f8b7` | `#2c6d3e` | Fondo. |
| `--acierto-tinta` | `#0d2814` | `#ecf9ee` | 12,57 · 5,75 sobre acierto (≥ 4.5) |
| `--fallo` | `#f6a97a` | `#582401` | Fondo. |
| `--fallo-tinta` | `#42170a` | `#fef2ee` | 8,00 · 11,48 sobre fallo (≥ 4.5) |
| `--error` | `#a82418` | `#fea28b` | mín. 6,00 · 6,32 sobre papel, superficie (≥ 4.5) |
| `--foco` | `#145ec1` | `#80c5ff` | mín. 3,20 · 3,37 sobre 8 fondos (≥ 3) |

Superficie frente a papel (que el bloque se distinga): 1,11 · 1,23. Lo más justo: claro: `--foco` sobre `--fallo`: 3,20 (mín. 3); oscuro: `--foco` sobre `--acierto`: 3,37 (mín. 3).

### Arcilla

Barro cocido, ocre y salvia: cálida y de tierra, la que menos cambia el carácter de Base. Papel arcilla claro y, en oscuro, un marrón hondo; acento terracota; acierto salvia, fallo ámbar; la opción elegida es una terracota suave. `--bloque-menta` es salvia, `--bloque-limon`, ocre, y `--bloque-cielo`, pizarra apagado.

| Variable | Claro | Oscuro | Contraste (claro · oscuro) |
| --- | --- | --- | --- |
| `--papel` | `#fae4cc` | `#342017` | Fondo. |
| `--superficie` | `#fff4e6` | `#452e23` | Fondo. |
| `--tinta` | `#321b13` | `#faf2e9` | mín. 10,31 · 7,40 sobre 7 fondos (≥ 4.5) |
| `--tinta-suave` | `#6d4c3f` | `#ddc8b5` | mín. 4,87 · 5,08 sobre 6 fondos (≥ 4.5) |
| `--linea` | `#683e2f` | `#c69e84` | mín. 5,79 · 3,37 sobre 6 fondos (≥ 3) |
| `--linea-suave` | `#e2c9b4` | `#62493d` | Fondo. |
| `--bloque-melocoton` | `#ffc1a5` | `#6e3a26` | Fondo. |
| `--bloque-menta` | `#c1e3ba` | `#365030` | Fondo. |
| `--bloque-cielo` | `#c3dae6` | `#354b58` | Fondo. |
| `--bloque-limon` | `#fad77e` | `#614c1d` | Fondo. |
| `--elegida` | `#cf8b74` | `#c79170` | Fondo. |
| `--elegida-tinta` | `#321b13` | `#281109` | 5,84 · 6,57 sobre elegida (≥ 4.5)<br>5,84 · 6,57 sobre elegida (≥ 3) |
| `--boton` | `#a73b15` | `#f4a16d` | mín. 3,47 · 3,16 sobre 8 fondos (≥ 3) |
| `--boton-texto` | `#fef9f3` | `#281109` | mín. 6,12 · 6,40 sobre boton, boton-pulsado (≥ 4.5) |
| `--boton-pulsado` | `#87270a` | `#de844f` | Fondo. |
| `--pestana-activa` | `#febd97` | `#8c431f` | Fondo. |
| `--pestana-activa-tinta` | `#5e1d06` | `#ffefde` | 7,82 · 6,35 sobre pestana-activa (≥ 4.5) |
| `--pista` | `#f9d2b4` | `#603a29` | Fondo. |
| `--pista-borde` | `#a73b15` | `#f4a16d` | mín. 4,09 · 3,97 sobre 6 fondos (≥ 3) |
| `--acierto` | `#b3f6ab` | `#396839` | Fondo. |
| `--acierto-tinta` | `#132810` | `#edf9ed` | 12,47 · 6,03 sobre acierto (≥ 4.5) |
| `--fallo` | `#f4b175` | `#5d3502` | Fondo. |
| `--fallo-tinta` | `#421519` | `#fff2f1` | 8,42 · 9,73 sobre fallo (≥ 4.5) |
| `--error` | `#a51e24` | `#ffa697` | mín. 6,06 · 6,69 sobre papel, superficie (≥ 4.5) |
| `--foco` | `#015ba6` | `#78c7fd` | mín. 3,74 · 3,54 sobre 8 fondos (≥ 3) |

Superficie frente a papel (que el bloque se distinga): 1,14 · 1,22. Lo más justo: claro: `--tinta-suave` sobre `--bloque-melocoton`: 4,87 (mín. 4.5); oscuro: `--boton` sobre `--acierto`: 3,16 (mín. 3).

### Prado

Hoja verde y flor de limón: viva y luminosa. Papel verde pistacho muy claro y, en oscuro, verde bosque; acento verde hoja en claro y verde lima claro en oscuro; la pestaña activa es amarilla en claro y verde medio en oscuro; acierto verde claro, fallo melocotón. La opción elegida es amarillo limón, la flor de limón de Prado, con texto verde casi negro: el verde y el ámbar ya los ocupan el acierto y el fallo, y en este tema el amarillo marca dónde estás. En oscuro es más hondo para no parecerse al botón lima.

| Variable | Claro | Oscuro | Contraste (claro · oscuro) |
| --- | --- | --- | --- |
| `--papel` | `#ebf1cf` | `#162b1b` | Fondo. |
| `--superficie` | `#f8f9e2` | `#233b28` | Fondo. |
| `--tinta` | `#0e2513` | `#f3f5e6` | mín. 10,72 · 7,29 sobre 7 fondos (≥ 4.5) |
| `--tinta-suave` | `#3c5b42` | `#c5d2b2` | mín. 5,01 · 5,08 sobre 6 fondos (≥ 4.5) |
| `--linea` | `#295233` | `#91b389` | mín. 5,90 · 3,46 sobre 6 fondos (≥ 3) |
| `--linea-suave` | `#c9d7b4` | `#3e5743` | Fondo. |
| `--bloque-melocoton` | `#fec6a8` | `#673b26` | Fondo. |
| `--bloque-menta` | `#b0ebca` | `#28523c` | Fondo. |
| `--bloque-cielo` | `#bfe0e4` | `#2d4e54` | Fondo. |
| `--bloque-limon` | `#f6e87c` | `#58511a` | Fondo. |
| `--elegida` | `#f2dc4e` | `#cdbd3a` | Fondo. |
| `--elegida-tinta` | `#0e2513` | `#0e2513` | 11,70 · 8,46 sobre elegida (≥ 4.5)<br>11,70 · 8,46 sobre elegida (≥ 3) |
| `--boton` | `#0d6332` | `#b9eb72` | mín. 3,98 · 4,51 sobre 8 fondos (≥ 3) |
| `--boton-texto` | `#fafbf0` | `#09200f` | mín. 7,07 · 9,57 sobre boton, boton-pulsado (≥ 4.5) |
| `--boton-pulsado` | `#034a23` | `#a2d060` | Fondo. |
| `--pestana-activa` | `#efe26b` | `#46712b` | Fondo. |
| `--pestana-activa-tinta` | `#112e13` | `#ebf7da` | 11,07 · 5,15 sobre pestana-activa (≥ 4.5) |
| `--pista` | `#dbe9b5` | `#304e31` | Fondo. |
| `--pista-borde` | `#0d6332` | `#b9eb72` | mín. 4,87 · 5,83 sobre 6 fondos (≥ 3) |
| `--acierto` | `#b2f5b5` | `#346c42` | Fondo. |
| `--acierto-tinta` | `#102812` | `#ecf9ee` | 12,46 · 5,74 sobre acierto (≥ 4.5) |
| `--fallo` | `#faad7d` | `#592300` | Fondo. |
| `--fallo-tinta` | `#42170a` | `#fef2ee` | 8,35 · 11,50 sobre fallo (≥ 4.5) |
| `--error` | `#a9231e` | `#fea28f` | mín. 6,11 · 6,24 sobre papel, superficie (≥ 4.5) |
| `--foco` | `#145ec1` | `#80c5ff` | mín. 3,33 · 3,37 sobre 8 fondos (≥ 3) |

Superficie frente a papel (que el bloque se distinga): 1,09 · 1,24. Lo más justo: claro: `--foco` sobre `--fallo`: 3,33 (mín. 3); oscuro: `--foco` sobre `--acierto`: 3,37 (mín. 3).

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

**Botón.** Un par y nada más. El principal: fondo `--boton`, texto `--boton-texto`, 52 px de alto, radio 14 px, peso 700. Mientras se pulsa, el principal toma `--boton-pulsado`. El secundario: transparente, con borde `--linea` y texto `--tinta`. Los dos dicen un verbo y su objeto («Empezar la práctica», «Comprobar la respuesta»), salvo los textos que fija una feature («Ver fuente», «Deshacer», «Iniciar sesión en Claude Code»), que mandan. Un botón que aún no se puede usar lleva `aria-disabled` y se ve con borde de rayas y `--tinta-suave`. Al pulsarlo encoge a 0,97 en 90 ms y vuelve con el muelle `--muelle` en 486 ms (amortiguamiento 0,6 y respuesta 0,3 s; §17.3). El botón de icono es redondo, de 44 × 44 px, y lleva nombre (`aria-label`).

**Bloque.** La única caja: fondo `--superficie` o uno de los cuatro pastel, borde de 1,5 px de `--linea`, radio 22 px, 18 px de relleno. Dentro de un bloque solo cabe otra caja (una cita, un campo, una marca): nunca más de dos una dentro de otra. El color del bloque dice su papel (tabla de colores) y no decora.

**Barra de pestañas.** Fija abajo: Hoy · Material · Ajustes, con icono de trazo y nombre. Cada pestaña mide 48 px de alto; la activa lleva `aria-current="page"`, fondo `--pestana-activa`, texto `--pestana-activa-tinta` y peso 800. Sesión de práctica no la tiene; Revisión del material se abre desde Material y la conserva con Material activa. «Progreso» no es una pestaña (decisión del dueño, 07-12-2026): se llega tocando un dominio en Hoy, la pantalla lleva la barra con Hoy activa y su flecha «Volver a Hoy», y la barra se queda con Hoy · Material · Ajustes. En las transiciones entre pantallas la barra no se mueve (`view-transition-name: pestanas`).

**Banda de feedback.** Sube desde abajo al comprobar la respuesta con el muelle `--muelle-banda`, en 488 ms (amortiguamiento 0,85 y respuesta 0,35 s), que apenas pasa del final. Ocupa el ancho de la columna, con el radio del bloque arriba. Acierto: `--acierto` con `--acierto-tinta`, un círculo con la marca de visto y «Tu respuesta es correcta». Fallo: `--fallo` con `--fallo-tinta`, un círculo con una equis, «Tu respuesta es incorrecta» y cuál era la correcta. Debajo, el feedback del ítem y los botones en columna: «Pasar al siguiente ítem» como principal y «Ver fuente» como secundario, este solo si el ítem tiene fuente (MATE-7.3): las maquetas de la banda usan I1, escrito a mano, y por eso no lo llevan. Las opciones de la pregunta se quedan a la vista, la correcta en verde y la elegida, si falló, en coral, y la página deja debajo el hueco de la banda para que nada quede tapado.

**Deslizador de confianza.** Va antes del feedback y empieza vacío (§17.7): ni pulgar ni valor hasta que la persona toca la pista. La pista ocupa 44 px de alto con una barra de 12 px dentro, de fondo `--pista` y borde `--pista-borde`; encima, el valor elegido en 28 px y cifras tabulares («Sin declarar» mientras no lo hay), y debajo, la escala con sus dos extremos, 0 % y 100 %, sin marca en medio que sugiera un valor. «Comprobar la respuesta» sigue desactivado hasta que hay valor. El control es un `input type="range"` sin `name`, transparente sobre la pista, que da el teclado y el lector de pantalla («Sin declarar» en su `aria-valuetext`); el cliente pone el valor en un campo oculto al tocarlo, también con un toque que no lo mueve (`pointerup`), y enseña entonces el pulgar, de `--pista-borde` con borde `--pista`. Sin JavaScript no se declara: el servidor vuelve al paso de la confianza (decisión 9 de `pant-pantallas`).

**Hoja.** Sube desde abajo encima de un velo (`--velo`): fondo `--superficie`, el radio del bloque arriba, un asa de 44 × 5 px, como mucho el 85 % del alto y con desplazamiento propio. Se usa para la fuente de una pieza en Revisión del material: la cita con el trozo resaltado (`mark`) y su página.

**Otros controles.** El interruptor (60 × 36 px, con una zona táctil invisible de 44 px de alto, dentro de una fila de 44 px), el control segmentado (segmentos de 44 px; el elegido con los colores del botón; en un bloque estrecho, cada segmento mide lo que su palabra), los filtros en pastilla (44 px), los campos (52 px, con la etiqueta siempre a la vista y el error debajo del campo, solo tras un envío real) y las marcas (pastillas de 13 px que dicen un estado: «Dominado», «Diagnóstico pendiente»). El aviso de «Deshacer», tras descartar una pieza, es una barra oscura con su botón, fija encima de la barra de pestañas.

## Maquetación

- **Una columna** de hasta 30rem (480 px), centrada en el PC (§17.1); en el móvil ocupa todo el ancho.
- **Márgenes:** 20 px a los lados desde 412 px, fluidos hasta unos 18 px a 320 px (`--margen`, nunca menos que el área segura del sistema); 24 px arriba; 16 px entre bloques y 12 px dentro de un bloque.
- **Separación de los controles:** 8 px entre zonas táctiles (`--hueco`).
- **Abajo:** la página deja libre el alto de la barra fija que tenga (pestañas, aviso o banda) más el área segura del sistema (`env(safe-area-inset-bottom)`), para que nada quede debajo.
- **Radios:** una escala de tres: 14 px los controles, 22 px los bloques, la banda y la hoja, y pastilla (999 px) las marcas, los filtros y los botones de icono.

## Rangos y fases

Nueve colores y una tinta (`componentes/rangos.css`, PANT-13). No cambian de un tema base a otro, porque significan lo mismo en todos; solo cambian de claro a oscuro. Todos llevan encima la misma tinta `--rango-tinta` (`#1c1a17`), siempre con el nombre del rango o de la fase escrito: el color nunca es lo único que lo dice. `tests/unidad/interfaz/maquetas-rangos.test.ts` mide el contraste del texto, del icono y de la insignia (mínimo 4,5, y 3 para ver la forma de la insignia sobre la superficie) y la distancia de color por daltonismo (mínimo 8, con visión normal, deuteranopia y protanopia) en los ocho temas y modos.

| Variable | Claro | Oscuro | Uso |
| --- | --- | --- | --- |
| `--rango-bronce` | `#d0704a` | `#cc6a44` | Rango Bronce. |
| `--rango-plata` | `#e2e9f1` | `#d6dfea` | Rango Plata. |
| `--rango-oro` | `#f3cf4d` | `#eec43a` | Rango Oro. |
| `--rango-diamante` | `#52c4e4` | `#4dbbe0` | Rango Diamante. |
| `--rango-sin` | `#a8a49b` | `#8c8982` | «Sin rango» y los objetivos cerrados, con borde discontinuo. |
| `--fase-novato` | `#d8ee9c` | `#cfe68d` | Dominio en la fase Novato. |
| `--fase-intermedio` | `#8cc6f4` | `#80baee` | Dominio en la fase Intermedio. |
| `--fase-avanzado` | `#f2a27c` | `#ee9670` | Dominio en la fase Avanzado. |
| `--fase-experto` | `#e8767c` | `#e0707a` | Dominio en la fase Experto. |

Plata queda a unos 21 puntos del gris de «sin rango». `comprobarTema` aún no tiene pares de rango ni de fase: los añade `pant-rangos`.

## Iconos de los objetivos

El círculo de un objetivo lleva el icono de su tema y, en una esquina, la insignia de su rango (`componentes/iconos.css`, PANT-11 y PANT-12). Los objetivos no se llaman «O1»: llevan un nombre corto de 30 caracteres como mucho, que escribe la IA al proponer el objetivo y que la persona puede cambiar al revisarlo.

**Reglas de los dibujos** (propios, sin copiar los de ninguna marca ni app):

- `viewBox` de 24; el dibujo queda dentro de 2…22, para no tocar el borde.
- De línea: trazo redondeado (`stroke-linecap` y `stroke-linejoin` redondos), sin relleno. Trazo de 1,5 a 40 px y de 2 a 20 px, para que pese lo mismo.
- El círculo mide 56 px y el icono 40 px; en las listas, el icono va solo, de 20 px, delante del nombre.
- La tinta es `--rango-tinta` en los dos modos, y los dibujos son los mismos en claro y en oscuro.
- La insignia mide 32 px y va en la esquina de abajo a la derecha del círculo. Bronce, una medalla con I, II o III; Plata, una medalla con anillo; Oro, una medalla con estrella; Diamante, una gema. Se rellena con el color del rango y se contornea con la tinta.
- Sin practicar no lleva insignia (círculo gris con borde discontinuo); un objetivo cerrado lleva un candado en su lugar.
- Todos los dibujos llevan `aria-hidden="true"`: el nombre del objetivo y el del rango van siempre escritos al lado.

**El catálogo** es fijo: la IA elige un icono de la lista, no dibuja ninguno. Son unos 150 iconos, repartidos en 15 ámbitos de unos 10 temas cada uno (el usuario puede subir cualquier PDF, de modo que el catálogo cubre todas las áreas de estudio con el mismo estilo de línea minimalista). El formato de los datos lo fija `specs-icono-objetivo`. Los ámbitos y los temas que tendrá cada uno:

- **Matemáticas:** números, álgebra, geometría, funciones, límites, derivadas, integrales, series, vectores, matrices, probabilidad, estadística.
- **Física:** mecánica, electricidad, magnetismo, ondas, óptica, termodinámica, átomos, relatividad, astronomía, fluidos.
- **Química:** reacciones, moléculas, laboratorio, química orgánica, tabla periódica, enlaces, ácidos y bases, disoluciones, electroquímica, materiales.
- **Biología:** células, genética, botánica, zoología, ecología, evolución, microbiología, bioquímica, anatomía, microscopía.
- **Medicina:** cardiología, fisiología, farmacología, clínica, huesos, enfermería, nutrición, salud pública, odontología, veterinaria.
- **Ingeniería:** máquinas, estructuras, dibujo técnico, obra civil, electricidad industrial, energía, materiales, robótica, aeronáutica, automática.
- **Informática:** programación, electrónica, redes y grafos, bases de datos, algoritmos, sistemas operativos, seguridad, inteligencia artificial, web, hardware.
- **Economía y empresa:** finanzas, macroeconomía, empresa, mercados, contabilidad, marketing, comercio, banca, estadística económica, emprendimiento.
- **Derecho:** justicia, procesos, contratos, derecho público, derecho penal, derecho civil, derecho laboral, derecho internacional, propiedad, constitución.
- **Filosofía:** metafísica, lógica, epistemología, ética, política, estética, filosofía de la mente, filosofía antigua, existencialismo, religión.
- **Historia y geografía:** historia, geografía, exploración, edad media, antigüedad, edad moderna, siglo XX, cartografía, clima, arqueología.
- **Lenguas y literatura** (con filología inglesa): literatura, idiomas, escritura, gramática, filología inglesa, poesía, teatro, lingüística, traducción, retórica.
- **Arte y música:** música, pintura, dibujo, fotografía, escultura, arquitectura, cine, danza, diseño, historia del arte.
- **Psicología y educación:** psicología, educación, didáctica, sociología, aprendizaje, desarrollo infantil, orientación, neuropsicología, comunicación, pedagogía.
- **Tema general** (respaldo, para lo que no encaja en ninguno): tema general, investigación, apuntes, listas, ejercicios, resumen.

**Dibujados en las maquetas:** los 148 del catálogo (`config/parametros/catalogo_iconos_objetivo.json`): 12 de matemáticas, que son los que usan las pantallas de cálculo, 10 de cada uno de los otros 13 ámbitos con tema propio y 6 de «Tema general». Cada dibujo lleva su id en `data-icono` (`catalogo-iconos.html`); los ids son únicos y sin tildes. Cada icono se reconoce a 20 px, el tamaño de las listas.

**Doce sugeridos y «Ver todos».** En la revisión «Nombres e iconos» la rejilla enseña 12 iconos, los que la IA sugiere para ese objetivo: casi siempre de su ámbito, con algún otro de un ámbito cercano. Debajo, el botón «Ver todos» abre una página con el catálogo entero, ordenado por ámbitos, con el ámbito del dominio primero (`revision-icono-todos.html`); el icono elegido vuelve a la revisión.

**Revisión y aviso.** El material ya aprobado pide solo el nombre y el icono a la IA. Mientras la persona no los aprueba, Progreso enseña la propuesta de la IA. En Material, una fila discreta («Nombres e iconos de los objetivos») y la marca «Por revisar» en la lista avisan de que hay una propuesta; Hoy no cambia (`revision-icono.html`, `material-aviso-iconos.html`). Progreso se ve igual con un dominio de cualquier ámbito (`progreso-biologia.html`).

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
- Sin dibujos que imiten un logo real, sin mascota y sin cifras inventadas: la racha y los puntos esperan a `specs-investigar-rachas-grupo`.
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
| `tokens.css` | `tokens` | Los colores con `light-dark()` de los cuatro temas base: Base en `:root` y los otros tres bajo `[data-paleta]`, con el velo opaco de «reducir transparencia» de cada uno. |
| `medidas.css` | `tokens` | La escala tipográfica, los espacios, los radios y el movimiento; el modo fijado (`data-tema`) y la preferencia de más contraste. |
| `base.css` | `base` | La `@font-face` de Inter, el reinicio, la tipografía (`h1`-`h3`, etiqueta, enunciado, enlaces, `mark`), el foco, las transiciones entre pantallas y «reducir movimiento». |
| `maquetacion.css` | `maquetacion` | La columna (`.pantalla` y sus variantes), las secciones, la cabecera, las filas y la pregunta. |
| `componentes/bloque.css` | `componentes` | El bloque y sus pastel; es el contenedor (`container: bloque`) de las consultas de contenedor. |
| `componentes/boton.css` | `componentes` | El botón y sus variantes, los iconos, la pulsación de todos los controles y los grupos de botones. |
| `componentes/opciones.css` | `componentes` | Las opciones de un ítem, antes y después de comprobar; la elegida lleva `--elegida`. |
| `componentes/deslizador.css` | `componentes` | El deslizador de confianza. |
| `componentes/banda.css` | `componentes` | La banda de feedback. |
| `componentes/pestanas.css` | `componentes` | La barra de pestañas. |
| `componentes/formularios.css` | `componentes` | El control segmentado, el interruptor y los campos. |
| `componentes/listas.css` | `componentes` | Las listas, las marcas, los filtros y los pasos numerados. |
| `componentes/fuente.css` | `componentes` | La cita y el diagrama del material. |
| `componentes/aviso.css` | `componentes` | El aviso de «Deshacer». |
| `componentes/hoja.css` | `componentes` | El velo y la hoja. |
| `componentes/qr.css` | `componentes` | El QR y el enlace para escribir a mano. |
| `componentes/temas.css` | `componentes` | El editor de un tema personal: la columna de bloques, los campos de color, el enlace «Usar» de una propuesta y la vista previa, que cambia de modo con el interruptor sin JavaScript. |
| `componentes/temas-personales.css` | `componentes` | «Mis temas» de Ajustes: la lista de los temas personales, cada uno en un `<details>` con su chevrón, y el selector de la base y el de fichero con el aspecto de los campos. |
| `componentes/rangos.css` | `componentes` | Los colores de los rangos y de las fases con sus dos modos, la tinta, la marca de rango, el punto y la cabecera de un dominio en Hoy. |
| `componentes/camino.css` | `componentes` | «Progreso»: el camino en zigzag con un círculo por objetivo, la lista de objetivos con su barra, su umbral y su fecha, y la tarjeta de los rangos. |
| `componentes/iconos.css` | `componentes` | El círculo del tema con su icono, la insignia del rango, el candado, el nombre corto con su icono pequeño y la ficha del paso 1 del bucle. |
| `componentes/revision-iconos.css` | `componentes` | La revisión de nombres e iconos: el campo del nombre y la rejilla de iconos. |
| `componentes/catalogo.css` | `componentes` | La muestra del catálogo: un bloque por ámbito, con la rejilla de iconos y su nombre debajo. |
