---
fase: specs
area: MATE
depende: [specs-dominio-nuevo]
toca: [features/material.feature, config/parametros/maximo_paginas_por_borrador.json, config/peticion-ia.md, config/en-rojo/MATE-2.*, docs/tickets/specs-paginas-redactar.md]
estado: hecho
---
# MATE: elegir qué páginas de un PDF largo se redactan, y que la IA reciba también su texto

**Qué:** añade a la regla MATE-2 de `features/material.feature` («La IA redacta borradores en un fichero aparte») los escenarios de elegir páginas al redactar. Un PDF con más páginas que el máximo se redacta por trozos, «desde» y «hasta». La IA recibe solo esas páginas, en PDF, y además su texto, del que copia las citas. Material recuerda lo redactado y propone el trozo siguiente, con un «Redactar un borrador» por documento. Cambia el preámbulo de la regla: hoy dice que de un PDF la IA lee el PDF y de una página web su texto, y ahora de un PDF recibe los dos. Crea el parámetro `config/parametros/maximo_paginas_por_borrador.json` con el 20 medido, y añade a `config/peticion-ia.md` qué significan `paginas` y `texto` en el bloque JSON de la petición. Los escenarios nuevos entran en rojo, con su fichero en `config/en-rojo/`, hasta que los pasos y el código los pongan en verde.

**Hecho cuando:**
- los escenarios de las decisiones de abajo están en la regla MATE-2, con sus ID siguientes (`@MATE-2.n`) y sus ficheros en `config/en-rojo/`;
- el parámetro tiene su `descripcion`, `valor` 20, `nivel_evidencia` y una `nota` con la medición;
- `config/peticion-ia.md` explica `paginas` y `texto`;
- la comprobación de la fase de especificación está en verde.

**Leer primero:** la regla MATE-2 y su preámbulo (`git grep -n "Regla: La IA redacta borradores" -- features/material.feature` y lee esa regla y sus escenarios, del MATE-2.1 al último); los escenarios de una página web, MATE-2.15 a 2.17, que son el modelo de «la petición a la IA lleva…»; `config/parametros/longitud_maxima_nombre_objetivo.json`, el modelo de parámetro; `config/peticion-ia.md:1-12` (G1, la `fuente` y su `lugar`); `src/aplicacion/comun/puertos.ts:72-80`, `LecturaDelDocumento`, que hoy dice «Uno de los dos, nunca los dos».

## Por qué

Hay dos fallos, los dos medidos el 08-12-2026 con el libro del dueño (`Introduction_to_algorithms-3rd Edition.pdf`, 1.313 páginas). Se usó la misma petición y el mismo modelo que la app (Opus, esfuerzo bajo), con la cuenta de la app.

1. **La IA solo lee 20 páginas.** Cada lectura de un PDF da como mucho 20 páginas. Con 50 y 100 páginas y la petición de hoy, las citas solo llegaron a las páginas 38–55 y 38–48, dentro de las 20 primeras. Hoy un PDF de más de 20 páginas se redacta sin avisar solo con su principio. Pidiéndole que lo leyera todo, se dejó el final: llegó a la página 73 de 86 y a la 117 de 136. Con 20 páginas leyó todas, en 1–2 minutos.
2. **Casi ninguna cita se encuentra.** Con solo el PDF, 17 de 20 piezas salieron «Cita no encontrada». La IA copia lo que ve («first», «A[i]») y el texto que guardó pdftotext dice «ﬁrst» o «AŒi». Dándole también el texto de esas páginas, con «--- Página N ---» delante de cada una, y pidiéndole que copie la cita de él, se encontraron 22 de 25.

## Decisiones del dueño (08-12-2026)

1. **Desde–hasta.** Junto a «Redactar un borrador», dos números de página: desde y hasta. Vale para cualquier PDF: el original, el que sacó LibreOffice de un PPTX o un DOCX, y la copia de una URL que sirve un PDF. Una página web no lleva páginas.
2. **Un máximo medido: 20 páginas por borrador.** Es lo que la IA lee de una vez, y lo lee entero (la medición de «## Por qué»). Un documento con 20 páginas o menos se redacta entero, sin preguntar ni enseñar los campos. Un trozo de más de 20 páginas se rechaza con un motivo que dice el máximo, igual que un trozo fuera del documento o con «desde» mayor que «hasta». En ninguno de esos casos se llama a la IA.
3. **Esas páginas en PDF.** La IA recibe un PDF con solo esas páginas, para que vea también las figuras y las fórmulas.
4. **Recordar y proponer seguir.** Al llegar el borrador, Material dice lo redactado de ese documento, por ejemplo «Redactado: págs. 1–20, 21–40» juntado en «págs. 1–40», y propone el trozo siguiente. Empieza en la primera página aún sin redactar y llega hasta 20 páginas más, sin pasar del final del documento.
5. **Se lo dice a la IA.** La petición dice qué páginas del documento son. La IA da el `lugar` con la numeración del documento entero, no con la del trozo.
6. **Cuenta cuando llega el borrador.** Un trozo cuenta como redactado solo cuando la IA entrega el borrador, aunque después se descarten sus piezas. Si la IA falla o se corta a los 10 minutos, no cuenta.
7. **PDF y texto a la vez.** De un PDF, la IA recibe también el texto de esas páginas, el mismo con el que la aplicación comprueba las citas (MATE-3), y copia el `fragmento` de él. Reabre a propósito «Uno de los dos, nunca los dos» (`src/aplicacion/comun/puertos.ts:72-80`). Vale para todos los PDF, también los de 20 páginas o menos. Una página web sigue recibiendo solo su texto y ningún PDF (MATE-2.15).
8. **La medición, con la cuenta de la app.** Se midió con la sesión de Claude Code del PC, la misma que usa la app.
9. **Un botón por documento.** En Material, cada documento de la lista lleva su «Redactar un borrador», y desaparece el desplegable de documentos. Un PDF de más de 20 páginas lleva además cuántas páginas tiene, lo redactado («Redactado: págs. 1–40») y los campos «Desde» y «Hasta», ya rellenos con el trozo propuesto. Funciona sin JavaScript («Un botón por documento (recomendado)»).
10. **Más reservados: también desde–hasta, sin contar como redactado.** Al pedir más problemas reservados de un objetivo a partir de un PDF de más de 20 páginas (MATE-2.10, MAST-6.13), la petición lleva el trozo elegido, con el mismo máximo, el PDF cortado y su texto. Ese trozo no cuenta en «Redactado», porque solo pide reservados de un objetivo. Cuando haya una pantalla para pedirlos, propondrá las páginas que cita ese objetivo («Desde–hasta, sin contar (recomendado)»).
11. **Volver a añadir un documento vacía lo redactado.** Puede ser otra edición, con otras páginas, así que empieza sin nada redactado y propone las páginas 1 a 20 («Se vacía (recomendado)»).

## Fuera de este ticket

Tres ideas que pedía `specs-troceo-material` y que este ticket no cubre. Cada una sigue con su pregunta abierta (de `specs-troceo-material`, descartado el 08-12-2026):

- **Solape entre trozos.** ¿Se repiten una o dos páginas del trozo anterior para no partir una sección por la mitad, además de los objetivos aprobados que ya recibe la IA?
- **Ejercicios del libro como ítems.** Si el trozo trae ejercicios, ¿se pide a la IA que los use como ítems y reservados en vez de inventarlos? Son citables y los revisó el autor del libro.
- **Diagnóstico por trozo.** Con un libro entero la persona no sabe qué ítems marcar para el diagnóstico (la IA nunca los marca, MATE-2). ¿Un diagnóstico al empezar cada trozo o capítulo? Tocaría DIAG y iría en un ticket aparte.

## Dudas

Escritas al hacer el ticket (08-12-2026). Ningún escenario depende de ellas: los de MATE-2.26 evitan estos dos casos.

1. **¿El trozo propuesto se corta donde empieza lo ya redactado?** La decisión 4 dice «empieza en la primera página aún sin redactar y llega hasta 20 páginas más, sin pasar del final del documento». Con las páginas 1–20 y 31–50 redactadas, eso da 21–40, que repite las 31–40.
   - Opciones: (a) leerlo tal cual, 21–40; (b) cortarlo donde empieza lo redactado, 21–30.
   - Propuesta: (b), para no repetir lo ya redactado; el trozo sigue siendo editable.
   - Respuesta (dueño, 08-12-2026): el trozo propuesto se corta donde empieza lo ya redactado: con 1–20 y 31–50 redactadas, propone 21–30 (opción b).
2. **¿Qué propone Material cuando ya está todo el documento redactado?** La decisión 4 no lo dice.
   - Opciones: (a) vuelve a proponer 1 a 20, como al volver a añadir el documento (decisión 11); (b) deja «Desde» y «Hasta» vacíos; (c) no enseña los campos.
   - Propuesta: (a): los campos siempre llevan un trozo válido y la persona puede querer redactar otra vez.
   - Respuesta (dueño, 08-12-2026): con todo el documento redactado, Material vuelve a proponer 1 a 20, como al volver a añadirlo (opción a).
