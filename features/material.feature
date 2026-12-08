# language: es
@MATE @extrapolacion
Característica: Material del dominio y borradores
  El informe no trata de dónde sale el contenido del dominio, así que casi todo lo de esta área es
  decisión del autor. La aplicación no inventa contenido: lo escribe la persona o lo redacta una IA
  a partir del material de la persona, citando de dónde sale cada pieza, y nada entra en la práctica
  sin que la persona lo apruebe. El informe tampoco revisó la IA generativa como tutor: «los datos de
  tutoría inteligente clásica no se pueden extrapolar automáticamente» (sección 6). Decisión del
  autor: la IA solo redacta borradores que la persona revisa, y nunca interviene en las sesiones.
  Hay una excepción, decisión del dueño (06-12-2026): el examen final, que la IA escribe sin que
  nadie lo revise antes (TARE-2.6) y corrige (TARE-4). Aprobar sus preguntas obligaría a la persona
  a verlas antes del examen.

  Los borradores van en contenido/borradores/<dominio>.json, con el formato del contenido. Cada pieza
  (objetivo, categoría, ejemplo resuelto, ítem o tarea) trae su fuente: el documento, el lugar (la
  página, la diapositiva o el apartado) y el fragmento citado tal cual. Las sesiones solo leen
  contenido/<dominio>.json. El contenido escrito a mano no lleva fuente.

  Lo que la IA tiene que cumplir en cada pieza está en config/peticion-ia.md. Casi nada de eso se
  puede comprobar sin leer la pieza, así que la persona aprueba las piezas una a una.

  Antecedentes:
    Dado el dominio de prueba «ficticio» con los objetivos O1, O2 y O3, en ese orden
    Y que el material de «ficticio» incluye «apuntes.pdf», cuya página 12 dice «La regla R1 también se aplica a los casos límite.»

  @MATE-1 @extrapolacion
  Regla: El material se añade en PDF, PPTX, DOCX o URL
    Las fuentes de NotebookLM entran igual, como ficheros o como URL. LibreOffice es un programa
    instalado en el PC, no una dependencia de la aplicación.

    Una página sin texto es la que, quitados los espacios y los saltos de línea, queda vacía: un PDF
    escaneado, o un PPTX hecho de imágenes, que LibreOffice convierte en un PDF sin capa de texto. La
    aplicación no hace OCR, así que de esas páginas no sale ninguna cita que se pueda comprobar. Si
    ninguna página tiene texto, el documento no se añade; si solo faltan algunas, se añade y se avisa
    de cuáles son. No hay un mínimo de caracteres: un número de página o una cabecera ya cuentan como
    texto, porque fijarlo sería inventar un número sin evidencia. Es decisión del autor.

    @MATE-1.1 @extrapolacion
    Esquema del escenario: Se admiten los cuatro tipos de material
      Dado que LibreOffice está instalado en el PC
      Cuando la persona añade «<material>» al material de «ficticio»
      Entonces «<material>» aparece en la lista de material de «ficticio»

      Ejemplos:
        | material                   |
        | tema1.pdf                  |
        | clase2.pptx                |
        | resumen.docx               |
        | https://ejemplo.org/tema3  |

    @MATE-1.2 @extrapolacion
    Esquema del escenario: Un PPTX o un DOCX se convierte a PDF con LibreOffice
      Dado que LibreOffice está instalado en el PC
      Cuando la persona añade «<fichero>» al material de «ficticio»
      Entonces la aplicación guarda una versión en PDF de «<fichero>», convertida con LibreOffice

      Ejemplos:
        | fichero      |
        | clase2.pptx  |
        | resumen.docx |

    @MATE-1.3 @extrapolacion
    Esquema del escenario: Sin LibreOffice no se puede añadir un PPTX ni un DOCX
      Dado que LibreOffice no está instalado en el PC
      Cuando la persona añade «<fichero>» al material de «ficticio»
      Entonces la aplicación no lo añade e indica que para los PPTX y los DOCX hay que instalar LibreOffice en el PC

      Ejemplos:
        | fichero      |
        | clase2.pptx  |
        | resumen.docx |

    @MATE-1.4 @extrapolacion
    Esquema del escenario: Un fichero de otro tipo se rechaza
      Cuando la persona añade «<fichero>» al material de «ficticio»
      Entonces la aplicación no lo añade e indica que admite PDF, PPTX, DOCX y URL

      Ejemplos:
        | fichero    |
        | libro.epub |
        | tabla.xlsx |

    @MATE-1.5 @extrapolacion
    Esquema del escenario: Una URL se guarda como copia al añadirla
      Dado que la persona añadió «https://ejemplo.org/tema3» cuando la página decía «El paso P1 va antes que el paso P2.»
      Y que después la página <cambio>
      Y que contenido/borradores/ficticio.json tiene el ítem I7 de O1, que cita esa frase de «https://ejemplo.org/tema3»
      Cuando la persona abre la revisión del material de «ficticio»
      Entonces I7 no tiene la marca «Cita no encontrada»
      Y «Ver fuente» de I7 muestra la frase dentro de la copia que se guardó al añadir la página

      Ejemplos:
        | cambio               |
        | ya no dice esa frase |
        | ya no existe         |

    @MATE-1.6 @extrapolacion
    Esquema del escenario: Un documento sin texto en ninguna página no se añade
      Dado que LibreOffice está instalado en el PC
      Y que ninguna de las 3 páginas de «<fichero>» tiene texto
      Cuando la persona añade «<fichero>» al material de «ficticio»
      Entonces la aplicación no lo añade e indica que ninguna de sus páginas tiene texto y que no lee texto de imágenes
      Y «<fichero>» no aparece en la lista de material de «ficticio»

      Ejemplos:
        | fichero           |
        | escaneado.pdf     |
        | diapositivas.pptx |

    @MATE-1.7 @extrapolacion
    Esquema del escenario: Un PDF con algunas páginas sin texto se añade y avisa de cuáles son
      Dado que «mixto.pdf» tiene 5 páginas y las que no tienen texto son <páginas>
      Cuando la persona añade «mixto.pdf» al material de «ficticio»
      Entonces «mixto.pdf» aparece en la lista de material de «ficticio»
      Y la aplicación avisa: «<aviso>»

      Ejemplos:
        | páginas                                                 | aviso                              |
        | solo la 2                                               | La página 2 no tiene texto         |
        | la 2 y la 4                                             | Las páginas 2 y 4 no tienen texto  |
        | solo la 2, que tiene espacios y saltos de línea         | La página 2 no tiene texto         |

    @MATE-1.8 @extrapolacion
    Escenario: Una página con solo un número cuenta como una página con texto
      Dado que «mixto.pdf» tiene 5 páginas, que la página 3 solo dice «3» y que las demás tienen texto
      Cuando la persona añade «mixto.pdf» al material de «ficticio»
      Entonces «mixto.pdf» aparece en la lista de material de «ficticio»
      Y la aplicación no avisa de ninguna página sin texto

    @MATE-1.9 @extrapolacion
    Escenario: Una página web sin texto no se añade
      Dado que «https://ejemplo.org/solo-imagenes» es una página sin texto, hecha solo de imágenes
      Cuando la persona añade «https://ejemplo.org/solo-imagenes» al material de «ficticio»
      Entonces la aplicación no la añade e indica que la página no tiene texto
      Y «https://ejemplo.org/solo-imagenes» no aparece en la lista de material de «ficticio»

  @MATE-2 @extrapolacion
  Regla: La IA redacta borradores en un fichero aparte
    La IA puede ser la API de Claude, la suscripción de Claude Code o un modelo local. Cuál se usa
    por defecto se decide al diseñar el mecanismo del área.

    De un documento que es un PDF (el original, el que sacó LibreOffice de un PPTX o un DOCX, o la
    copia de una URL que sirve un PDF), la IA recibe dos cosas a la vez: el PDF, con sus imágenes, y su
    texto, con «--- Página N ---» delante de cada página. El texto es el mismo con el que la aplicación
    comprueba las citas (MATE-3), y la IA copia de él el fragmento de cada cita: de un PDF solo, 17 de
    20 piezas salieron con «Cita no encontrada», porque la IA copia lo que ve («first», «A[i]») y el
    texto guardado dice «ﬁrst» o «AŒi»; con el texto delante se encontraron 22 de 25 (medido el
    08-12-2026). De una página web, la IA recibe solo su texto, el que se sacó al añadirla, y ningún PDF:
    así una cita sacada de él se puede comprobar, y un código HTML o una entidad no cambian el
    fragmento. De un PDF, la IA puede redactar una pieza a partir de una página sin texto, leyendo su
    imagen; su cita no se puede comprobar, y lleva «Cita no encontrada» (MATE-3.2). Nada la prohíbe: la
    persona la ve marcada y decide. Es decisión del autor.

    La IA lee como mucho 20 páginas de un PDF de una vez, y las lee enteras (medido el 08-12-2026 con
    un libro de 1.313 páginas): ese es el máximo de páginas por borrador
    (config/parametros/maximo_paginas_por_borrador.json). Un PDF con ese número de páginas o menos se
    redacta entero. Uno con más se redacta por trozos: la persona elige «Desde» y «Hasta», la IA recibe
    un PDF con solo esas páginas y su texto, y la petición le dice qué páginas del documento son, para
    que dé el lugar de cada cita con la numeración del documento entero y no con la del trozo. Una
    página web no lleva páginas. Material recuerda qué páginas de cada documento se han redactado y
    propone el trozo siguiente. Un trozo cuenta como redactado cuando la IA entrega el borrador, aunque
    después se descarten sus piezas; si la IA falla o pasa de 10 minutos, no cuenta. Los escenarios que
    no dicen cuántas páginas tiene un PDF hablan de uno de 20 páginas o menos. Es decisión del dueño
    (08-12-2026, ticket specs-paginas-redactar).

    La IA nunca marca un ítem para el diagnóstico. Con un solo documento no sabe cuál es el núcleo
    conceptual del dominio, y un ítem trivial marcado haría que un novato diera el objetivo por
    dominado y empezara sin ejemplos resueltos. Las opciones de un ítem tienen que ser distintas
    aunque se escriban con otros espacios o mayúsculas: la corrección no los distingue, así que
    elegir la repetida contaría como acierto.

    Un ítem numérico (RECU-5) lleva en `respuesta` un `valor` que es un número, `unidades` con alguna
    forma si las lleva y una `tolerancia` entre 0 y 1 si la lleva. Un valor 0 no lleva tolerancia: el
    margen es relativo y sobre 0 no deja nada. Si la IA entrega uno que no lo cumple, la corrección
    no podría leerlo, así que la aplicación lo aparta como a cualquier pieza incompleta. Lo mismo
    pasa con una unidad que, detrás del número, la corrección no podría leer como unidad y nadie
    podría acertar el ítem: la que, sin espacios, empieza por un dígito, una coma o un punto («1/s»,
    «.5 m»); la que empieza como un exponente, que la corrección tomaría por parte del número
    («×10³ m», «· 10^-3 m»), y la que son solo espacios, que no deja nada detrás del número.

    Un objetivo o un ejemplo resuelto puede traer un diagrama, que acompaña a su texto (codificación
    dual, sección 3: «Prometedor», sin metaanálisis verificado; el campo es extrapolación). Es un SVG
    escrito como texto y se enseña como imagen, así que no ejecuta nada; uno que no es SVG no entra.

    La IA marca `reservado: true` los ítems que sirven para medir la transferencia (MAST-8): casos
    que la persona no practica y se le presentan una sola vez. La IA es quien conoce de qué ítem es
    variante cada reservado, y la persona corrige lo que no le cuadre al revisar (MATE-4.12). Si
    la transferencia falla y no quedan reservados por responder, la persona puede pedir más
    reservados de un objetivo (MAST-6.12, MAST-6.13): el borrador lleva solo ítems reservados, y la petición
    incluye los enunciados de los ítems que ya tiene el objetivo, para que el caso sea otro. De un PDF
    de más de 20 páginas, la petición lleva también el trozo elegido, con el mismo máximo, el PDF
    cortado y su texto; ese trozo no cuenta como redactado, porque solo pide reservados de un objetivo.

    @MATE-2.1 @extrapolacion
    Esquema del escenario: Cada pieza redactada va al borrador con su fuente
      Cuando la IA configurada redacta a partir de «apuntes.pdf» un borrador con <pieza>, que cita la página 12
      Entonces contenido/borradores/ficticio.json tiene <pieza> con la fuente «apuntes.pdf», página 12, «La regla R1 también se aplica a los casos límite.»
      Y contenido/ficticio.json no cambia

      Ejemplos:
        | pieza                     |
        | un objetivo               |
        | un ejemplo resuelto de O1 |
        | un ítem de O1             |
        | una tarea con rúbrica     |
        | una categoría             |

    @MATE-2.2 @extrapolacion
    Escenario: Los ids del borrador no repiten los del contenido aprobado
      Dado que contenido/ficticio.json tiene el ítem I3 de O1
      Cuando la IA configurada entrega un borrador con un ítem de O1 cuyo id es I3
      Entonces ningún id de contenido/borradores/ficticio.json está también en contenido/ficticio.json
      Y el ítem I3 de contenido/ficticio.json no cambia

    @MATE-2.3 @extrapolacion
    Esquema del escenario: Una pieza que no cumple el formato del contenido no entra en el borrador
      Cuando la IA configurada entrega un borrador con un ítem de O1 completo y <pieza incompleta>
      Entonces contenido/borradores/ficticio.json tiene ese ítem de O1 y ninguna otra pieza
      Y la aplicación indica que ha apartado 1 pieza porque le falta <falta>

      Ejemplos:
        | pieza incompleta                                         | falta                    |
        | un ítem de O1 sin respuesta                              | la respuesta             |
        | un ítem de O1 sin feedback                               | el feedback              |
        | un ejemplo resuelto de O1 sin pasos                      | los pasos                |
        | una tarea sin rúbrica                                    | la rúbrica               |
        | una tarea con un nivel de la rúbrica sin descriptor      | el descriptor del nivel  |
        | un objetivo sin instrucción                              | la instrucción           |
        | una categoría sin descripción                            | la descripción           |

    @MATE-2.4 @extrapolacion
    Escenario: Sin una IA configurada no se redactan borradores
      Dado que no hay ninguna IA configurada
      Y que contenido/borradores/ficticio.json tiene el ítem I7 de O1, pendiente
      Cuando la persona pide un borrador a partir de «apuntes.pdf»
      Entonces la aplicación no redacta ningún borrador e indica que hay que configurar una IA en Ajustes
      Y la persona sigue pudiendo añadir material y revisar I7

    @MATE-2.5 @extrapolacion
    Escenario: Un ítem con dos opciones que solo cambian en los espacios o las mayúsculas no entra en el borrador
      Cuando la IA configurada entrega un borrador con un ítem de O1 completo y un ítem de O1 con las opciones «La regla R1» y «la regla  R1»
      Entonces contenido/borradores/ficticio.json tiene el ítem de O1 completo y ninguna otra pieza
      Y la aplicación indica que ha apartado 1 pieza porque tiene dos opciones iguales

    @MATE-2.6 @extrapolacion
    Escenario: Un ítem que la IA marca para el diagnóstico entra en el borrador sin marcar
      Cuando la IA configurada entrega un borrador con un ítem de O1 marcado para el diagnóstico
      Entonces contenido/borradores/ficticio.json tiene ese ítem de O1, sin marcar para el diagnóstico

    @MATE-2.7 @extrapolacion
    Esquema del escenario: Una pieza con un diagrama que no es SVG no entra en el borrador
      Cuando la IA configurada entrega un borrador con un ítem de O1 completo y <pieza> cuyo diagrama es «graph TD; A-->B»
      Entonces contenido/borradores/ficticio.json tiene ese ítem de O1 y ninguna otra pieza
      Y la aplicación indica que ha apartado 1 pieza porque su diagrama no es SVG

      Ejemplos:
        | pieza                     |
        | un objetivo               |
        | un ejemplo resuelto de O1 |

    @MATE-2.8 @extrapolacion
    Escenario: Un ítem que la IA marca como reservado entra en el borrador con la marca
      Cuando la IA configurada entrega un borrador con un ítem de O1 completo y marcado como reservado
      Entonces contenido/borradores/ficticio.json tiene ese ítem de O1 con «reservado» a verdadero

    @MATE-2.9 @extrapolacion
    Escenario: Un ítem con un «reservado» que no es verdadero o falso no entra en el borrador
      Cuando la IA configurada entrega un borrador con un ítem de O1 completo y un ítem de O1 con «reservado» igual a «sí»
      Entonces contenido/borradores/ficticio.json tiene el ítem de O1 completo y ninguna otra pieza
      Y la aplicación indica que ha apartado 1 pieza porque su «reservado» no es verdadero ni falso

    @MATE-2.10 @extrapolacion
    Escenario: Pedir más reservados pide solo ítems reservados del objetivo
      Dado que contenido/ficticio.json tiene los ítems I1 e I2 de O1
      Cuando la persona pide más problemas reservados de O1 a partir de «apuntes.pdf»
      Entonces la petición a la IA pide solo ítems reservados de O1
      Y la petición incluye los enunciados de I1 e I2

    @MATE-2.11 @extrapolacion
    Escenario: En una petición de reservados, un ítem que no es reservado no entra en el borrador
      Dado que la persona pidió más problemas reservados de O1
      Cuando la IA configurada entrega un ítem de O1 completo y reservado, y otro completo sin marcar como reservado
      Entonces contenido/borradores/ficticio.json tiene el ítem reservado y ninguna otra pieza
      Y la aplicación indica que ha apartado 1 pieza porque no es reservado

    @MATE-2.12 @extrapolacion
    Esquema del escenario: Un ítem numérico mal formado no entra en el borrador
      Cuando la IA configurada entrega un borrador con un ítem de O1 completo y <ítem numérico mal formado>
      Entonces contenido/borradores/ficticio.json tiene ese ítem de O1 y ninguna otra pieza
      Y la aplicación indica que ha apartado 1 pieza porque <motivo>

      Ejemplos:
        | ítem numérico mal formado                                         | motivo                            |
        | un ítem numérico de O1 sin valor                                  | le falta el valor                 |
        | un ítem numérico de O1 con el valor «nueve»                       | su valor no es un número          |
        | un ítem numérico de O1 con el valor «9,81» escrito como texto     | su valor no es un número          |
        | un ítem numérico de O1 con las unidades vacías                    | sus unidades están vacías         |
        | un ítem numérico de O1 con la tolerancia 1,5                      | su tolerancia no está entre 0 y 1 |
        | un ítem numérico de O1 con la tolerancia -0,1                     | su tolerancia no está entre 0 y 1 |
        | un ítem numérico de O1 con la tolerancia «5 %» escrita como texto | su tolerancia no está entre 0 y 1 |
        | un ítem numérico de O1 con el valor 0 y la tolerancia 0,05        | su valor es 0 y lleva tolerancia  |

    @MATE-2.14 @extrapolacion
    Esquema del escenario: Un ítem numérico con una unidad que la corrección no puede leer no entra en el borrador
      Cuando la IA configurada entrega un borrador con un ítem de O1 completo y un ítem numérico de O1 con las unidades <unidades>
      Entonces contenido/borradores/ficticio.json tiene ese ítem de O1 y ninguna otra pieza
      Y la aplicación indica que ha apartado 1 pieza porque sus unidades no se pueden leer detrás de un número

      Ejemplos:
        | unidades       |
        | «1/s»          |
        | «.5 m»         |
        | «,5 m»         |
        | «m/s» y «1/s»  |
        | «×10³ m»       |
        | «· 10^-3 m»    |
        | «   »          |

    @MATE-2.13 @extrapolacion
    Esquema del escenario: Un ítem numérico bien formado entra en el borrador con su fuente
      Cuando la IA configurada redacta a partir de «apuntes.pdf» un borrador con <ítem numérico>, que cita la página 12
      Entonces contenido/borradores/ficticio.json tiene <ítem numérico> con la fuente «apuntes.pdf», página 12, «La regla R1 también se aplica a los casos límite.»
      Y la aplicación no indica que haya apartado ninguna pieza

      Ejemplos:
        | ítem numérico                                                   |
        | un ítem numérico de O1 con valor y unidades                     |
        | un ítem numérico de O1 con valor, unidades y la tolerancia 0,02 |
        | un ítem numérico de O1 con valor y sin unidades                 |
        | un ítem numérico de O1 con la tolerancia 0                      |
        | un ítem numérico de O1 con la tolerancia 1                      |
        | un ítem numérico de O1 con el valor 0 y sin tolerancia          |

    @MATE-2.15 @extrapolacion
    Escenario: De una página web, la IA recibe su texto y no un PDF
      Dado que el material de «ficticio» incluye «https://ejemplo.org/tema3», cuya página dice «El paso P1 va antes que el paso P2.»
      Cuando la persona pide un borrador a partir de «https://ejemplo.org/tema3»
      Entonces la petición a la IA lleva el texto «El paso P1 va antes que el paso P2.» y ningún PDF
      Y la petición lleva el nombre del documento «https://ejemplo.org/tema3»

    @MATE-2.16 @extrapolacion
    Escenario: Lo que la IA redacta de una página web entra en el borrador con su fuente
      Dado que el material de «ficticio» incluye «https://ejemplo.org/tema3», cuya página dice «El paso P1 va antes que el paso P2.»
      Cuando la IA configurada redacta a partir de «https://ejemplo.org/tema3» un borrador con un ítem de O1, que cita esa frase
      Entonces contenido/borradores/ficticio.json tiene el ítem de O1 con la fuente «https://ejemplo.org/tema3», página web, «El paso P1 va antes que el paso P2.»
      Y al abrir la revisión, ese ítem no tiene la marca «Cita no encontrada»

    @MATE-2.17 @extrapolacion
    Escenario: Pedir más reservados a partir de una página web también le pasa su texto
      Dado que el material de «ficticio» incluye «https://ejemplo.org/tema3», cuya página dice «El paso P1 va antes que el paso P2.»
      Y que contenido/ficticio.json tiene los ítems I1 e I2 de O1
      Cuando la persona pide más problemas reservados de O1 a partir de «https://ejemplo.org/tema3»
      Entonces la petición a la IA pide solo ítems reservados de O1
      Y la petición lleva el texto «El paso P1 va antes que el paso P2.» y ningún PDF

    @MATE-2.18 @extrapolacion
    Escenario: Un dominio nuevo, sin nada aprobado, redacta su primer borrador y sale en Hoy cuando se aprueba un objetivo
      Dado que el dominio «nuevo» no tiene contenido/nuevo.json y su material incluye «apuntes.pdf», cuya página 12 dice «La regla R1 también se aplica a los casos límite.»
      Cuando la IA configurada redacta a partir de «apuntes.pdf» un borrador con un objetivo, que cita la página 12
      Entonces contenido/borradores/nuevo.json tiene el objetivo con la fuente «apuntes.pdf», página 12, «La regla R1 también se aplica a los casos límite.»
      Y contenido/nuevo.json no existe
      Cuando la persona abre la revisión del material de «nuevo»
      Entonces la revisión enseña el objetivo, pendiente
      Y la persona abre la pantalla «Hoy»
      Y Hoy no enseña el dominio «nuevo»
      Cuando la persona aprueba el objetivo
      Entonces contenido/nuevo.json tiene el objetivo con la fuente «apuntes.pdf», página 12, «La regla R1 también se aplica a los casos límite.»
      Y la persona abre la pantalla «Hoy»
      Y Hoy enseña el dominio «nuevo»

    @MATE-2.19 @extrapolacion
    Esquema del escenario: Un PDF de hasta 20 páginas se redacta entero, sin elegir páginas
      Dado que el material de «ficticio» incluye «corto.pdf», un PDF de <páginas> páginas
      Cuando la persona pide un borrador a partir de «corto.pdf»
      Entonces la petición a la IA lleva un PDF con las <páginas> páginas de «corto.pdf»
      Y la petición dice que son las páginas 1 a <páginas> de «corto.pdf»

      Ejemplos:
        | páginas |
        | 1       |
        | 7       |
        | 20      |

    @MATE-2.20 @extrapolacion
    Esquema del escenario: Un PDF de más de 20 páginas se redacta por el trozo que se elige, con su texto
      Dado que el material de «ficticio» incluye «libro.pdf», un PDF de 50 páginas
      Cuando la persona pide un borrador a partir de las páginas <desde> a <hasta> de «libro.pdf»
      Entonces la petición a la IA lleva un PDF con solo las páginas <desde> a <hasta> de «libro.pdf»
      Y la petición lleva el texto de esas páginas y no el de las demás
      Y la petición dice que son las páginas <desde> a <hasta> de «libro.pdf»

      Ejemplos:
        | desde | hasta |
        | 21    | 40    |
        | 1     | 5     |
        | 46    | 50    |
        | 30    | 30    |

    @MATE-2.21 @extrapolacion
    Esquema del escenario: Un trozo que pasa del máximo, que sale del documento o que va al revés no se redacta
      Dado que el material de «ficticio» incluye «libro.pdf», un PDF de 50 páginas
      Cuando la persona pide un borrador a partir de las páginas <desde> a <hasta> de «libro.pdf»
      Entonces la aplicación no redacta ningún borrador e indica que <motivo>
      Y la aplicación no hace ninguna petición a la IA

      Ejemplos:
        | desde | hasta | motivo                                       |
        | 1     | 21    | el máximo es de 20 páginas por borrador      |
        | 5     | 50    | el máximo es de 20 páginas por borrador      |
        | 20    | 10    | «desde» es mayor que «hasta»                 |
        | 41    | 51    | el documento va de la página 1 a la 50       |
        | 0     | 10    | el documento va de la página 1 a la 50       |

    @MATE-2.22 @extrapolacion
    Esquema del escenario: De un PDF, la IA recibe también su texto, con el número de página delante de cada página
      Dado que el material de «ficticio» incluye «<documento>», cuya página 12 dice «La regla R1 también se aplica a los casos límite.»
      Cuando la persona pide un borrador a partir de «<documento>»
      Entonces la petición a la IA lleva un PDF y el texto «La regla R1 también se aplica a los casos límite.», con «--- Página 12 ---» delante
      Y la petición lleva el nombre del documento «<documento>»

      Ejemplos:
        | documento                    |
        | apuntes.pdf                  |
        | clase2.pptx                  |
        | resumen.docx                 |
        | https://ejemplo.org/guia.pdf |

    @MATE-2.23 @extrapolacion
    Escenario: Una cita copiada del texto que recibe la IA se encuentra aunque el PDF use ligaduras
      Dado que la página 12 de «apuntes.pdf» dice «El ﬁnal de la lista es el primer elemento.»
      Cuando la IA configurada redacta a partir de «apuntes.pdf» un borrador con un ítem de O1, que cita esa frase tal como está en el texto que recibe
      Entonces contenido/borradores/ficticio.json tiene un ítem de O1 con la fuente «apuntes.pdf», página 12, «El ﬁnal de la lista es el primer elemento.»
      Y al abrir la revisión, ese ítem no tiene la marca «Cita no encontrada»

    @MATE-2.24 @extrapolacion
    Escenario: La IA da el lugar con la numeración del documento entero, no con la del trozo
      Dado que el material de «ficticio» incluye «libro.pdf», un PDF de 50 páginas
      Y que la página 25 de «libro.pdf» dice «La regla R2 vale para las listas ordenadas.»
      Cuando la IA configurada redacta a partir de las páginas 21 a 40 de «libro.pdf» un borrador con un ítem de O1, que cita la página 25
      Entonces contenido/borradores/ficticio.json tiene un ítem de O1 con la fuente «libro.pdf», página 25, «La regla R2 vale para las listas ordenadas.»
      Y al abrir la revisión, ese ítem no tiene la marca «Cita no encontrada»

    @MATE-2.25 @extrapolacion
    Esquema del escenario: Material dice lo redactado de cada documento, con los trozos juntos
      Dado que el material de «ficticio» incluye «libro.pdf», un PDF de 50 páginas
      Y que la IA configurada ha redactado de «libro.pdf» las páginas <trozos>
      Cuando la persona abre la pantalla «Material»
      Entonces Material enseña de «libro.pdf»: «Redactado: págs. <redactado>»

      Ejemplos:
        | trozos           | redactado   |
        | 1 a 20            | 1–20        |
        | 1 a 20 y 21 a 40  | 1–40        |
        | 21 a 40 y 1 a 20  | 1–40        |
        | 1 a 20 y 10 a 30  | 1–30        |
        | 1 a 20 y 41 a 50  | 1–20, 41–50 |

    @MATE-2.26 @extrapolacion
    Esquema del escenario: Material propone el trozo siguiente, desde la primera página sin redactar y hasta 20 páginas más
      Dado que el material de «ficticio» incluye «libro.pdf», un PDF de 50 páginas
      Y que la IA configurada ha redactado de «libro.pdf» las páginas <trozos>
      Cuando la persona abre la pantalla «Material»
      Entonces Material propone de «libro.pdf» las páginas <desde> a <hasta>

      Ejemplos:
        | trozos            | desde | hasta |
        | 1 a 20            | 21    | 40    |
        | 1 a 40            | 41    | 50    |
        | 1 a 20 y 41 a 50  | 21    | 40    |
        | 11 a 30           | 1     | 20    |

    @MATE-2.27 @extrapolacion
    Escenario: Un trozo cuenta como redactado cuando llega el borrador, aunque después se descarten sus piezas
      Dado que el material de «ficticio» incluye «libro.pdf», un PDF de 50 páginas
      Cuando la IA configurada redacta de «libro.pdf» las páginas 1 a 20 un borrador con un ítem de O1
      Y la persona descarta todas las piezas de ese borrador
      Y la persona abre la pantalla «Material»
      Entonces Material enseña de «libro.pdf»: «Redactado: págs. 1–20»

    @MATE-2.28 @extrapolacion
    Esquema del escenario: Si la IA falla o se corta a los 10 minutos, el trozo no cuenta como redactado
      Dado que el material de «ficticio» incluye «libro.pdf», un PDF de 50 páginas
      Y que la IA configurada <fallo>
      Cuando la persona pide un borrador a partir de las páginas 1 a 20 de «libro.pdf»
      Y la persona abre la pantalla «Material»
      Entonces Material no enseña ninguna página redactada de «libro.pdf»
      Y Material propone de «libro.pdf» las páginas 1 a 20

      Ejemplos:
        | fallo                         |
        | falla                         |
        | no entrega nada en 10 minutos |

    @MATE-2.29 @extrapolacion
    Escenario: Volver a añadir un documento vacía lo redactado, porque puede ser otra edición
      Dado que el material de «ficticio» incluye «libro.pdf», un PDF de 50 páginas
      Y que la IA configurada ha redactado de «libro.pdf» las páginas 1 a 40
      Cuando la persona vuelve a añadir «libro.pdf» al material de «ficticio»
      Y la persona abre la pantalla «Material»
      Entonces Material no enseña ninguna página redactada de «libro.pdf»
      Y Material propone de «libro.pdf» las páginas 1 a 20

    @MATE-2.30 @extrapolacion
    Escenario: Cada documento de Material lleva su «Redactar un borrador» y no hay un desplegable para elegirlo
      Dado que el material de «ficticio» incluye «libro.pdf», un PDF de 50 páginas
      Y que el material de «ficticio» incluye «https://ejemplo.org/tema3», cuya página dice «El paso P1 va antes que el paso P2.»
      Cuando la persona abre la pantalla «Material»
      Entonces cada documento de la lista de material lleva su «Redactar un borrador»
      Y Material no enseña ningún desplegable para elegir el documento

    @MATE-2.31 @extrapolacion
    Escenario: Un PDF de más de 20 páginas lleva cuántas tiene, lo redactado y los campos «Desde» y «Hasta» ya rellenos
      Dado que el material de «ficticio» incluye «libro.pdf», un PDF de 50 páginas
      Y que la IA configurada ha redactado de «libro.pdf» las páginas 1 a 40
      Cuando la persona abre la pantalla «Material»
      Entonces «libro.pdf» enseña que tiene 50 páginas y «Redactado: págs. 1–40»
      Y «libro.pdf» enseña los campos «Desde» con 41 y «Hasta» con 50, junto a su «Redactar un borrador»

    @MATE-2.32 @extrapolacion
    Esquema del escenario: Un PDF de 20 páginas o menos y una página web no llevan campos de páginas
      Dado que el material de «ficticio» incluye «corto.pdf», un PDF de 20 páginas
      Y que el material de «ficticio» incluye «https://ejemplo.org/tema3», cuya página dice «El paso P1 va antes que el paso P2.»
      Cuando la persona abre la pantalla «Material»
      Entonces «<documento>» lleva su «Redactar un borrador» y no lleva los campos «Desde» y «Hasta»

      Ejemplos:
        | documento                 |
        | corto.pdf                 |
        | https://ejemplo.org/tema3 |

    @MATE-2.33 @extrapolacion
    Escenario: Sin JavaScript, la persona redacta el trozo de un documento con los campos de su «Redactar un borrador»
      Dado que el material de «ficticio» incluye «libro.pdf», un PDF de 50 páginas
      Y que el navegador no ejecuta JavaScript
      Cuando la persona abre la pantalla «Material»
      Y escribe en «libro.pdf» «Desde» 21 y «Hasta» 30 y pulsa su «Redactar un borrador»
      Entonces la petición a la IA lleva un PDF con solo las páginas 21 a 30 de «libro.pdf»

    @MATE-2.34 @extrapolacion
    Escenario: Pedir más reservados a partir de un PDF de más de 20 páginas lleva el trozo elegido, el PDF cortado y su texto
      Dado que el material de «ficticio» incluye «libro.pdf», un PDF de 50 páginas
      Y que contenido/ficticio.json tiene los ítems I1 e I2 de O1
      Cuando la persona pide más problemas reservados de O1 a partir de las páginas 31 a 50 de «libro.pdf»
      Entonces la petición a la IA pide solo ítems reservados de O1
      Y la petición a la IA lleva un PDF con solo las páginas 31 a 50 de «libro.pdf»
      Y la petición lleva el texto de esas páginas y no el de las demás
      Y la petición dice que son las páginas 31 a 50 de «libro.pdf»

    @MATE-2.35 @extrapolacion
    Escenario: El trozo que se elige para pedir más reservados no cuenta como redactado
      Dado que el material de «ficticio» incluye «libro.pdf», un PDF de 50 páginas
      Y que la IA configurada ha redactado de «libro.pdf» las páginas 1 a 20
      Y que contenido/ficticio.json tiene los ítems I1 e I2 de O1
      Cuando la persona pide más problemas reservados de O1 a partir de las páginas 21 a 40 de «libro.pdf»
      Y la persona abre la pantalla «Material»
      Entonces Material enseña de «libro.pdf»: «Redactado: págs. 1–20»
      Y Material propone de «libro.pdf» las páginas 21 a 40

    @MATE-2.36 @extrapolacion
    Esquema del escenario: Pedir más reservados con un trozo que pasa del máximo, que sale del documento o que va al revés se rechaza
      Dado que el material de «ficticio» incluye «libro.pdf», un PDF de 50 páginas
      Y que contenido/ficticio.json tiene los ítems I1 e I2 de O1
      Cuando la persona pide más problemas reservados de O1 a partir de las páginas <desde> a <hasta> de «libro.pdf»
      Entonces la aplicación no pide ningún reservado e indica que <motivo>
      Y la aplicación no hace ninguna petición a la IA

      Ejemplos:
        | desde | hasta | motivo                                  |
        | 1     | 21    | el máximo es de 20 páginas por borrador |
        | 20    | 10    | «desde» es mayor que «hasta»            |
        | 41    | 51    | el documento va de la página 1 a la 50  |

  @MATE-3 @extrapolacion
  Regla: Las marcas las pone la aplicación, no la IA
    La aplicación las calcula a partir del borrador y del material. Al comparar una cita con su
    documento, cada tramo seguido de espacios, tabuladores y saltos de línea cuenta como un solo
    espacio; nada más se normaliza.

    Las marcas solo comprueban lo que se ve sin leer la pieza: si trae fuente, si la cita está en su
    documento y cuántos pasos tiene un ejemplo resuelto. Si la pieza es buena lo juzga la persona.
    Un ejemplo resuelto se estudia paso a paso y sus pasos se retiran a medida que sube el
    rendimiento (sección 3); con un solo paso no hay retirada gradual, porque la ayuda desaparece de
    golpe. Que hagan falta al menos 2 es decisión del autor.

    La aplicación también avisa de lo que falta para medir la transferencia, a partir solo del
    contenido aprobado, que es lo que usa (MAST-6.7). Sin reservados no se llega a la fase
    avanzada. La petición a la IA (I9) le pide marcarlos, pero solo la aplicación comprueba si
    salen.

    @MATE-3.1 @extrapolacion
    Escenario: Una pieza sin fuente lleva la marca «No está en tu material»
      Dado que contenido/borradores/ficticio.json tiene el ítem I7 de O1, sin fuente
      Cuando la persona abre la revisión del material de «ficticio»
      Entonces I7 tiene la marca «No está en tu material»

    @MATE-3.2 @extrapolacion
    Esquema del escenario: Un fragmento que no aparece tal cual en su documento lleva la marca «Cita no encontrada»
      Dado que contenido/borradores/ficticio.json tiene el ítem I7 de O1, con la fuente «<documento>», página 12, «<fragmento>»
      Cuando la persona abre la revisión del material de «ficticio»
      Entonces I7 <marca>

      Ejemplos:
        | documento   | fragmento                                         | marca                               |
        | apuntes.pdf | La regla R1 también se aplica a los casos límite. | no tiene ninguna marca              |
        | apuntes.pdf | también se aplica a los casos límite              | no tiene ninguna marca              |
        | apuntes.pdf | La regla R2 también se aplica a los casos límite. | tiene la marca «Cita no encontrada» |
        | apuntes.pdf | La regla R1 tambien se aplica a los casos límite. | tiene la marca «Cita no encontrada» |
        | apuntes.pdf | la regla R1 también se aplica a los casos límite. | tiene la marca «Cita no encontrada» |
        | otros.pdf   | La regla R1 también se aplica a los casos límite. | tiene la marca «Cita no encontrada» |

    @MATE-3.3 @extrapolacion
    Esquema del escenario: Los saltos de línea y los espacios repetidos cuentan como un solo espacio
      Dado que en la página 12 de «apuntes.pdf» la frase «La regla R1 también se aplica a los casos límite.» está partida en dos líneas después de «aplica»
      Y que contenido/borradores/ficticio.json tiene el ítem I7 de O1, que cita de esa página «<fragmento>»
      Cuando la persona abre la revisión del material de «ficticio»
      Entonces I7 no tiene la marca «Cita no encontrada»

      Ejemplos:
        | fragmento                                             |
        | La regla R1 también se aplica a los casos límite.     |
        | La regla R1 también se aplica   a los casos límite.   |

    @MATE-3.4 @extrapolacion
    Escenario: Una palabra partida con guion a final de línea no se une
      Dado que en la página 12 de «apuntes.pdf» la palabra «también» está partida a final de línea en «tam-» y «bién»
      Y que contenido/borradores/ficticio.json tiene el ítem I7 de O1, que cita de esa página «La regla R1 también se aplica a los casos límite.»
      Cuando la persona abre la revisión del material de «ficticio»
      Entonces I7 tiene la marca «Cita no encontrada»

    @MATE-3.5 @evidencia-3 @extrapolacion
    Esquema del escenario: Un ejemplo resuelto de un solo paso lleva la marca «Un solo paso»
      Dado que contenido/borradores/ficticio.json tiene el ejemplo resuelto E9 de O1, con <pasos> y la fuente «apuntes.pdf», página 12, «La regla R1 también se aplica a los casos límite.»
      Cuando la persona abre la revisión del material de «ficticio»
      Entonces E9 <marca>

      Ejemplos:
        | pasos   | marca                         |
        | 1 paso  | tiene la marca «Un solo paso» |
        | 2 pasos | no tiene ninguna marca        |

    @MATE-3.6 @extrapolacion
    Esquema del escenario: Una categoría con grupo sin ningún problema reservado en un objetivo lleva un aviso
      Dado que C1 es de un grupo de parecidas y C5 no tiene grupo
      Y que contenido/ficticio.json tiene en O1 problemas de C1 y de C5, <reservados>
      Cuando la persona abre la revisión del material de «ficticio»
      Entonces bajo O1 <aviso>

      Ejemplos:
        | reservados                               | aviso                                                  |
        | ninguno de ellos reservado               | ve el aviso «C1 no tiene ningún problema reservado»    |
        | el de C1 reservado                       | no ve ningún aviso de problemas reservados             |
        | solo el de C5 reservado                  | ve el aviso «C1 no tiene ningún problema reservado»    |

    @MATE-3.7 @extrapolacion
    Esquema del escenario: Con menos problemas reservados que el mínimo se avisa en la revisión
      Dado que el mínimo de problemas reservados configurado es 5
      Y que contenido/ficticio.json tiene <reservados> problemas reservados en categorías con grupo de parecidas
      Y que contenido/borradores/ficticio.json tiene otros 5 problemas reservados pendientes
      Cuando la persona abre la revisión del material de «ficticio»
      Entonces <aviso>

      Ejemplos:
        | reservados | aviso                                                                                                  |
        | 3          | ve el aviso «Hay 3 problemas reservados en categorías con grupo; hacen falta 5»                        |
        | 4          | ve el aviso «Hay 4 problemas reservados en categorías con grupo; hacen falta 5»                        |
        | 5          | no ve ningún aviso de mínimo de problemas reservados                                                   |

  @MATE-4 @extrapolacion
  Regla: Cada pieza se revisa, por objetivo, y se aprueba, se corrige o se descarta
    En la Fase 3 se practica con tareas cada vez más difíciles (sección 4, que marca como
    extrapolación la secuencia de fases), y la aplicación las presenta en el orden del contenido.
    Por eso una tarea del borrador puede decir delante de qué tarea va («antes de»), y al aprobarla
    entra ahí; si no dice ninguna, va al final. Que lo diga la IA es decisión del autor.

    Al revisar, la persona ve el enunciado, la respuesta y el feedback de cada pieza, también de las
    reservadas: un reservado es un caso que no practica, no uno que no ha visto. «Caso nuevo» quiere
    decir aquí «no practicado», aunque se haya visto en la revisión, y por eso sigue contando para
    medir la transferencia. El informe dice «casos nuevos no vistos» (sección 4): leerlo así es
    decisión del autor, como medir la transferencia con ítems del propio contenido.

    Antecedentes:
      Dado que contenido/borradores/ficticio.json tiene estos ítems pendientes de O1:
        | ítem | fuente                                                                         |
        | I7   | «apuntes.pdf», página 12, «La regla R1 también se aplica a los casos límite.»  |
        | I8   | sin fuente                                                                     |
        | I9   | «apuntes.pdf», página 12, «La regla R2 también se aplica a los casos límite.»  |
        | I10  | «apuntes.pdf», página 12, «también se aplica a los casos límite»               |

    @MATE-4.1 @extrapolacion
    Escenario: Las piezas se agrupan por objetivo
      Dado que contenido/borradores/ficticio.json tiene también el ítem I11 de O2, pendiente
      Cuando la persona abre la revisión del material de «ficticio»
      Entonces ve I7, I8, I9 e I10 bajo O1
      Y ve I11 bajo O2

    @MATE-4.2 @extrapolacion
    Esquema del escenario: Los filtros muestran solo las piezas que corresponden
      Cuando la persona elige el filtro «<filtro>» en la revisión del material de «ficticio»
      Entonces ve solo <piezas>

      Ejemplos:
        | filtro                 | piezas           |
        | Pendientes             | I7, I8, I9 e I10 |
        | No está en tu material | I8               |
        | Cita no encontrada     | I9               |

    @MATE-4.3 @extrapolacion
    Escenario: «Ver fuente» enseña el fragmento en su contexto
      Cuando la persona abre «Ver fuente» de I7
      Entonces se abre una hoja con el fragmento «La regla R1 también se aplica a los casos límite.» dentro del texto de la página 12 de «apuntes.pdf»

    @MATE-4.4 @extrapolacion
    Escenario: Al aprobar, la pieza pasa del borrador al contenido aprobado con su fuente
      Cuando la persona aprueba I7
      Entonces I7 ya no está en contenido/borradores/ficticio.json
      Y contenido/ficticio.json tiene I7 con la fuente «apuntes.pdf», página 12, «La regla R1 también se aplica a los casos límite.»

    @MATE-4.5 @extrapolacion
    Escenario: Al descartar, la pieza sale del borrador
      Cuando la persona descarta I8
      Entonces I8 ya no está en contenido/borradores/ficticio.json
      Y contenido/ficticio.json no cambia

    @MATE-4.6 @extrapolacion
    Escenario: Una pieza corregida sigue pendiente en el borrador
      Cuando la persona corrige el enunciado de I7 y guarda la corrección
      Entonces I7 sigue pendiente en contenido/borradores/ficticio.json, con el enunciado corregido
      Y contenido/ficticio.json no cambia

    @MATE-4.7 @extrapolacion
    Escenario: Al corregir una pieza, sus marcas se vuelven a calcular
      Cuando la persona corrige el fragmento de I9 a «La regla R1 también se aplica a los casos límite.» y guarda la corrección
      Entonces I9 ya no tiene la marca «Cita no encontrada»
      Y I9 sigue pendiente en contenido/borradores/ficticio.json

    @MATE-4.8 @extrapolacion
    Escenario: Una corrección que deja la pieza sin el formato del contenido no se guarda
      Cuando la persona borra el feedback de I7 y guarda la corrección
      Entonces la aplicación no guarda la corrección e indica que falta el feedback
      Y I7 sigue en contenido/borradores/ficticio.json sin cambios

    @MATE-4.9 @extrapolacion
    Esquema del escenario: La última acción se puede deshacer
      Dado que la persona <acción> I7
      Cuando pulsa «Deshacer»
      Entonces I7 está pendiente en contenido/borradores/ficticio.json tal como estaba antes
      Y contenido/ficticio.json no tiene I7

      Ejemplos:
        | acción                         |
        | ha aprobado                    |
        | ha descartado                  |
        | ha corregido el enunciado de   |

    @MATE-4.10 @extrapolacion
    Escenario: Deshacer solo deshace la última acción
      Dado que la persona ha descartado I8 y después ha aprobado I7
      Cuando pulsa «Deshacer»
      Entonces I7 está pendiente en contenido/borradores/ficticio.json
      Y I8 sigue fuera de contenido/borradores/ficticio.json

    @MATE-4.11 @evidencia-4 @extrapolacion
    Esquema del escenario: Una tarea aprobada entra delante de la que dice su «antes de», o al final si no dice ninguna
      Dado que contenido/ficticio.json tiene las tareas T1 y T2, en ese orden
      Y que contenido/borradores/ficticio.json tiene la tarea T3, pendiente, <antes de>
      Cuando la persona aprueba T3
      Entonces contenido/ficticio.json tiene las tareas <orden>, en ese orden

      Ejemplos:
        | antes de           | orden       |
        | que va antes de T1 | T3, T1 y T2 |
        | que va antes de T2 | T1, T3 y T2 |
        | sin «antes de»     | T1, T2 y T3 |

    @MATE-4.12 @extrapolacion
    Esquema del escenario: La marca «Reservado» se ve y se puede poner o quitar al corregir
      Dado que contenido/borradores/ficticio.json tiene el ítem I7 de O1, pendiente y <antes>
      Cuando la persona abre la revisión del material de «ficticio»
      Entonces I7 <ve>
      Cuando la persona <acción> en I7 y guarda la corrección
      Entonces I7 sigue pendiente en contenido/borradores/ficticio.json, <después>

      Ejemplos:
        | antes                  | ve                                  | acción                      | después                                |
        | marcado como reservado | tiene la marca «Reservado»          | quita «Reservado»           | sin «reservado» a verdadero            |
        | sin marcar             | no tiene la marca «Reservado»       | pone «Reservado»            | con «reservado» a verdadero            |

  @MATE-5 @extrapolacion
  Regla: Cada pieza se aprueba una a una, también las que no tienen marca
    Que una pieza no tenga marca solo dice que trae fuente y que su cita está en el documento, no
    que la pieza sea buena: si el feedback informa sobre la tarea, si un problema da pista del tipo
    o si una tarea es representativa lo juzga la persona al leerla. Por eso no se aprueba en bloque.
    El examen final es la excepción: sus preguntas no son piezas del borrador ni se aprueban
    (TARE-2.6).

    Antecedentes:
      Dado que contenido/borradores/ficticio.json tiene estos ítems pendientes de O1:
        | ítem | fuente                                                                         |
        | I7   | «apuntes.pdf», página 12, «La regla R1 también se aplica a los casos límite.»  |
        | I8   | sin fuente                                                                     |
        | I9   | «apuntes.pdf», página 12, «La regla R2 también se aplica a los casos límite.»  |
        | I10  | «apuntes.pdf», página 12, «también se aplica a los casos límite»               |

    @MATE-5.3 @extrapolacion
    Esquema del escenario: Una pieza marcada se puede aprobar sola
      Cuando la persona aprueba <ítem>
      Entonces contenido/ficticio.json tiene <ítem> <fuente>
      Y <ítem> ya no está en contenido/borradores/ficticio.json

      Ejemplos:
        | ítem | fuente                                                                               |
        | I8   | sin fuente                                                                           |
        | I9   | con la fuente «apuntes.pdf», página 12, «La regla R2 también se aplica a los casos límite.» |

    @MATE-5.5 @extrapolacion
    Escenario: La revisión no ofrece aprobar en bloque, aunque haya piezas sin marca
      Cuando la persona abre la revisión del material de «ficticio»
      Entonces la revisión no ofrece aprobar ninguna pieza en bloque

  @MATE-6 @extrapolacion
  Regla: Un borrador nunca aparece en una sesión
    Las sesiones solo leen contenido/<dominio>.json. Lo que redacta la IA no llega a la persona sin
    pasar por su aprobación, salvo el examen final, que no es una sesión (TARE-2.6). Es decisión del autor: el informe no revisó la IA generativa como tutor
    (sección 6) y no trata de dónde sale el contenido. Que una tarea del borrador no se presente se
    comprueba en TARE-1.6, que comparte el primer paso de los Antecedentes. Los repasos del día, las
    pruebas de retención y las sesiones intercaladas son de PLAN-4.1, MAST-7.4 e INTE-6.1, que
    comparten los dos pasos de los Antecedentes.

    Antecedentes:
      Dado que contenido/borradores/ficticio.json tiene, sin aprobar, el objetivo O4, el ejemplo resuelto E9 de O1, la tarea T9 y el ítem I9 de O1
      Y que I9 es de tipo «problema», está marcado para el diagnóstico y es de una categoría intercalable

    @MATE-6.1 @extrapolacion
    Esquema del escenario: Un ítem del borrador no se presenta en el diagnóstico ni en la práctica
      Cuando la persona hace <sesión>
      Entonces no se le presenta I9

      Ejemplos:
        | sesión                       |
        | el diagnóstico de «ficticio» |
        | una sesión de práctica de O1 |

    @MATE-6.2 @extrapolacion
    Escenario: Un ejemplo resuelto del borrador no se muestra
      Cuando la persona estudia los ejemplos resueltos de O1
      Entonces no se le muestra E9

    @MATE-6.4 @extrapolacion
    Escenario: Un objetivo del borrador no cuenta para la ruta ni para la fase
      Dado que la persona está en la fase «novato» con O1 y O2 dominados
      Cuando O3 queda dominado
      Entonces la fase pasa de «novato» a «intermedio»
      Y O4 no figura entre los objetivos de la ruta

    @MATE-6.5 @extrapolacion
    Escenario: Una vez aprobado, el ítem entra en la práctica
      Cuando la persona aprueba I9
      Entonces I9 está en la cola de práctica de O1

  @MATE-7 @extrapolacion
  Regla: Lo aprobado conserva su fuente, y la fuente no adelanta la respuesta
    El fragmento puede contener la respuesta, y la práctica de recuperación consiste en recordar sin
    mirar (secciones 2.2 y 3). Que «Ver fuente» aparezca junto al feedback, después de responder, es
    decisión del autor.

    Antecedentes:
      Dado que contenido/ficticio.json tiene el ítem I7 de O1, aprobado con la fuente «apuntes.pdf», página 12, «La regla R1 también se aplica a los casos límite.»

    @MATE-7.1 @evidencia-2.2 @evidencia-3
    Escenario: Antes de responder no hay «Ver fuente»
      Cuando se le presenta I7 a la persona en una sesión de práctica
      Entonces no hay «Ver fuente» mientras no haya respondido

    @MATE-7.2 @extrapolacion
    Escenario: Después de responder, «Ver fuente» aparece junto al feedback
      Cuando se le presenta I7 a la persona en una sesión de práctica y responde
      Entonces ve el feedback de I7
      Y «Ver fuente» abre la hoja con el fragmento dentro del texto de la página 12 de «apuntes.pdf»

    @MATE-7.3 @extrapolacion
    Escenario: Un ítem escrito a mano, sin fuente, se practica sin «Ver fuente»
      Dado que contenido/ficticio.json tiene el ítem I1 de O1, escrito a mano y sin fuente
      Cuando se le presenta I1 a la persona en una sesión de práctica y responde
      Entonces ve el feedback de I1
      Pero no hay «Ver fuente»

  @MATE-8 @extrapolacion
  Regla: El inicio de sesión de Claude Code se lanza desde Ajustes y no deja ver credenciales
    El botón lanza el inicio de sesión en el PC y muestra en el móvil lo que pida: el enlace y, si
    hace falta, la casilla para el código. La aplicación solo dice si hay una sesión iniciada.

    @MATE-8.1 @extrapolacion
    Esquema del escenario: El móvil muestra lo que pide el inicio de sesión
      Dado que no hay ninguna sesión de Claude Code iniciada
      Y que el inicio de sesión del PC pide <lo que pide>
      Cuando la persona pulsa «Iniciar sesión en Claude Code» en Ajustes, desde el móvil
      Entonces el móvil muestra <lo que muestra>

      Ejemplos:
        | lo que pide                                                     | lo que muestra                                                  |
        | abrir el enlace «https://ejemplo.org/acceso»                    | el enlace «https://ejemplo.org/acceso»                          |
        | abrir el enlace «https://ejemplo.org/acceso» y escribir un código | el enlace «https://ejemplo.org/acceso» y una casilla para el código |

    @MATE-8.2 @extrapolacion
    Escenario: El código que se escribe en el móvil llega al inicio de sesión del PC
      Dado que el inicio de sesión del PC ha pedido un código
      Cuando la persona escribe «ABCD-1234» en la casilla del móvil y lo envía
      Entonces el inicio de sesión del PC recibe «ABCD-1234»
      Y Ajustes indica «Sesión iniciada» en cuanto el inicio de sesión termina

    @MATE-8.3 @extrapolacion
    Esquema del escenario: El inicio de sesión se corta a los 5 minutos
      Dado que no hay ninguna sesión de Claude Code iniciada
      Y que la persona ha pulsado «Iniciar sesión en Claude Code»
      Cuando pasan <tiempo> sin que el inicio de sesión termine
      Entonces <estado>

      Ejemplos:
        | tiempo                   | estado                                                                                   |
        | 4 minutos y 59 segundos  | el inicio de sesión sigue en marcha                                                      |
        | 5 minutos                | el inicio de sesión del PC se ha cortado y Ajustes indica «Sin sesión iniciada»          |

    @MATE-8.4 @extrapolacion
    Escenario: «Cancelar» corta el inicio de sesión
      Dado que no hay ninguna sesión de Claude Code iniciada
      Y que el inicio de sesión está en marcha
      Cuando la persona pulsa «Cancelar»
      Entonces el inicio de sesión del PC se ha cortado
      Y Ajustes indica «Sin sesión iniciada»

    @MATE-8.5 @extrapolacion
    Esquema del escenario: Ajustes solo dice si hay una sesión iniciada
      Dado que <situación>
      Cuando la persona abre Ajustes
      Entonces Ajustes indica «<texto>»
      Pero no muestra la cuenta ni ningún token

      Ejemplos:
        | situación                                                                   | texto               |
        | hay una sesión de Claude Code iniciada con la cuenta «persona@ejemplo.org»  | Sesión iniciada     |
        | no hay ninguna sesión de Claude Code iniciada                               | Sin sesión iniciada |

    @MATE-8.6 @extrapolacion
    Escenario: El código que escribe la persona no queda guardado ni registrado
      Cuando la persona inicia sesión en Claude Code con el código «ABCD-1234»
      Entonces «ABCD-1234» no aparece en ningún fichero que escriba la aplicación
      Y no aparece en lo que el servidor escribe en la consola

    @MATE-8.7 @extrapolacion
    Escenario: Lo que escribe el inicio de sesión, aparte del enlace, no llega al móvil
      Dado que el inicio de sesión del PC escribe en su salida el enlace «https://ejemplo.org/acceso» y el token «sk-prueba-0000»
      Cuando la persona pulsa «Iniciar sesión en Claude Code» en Ajustes, desde el móvil
      Entonces el móvil muestra el enlace «https://ejemplo.org/acceso»
      Pero no muestra «sk-prueba-0000»
      Y «sk-prueba-0000» no aparece en ningún fichero que escriba la aplicación ni en lo que el servidor escribe en la consola

  @MATE-9 @evidencia-2.5 @evidencia-3 @evidencia-4 @evidencia-5 @extrapolacion
  Regla: Lo aprobado de un dominio se descarga para leerlo y para Anki, después del diagnóstico
    La persona puede sacar de la aplicación lo que aprobó de un dominio de dos formas: un documento
    para leer o imprimir, que el navegador guarda como PDF y que la persona puede usar también como
    fuente de NotebookLM, y un fichero de texto con campos separados por tabuladores, que Anki
    importa como tarjetas. El informe no trata NotebookLM ni Anki, ni el formato de estos ficheros:
    que el documento vaya en PDF y el fichero de Anki en texto, y no como un paquete, es decisión del
    autor.

    Solo sale lo aprobado: el borrador puede llevar errores y la persona no lo ha revisado (MATE-6).
    Tampoco salen los ítems reservados, que el diagnóstico y la práctica nunca presentan y que la
    prueba de transferencia presenta una sola vez (MAST-8), para que se midan con casos nuevos no
    vistos (sección 4, definición operativa): verlos antes estropearía la medida. Es decisión del
    autor.

    El documento va por objetivo, como las sesiones: la instrucción con su diagrama, los ejemplos
    resueltos y las preguntas sin su respuesta, después las tareas y, al final, todas las respuestas,
    con sus explicaciones y las rúbricas de las tareas, como un solucionario. Una tarea no cuelga de
    ningún objetivo, así que las tareas van en una sección aparte, después del último objetivo y
    antes del solucionario, en el orden del contenido.

    Releer da sensación de dominio sin dominio y recordar sin mirar es lo que funciona (secciones 2.5,
    3 y 5), así que el papel tiene que servir para ponerse a prueba y no solo para releer; la
    respuesta debajo de cada pregunta invita a releer. Que el documento siga ese orden y que sea un
    solucionario es decisión del autor. Que la rúbrica de una tarea vaya también al final es una
    analogía del autor con la respuesta de una pregunta: el informe solo menciona las rúbricas como
    instrumento de evaluación con jueces ciegos (sección 4), no como material de estudio. El diagrama junto a su texto viene de la codificación dual (sección 3,
    «Prometedor», sin metaanálisis verificado); que se vea como imagen es una decisión técnica del
    autor. Cada pieza dice el documento y la página de su fuente (o el apartado o la diapositiva, como
    en la fuente que guarda el contenido), sin el fragmento, para no inflarlo.

    En Anki, las tarjetas son preguntas con su respuesta, que es el formato de recordar sin mirar
    (sección 3: «flashcards»). El informe recomienda un SRS para los hechos (secciones 3 y 4) y no dice
    nada de los problemas; llevar a Anki una tarjeta por cada pregunta, sea de tipo «hecho» o
    «problema», con una etiqueta del dominio y el objetivo, es decisión del autor. Los ejemplos
    resueltos y las tareas no son pregunta y respuesta, y no entran.

    El feedback correctivo tras un intento de recordar mejora el resultado (secciones 2.2 y 3). Que el
    reverso y el solucionario lleven, además de la respuesta, todas las respuestas aceptadas de la
    pregunta y su feedback, como la persona los ve al corregirse en la práctica (RECU-2.1), y que la
    tarjeta no lleve la fuente, es decisión del autor.

    Antes de terminar el diagnóstico del dominio no se descarga nada: si la persona leyera antes las
    preguntas y sus respuestas, el diagnóstico la daría por dominada de lo que solo ha leído y se
    saltaría la instrucción y los ejemplos (el diagnóstico mide con pruebas, secciones 2.5 y 4).
    Es decisión del autor. Pasado el diagnóstico, el documento y las tarjetas llevan todo lo aprobado
    y no reservado, también los ítems del diagnóstico: quitárselos dejaría el documento incompleto. El
    autor acepta que leer las respuestas después pueda dar sensación de dominio sin dominio y que la
    precisión sin ayuda y la retención de esos ítems reflejen en parte lo leído.

    Antecedentes:
      Dado que la persona ha terminado el diagnóstico del dominio «ficticio»
      Y que contenido/ficticio.json tiene aprobados los objetivos O1 y O2, en ese orden
      Y que O1 tiene la instrucción «Aplica R1 a los casos límite.» con un diagrama, el ejemplo resuelto E1 con un diagrama, el ítem I1 y el ítem I2
      Y que O2 tiene la instrucción «Aplica R2 a los casos nuevos.», el ejemplo resuelto E2 y el ítem I3
      Y que I1 tiene el enunciado «¿Cuál cumple la regla R1?», las opciones «a», «b» y «c» y la correcta «b»
      Y que I2 tiene el enunciado «¿Qué regla se aplica a una razón constante?» y las respuestas aceptadas «regla de tres» y «proporción»
      Y que I3 tiene el enunciado «¿Cuánto vale la gravedad en la Tierra?» y la respuesta numérica «9,81 m/s²»
      Y que el feedback de I1 es «Porque b cumple la regla R1.», el de I2 «Una razón constante es una proporción.» y el de I3 «Es el valor medio en la superficie.»
      Y que contenido/ficticio.json tiene las tareas T1 y T2, cada una con su rúbrica

    @MATE-9.1 @evidencia-3 @extrapolacion
    Escenario: El documento lleva, por objetivo, la instrucción, los ejemplos resueltos y las preguntas
      Cuando la persona descarga «ficticio» para leer
      Entonces el documento tiene, en este orden: la instrucción de O1, el ejemplo resuelto E1 y los enunciados de I1 e I2
      Y después la instrucción de O2, el ejemplo resuelto E2 y el enunciado de I3
      Y I1 aparece con sus opciones «a», «b» y «c», sin señalar cuál es la correcta

    @MATE-9.2 @evidencia-2.5 @evidencia-3 @evidencia-5 @extrapolacion
    Escenario: Las respuestas y las rúbricas van al final, no junto a su pregunta
      Cuando la persona descarga «ficticio» para leer
      Entonces ninguna pregunta lleva su respuesta junto a ella
      Y el documento termina con las respuestas de I1, I2 e I3 y las rúbricas de T1 y T2
      Y la respuesta de cada pregunta lleva el mismo número que la pregunta

    @MATE-9.3 @extrapolacion
    Escenario: Una tarea va con su enunciado y sin su rúbrica
      Cuando la persona descarga «ficticio» para leer
      Entonces el documento tiene, después del último objetivo, O2, y antes de las respuestas, una sección de tareas con T1 y T2, en el orden del contenido, cada una con su enunciado
      Y las rúbricas de T1 y T2 no están junto a su tarea, sino al final con las respuestas

    @MATE-9.4 @evidencia-3 @extrapolacion
    Escenario: El diagrama del documento es una imagen junto a su texto
      Cuando la persona descarga «ficticio» para leer
      Entonces la instrucción de O1 y el ejemplo resuelto E1 aparecen cada uno junto a su diagrama
      Y cada diagrama se ve como imagen, no como el texto del SVG

    @MATE-9.5 @extrapolacion
    Esquema del escenario: Cada pieza dice el documento y la página de su fuente, sin el fragmento
      Dado que <pieza> cita «apuntes.pdf», página 12, «La regla R1 también se aplica a los casos límite.»
      Cuando la persona descarga «ficticio» para leer
      Entonces <pieza> dice que su fuente es «apuntes.pdf», página 12
      Pero el documento no contiene «La regla R1 también se aplica a los casos límite.»

      Ejemplos:
        | pieza                     |
        | la instrucción de O1      |
        | el ejemplo resuelto E1    |
        | el ítem I1                |
        | la tarea T1               |

    @MATE-9.6 @extrapolacion
    Escenario: Una pieza escrita a mano, sin fuente, no dice ninguna
      Dado que I2 está escrito a mano y no tiene fuente
      Cuando la persona descarga «ficticio» para leer
      Entonces el documento tiene I2 sin ninguna fuente

    @MATE-9.7 @evidencia-3 @extrapolacion
    Esquema del escenario: Cada tarjeta de Anki es una pregunta, con su respuesta detrás y una etiqueta
      Cuando la persona descarga «ficticio» para Anki
      Entonces el fichero tiene 3 tarjetas, una por pregunta
      Y la tarjeta de <ítem> lleva delante <delante>, detrás, entre otras cosas, <detrás> y una etiqueta que dice el dominio «ficticio» y el objetivo «<objetivo>»

      Ejemplos:
        | ítem | delante                                                              | detrás         | objetivo |
        | I1   | «¿Cuál cumple la regla R1?» y las opciones «a», «b» y «c»            | «b»            | O1       |
        | I3   | «¿Cuánto vale la gravedad en la Tierra?», sin opciones               | «9,81 m/s²»    | O2       |

    @MATE-9.8 @extrapolacion
    Escenario: Ni los ejemplos resueltos ni las tareas ni las instrucciones son tarjetas
      Cuando la persona descarga «ficticio» para Anki
      Entonces el fichero no tiene ninguna tarjeta de E1, de E2, de T1 ni de T2
      Y no tiene ninguna tarjeta con la instrucción de O1 ni la de O2

    @MATE-9.9 @extrapolacion
    Escenario: Un enunciado con un tabulador o un salto de línea sigue siendo una sola tarjeta
      Dado que el enunciado de I1 tiene un tabulador y un salto de línea
      Cuando la persona descarga «ficticio» para Anki
      Entonces el fichero sigue teniendo 3 tarjetas
      Y la tarjeta de I1 tiene el enunciado completo delante, y su respuesta y su etiqueta en sus campos

    @MATE-9.10 @extrapolacion
    Esquema del escenario: Lo que está en el borrador no se descarga
      Dado que contenido/borradores/ficticio.json tiene, sin aprobar, el objetivo O4, el ejemplo resuelto E9 de O1, la tarea T9 y el ítem I9 de O1
      Cuando la persona descarga «ficticio» <forma>
      Entonces lo descargado no tiene O4, E9, T9 ni I9

      Ejemplos:
        | forma     |
        | para leer |
        | para Anki |

    @MATE-9.11 @evidencia-4 @extrapolacion
    Esquema del escenario: Un ítem reservado no se descarga, ni su respuesta
      Dado que contenido/ficticio.json tiene también el ítem I4 de O1, aprobado y reservado
      Cuando la persona descarga «ficticio» <forma>
      Entonces lo descargado no tiene I4 ni su respuesta

      Ejemplos:
        | forma     |
        | para leer |
        | para Anki |

    @MATE-9.12 @extrapolacion
    Esquema del escenario: Un ítem del diagnóstico también se descarga
      Dado que I1 está marcado para el diagnóstico
      Cuando la persona descarga «ficticio» <forma>
      Entonces lo descargado tiene I1

      Ejemplos:
        | forma     |
        | para leer |
        | para Anki |

    @MATE-9.13 @evidencia-2.5 @evidencia-4 @extrapolacion
    Esquema del escenario: Antes de terminar el diagnóstico no se descarga nada
      Dado que la persona <situación> el diagnóstico del dominio «ficticio»
      Cuando intenta descargar «ficticio» <forma>
      Entonces no obtiene nada
      Y la aplicación le dice «Se puede descargar después del diagnóstico»

      Ejemplos:
        | situación       | forma     |
        | no ha empezado  | para leer |
        | no ha empezado  | para Anki |
        | no ha terminado | para leer |
        | no ha terminado | para Anki |

    @MATE-9.14 @extrapolacion
    Escenario: Al terminar el diagnóstico ya se puede descargar de las dos formas
      Dado que la persona no ha terminado el diagnóstico del dominio «ficticio»
      Cuando la persona termina el diagnóstico del dominio «ficticio»
      Entonces puede descargar «ficticio» para leer
      Y puede descargar «ficticio» para Anki

    @MATE-9.15 @evidencia-3 @extrapolacion
    Esquema del escenario: Cada respuesta del solucionario lleva todas las aceptadas y el feedback
      Cuando la persona descarga «ficticio» para leer
      Entonces en el solucionario, la respuesta de <ítem> es <respuesta>
      Y lleva el feedback «<feedback>»

      Ejemplos:
        | ítem | respuesta                          | feedback                                    |
        | I1   | «b»                                | Porque b cumple la regla R1.                |
        | I2   | «regla de tres» y «proporción»     | Una razón constante es una proporción.      |
        | I3   | «9,81 m/s²»                        | Es el valor medio en la superficie.         |

    @MATE-9.16 @evidencia-3 @extrapolacion
    Esquema del escenario: El reverso de cada tarjeta lleva todas las respuestas aceptadas y el feedback
      Cuando la persona descarga «ficticio» para Anki
      Entonces detrás de la tarjeta de <ítem> están <respuesta>
      Y el feedback «<feedback>»

      Ejemplos:
        | ítem | respuesta                          | feedback                                    |
        | I1   | «b»                                | Porque b cumple la regla R1.                |
        | I2   | «regla de tres» y «proporción»     | Una razón constante es una proporción.      |
        | I3   | «9,81 m/s²»                        | Es el valor medio en la superficie.         |

    @MATE-9.17 @extrapolacion
    Escenario: La tarjeta de Anki no lleva la fuente
      Dado que I1 cita «apuntes.pdf», página 12, «La regla R1 también se aplica a los casos límite.»
      Cuando la persona descarga «ficticio» para Anki
      Entonces la tarjeta de I1 no dice «apuntes.pdf» ni la página 12

  @MATE-10 @extrapolacion
  Regla: Cada objetivo lleva un nombre corto y un icono del catálogo, que propone la IA y revisa la persona
    El informe no trata de cómo se nombra un objetivo en la interfaz: todo lo de aquí es decisión del
    dueño (07-12-2026, `docs/tickets/specs-icono-objetivo.md`) y extrapolación del autor. Un id como
    «O1» no le dice nada a la persona, así que cada objetivo lleva un `nombre` corto y un `icono` de
    su tema, que las pantallas enseñan en vez del id (PANT-11 y PANT-14). El nombre tiene como mucho
    los caracteres que fija config/parametros/longitud_maxima_nombre_objetivo.json, contados sin los
    espacios del principio y del final. El icono es el id de uno del catálogo fijo de la aplicación
    (config/parametros/catalogo_iconos_objetivo.json), que la aplicación dibuja con su estilo: la IA
    no dibuja iconos, elige uno del catálogo, y la petición le pasa el catálogo con el ámbito y el tema
    de cada icono. Un icono que no es un id del catálogo, también un SVG, no vale. El catálogo está
    ordenado por ámbitos (matemáticas, biología, derecho… y uno de respaldo, «Tema general»).

    La IA propone el nombre y el icono al redactar un objetivo (O2 de config/peticion-ia.md), y la
    persona los ve, los corrige y los aprueba con el objetivo, como el resto de la pieza (MATE-4).

    Con el icono, la IA sugiere otros 11 del catálogo (`iconos_sugeridos`), casi siempre de su ámbito.
    Al revisar un objetivo, la persona ve una rejilla con 12 iconos, el elegido primero y después los
    sugeridos en su orden, y un botón «Ver todos» que abre el catálogo entero, por ámbitos, con el
    nombre de cada ámbito. Un sugerido que no es un id del catálogo, que se repite o que es el elegido
    se quita sin apartar la pieza: es una ayuda para elegir, no una parte del objetivo. Si quedan menos
    de 11, la aplicación completa la lista con los demás iconos del ámbito del elegido y después con
    los del resto del catálogo, en su orden; si son más, se queda con los 11 primeros. Los sugeridos
    solo sirven para la revisión y no pasan al contenido aprobado. Sin una propuesta de la IA no hay
    sugeridos, y la revisión enseña el catálogo entero.

    Un objetivo ya aprobado que no los tiene, como uno escrito a mano o uno aprobado antes de esta
    regla, se completa solo. La próxima vez que la persona abre una pantalla del dominio, la
    aplicación pide a la IA solo el nombre y el icono de esos objetivos (O3 de config/peticion-ia.md),
    con la instrucción de cada uno y sin ningún documento. No pide los de un objetivo que ya tiene una
    propuesta pendiente o una petición en curso. La propuesta va a contenido/borradores/<dominio>.json
    y a la revisión «Nombres e iconos», aparte de las piezas: allí la persona ve todos los propuestos,
    cambia los que quiera y los aprueba de una vez. Ahí no entra nada en la práctica, así que no es una
    pieza que haya que aprobar una a una (MATE-5). Mientras no los aprueba, las pantallas enseñan la
    propuesta de la IA o, si la persona la ha cambiado, la suya. Una propuesta con un nombre o un icono
    que no valen se aparta, y ese objetivo se vuelve a pedir la próxima vez. Sin IA configurada no se
    pide nada: la persona puede escribirlos ella en la misma revisión.

    Antecedentes:
      Dado que la longitud máxima configurada del nombre de un objetivo es de 30 caracteres
      Y que el catálogo de iconos configurado tiene estos ámbitos, en este orden:
        | ámbito       | iconos                                                                              |
        | Matemáticas  | limites, derivadas, cadena, integrales, funciones, matrices, vectores, probabilidad |
        | Biología     | celula, adn, evolucion, ecosistema                                                  |
        | Tema general | tema-general                                                                        |

    @MATE-10.1 @extrapolacion
    Esquema del escenario: Un objetivo redactado entra en el borrador con su nombre y su icono
      Cuando la IA configurada entrega un borrador con un objetivo con el nombre <nombre> y el icono «derivadas»
      Entonces contenido/borradores/ficticio.json tiene ese objetivo con el nombre «<guardado>» y el icono «derivadas»
      Y la aplicación no indica que haya apartado ninguna pieza

      Ejemplos:
        | nombre                            | guardado                        |
        | «Derivadas»                       | Derivadas                       |
        | «Optimización y puntos críticos»  | Optimización y puntos críticos  |
        | «  Derivadas  »                   | Derivadas                       |

    @MATE-10.2 @extrapolacion
    Esquema del escenario: Un objetivo con un nombre o un icono que no valen no entra en el borrador
      Cuando la IA configurada entrega un borrador con un ítem de O1 completo y <objetivo>
      Entonces contenido/borradores/ficticio.json tiene ese ítem de O1 y ninguna otra pieza
      Y la aplicación indica que ha apartado 1 pieza porque <motivo>

      Ejemplos:
        | objetivo                                                  | motivo                            |
        | un objetivo sin nombre                                    | le falta el nombre                |
        | un objetivo con el nombre «   »                           | le falta el nombre                |
        | un objetivo con un nombre de 31 caracteres                | su nombre pasa de 30 caracteres   |
        | un objetivo sin icono                                     | le falta el icono                 |
        | un objetivo con el icono «cohete»                         | su icono no está en el catálogo   |
        | un objetivo con un icono que es un SVG                    | su icono no está en el catálogo   |

    @MATE-10.3 @extrapolacion
    Escenario: La petición de un borrador lleva el catálogo de iconos con el tema de cada uno
      Cuando la persona pide un borrador a partir de «apuntes.pdf»
      Entonces la petición a la IA lleva el catálogo de iconos configurado, con el id y el tema de cada icono

    @MATE-10.4 @extrapolacion
    Escenario: Al revisar un objetivo del borrador, su nombre y su icono se ven y se corrigen
      Dado que contenido/borradores/ficticio.json tiene el objetivo O4, pendiente, con el nombre «Derivadas» y el icono «derivadas»
      Cuando la persona abre la revisión del material de «ficticio»
      Entonces ve O4 con el nombre «Derivadas» y el icono «derivadas»
      Cuando la persona cambia el nombre de O4 a «Reglas de derivación» y el icono a «tema-general», y guarda la corrección
      Entonces O4 sigue pendiente en contenido/borradores/ficticio.json, con el nombre «Reglas de derivación» y el icono «tema-general»

    @MATE-10.5 @extrapolacion
    Esquema del escenario: Una corrección con un nombre o un icono que no valen no se guarda
      Dado que contenido/borradores/ficticio.json tiene el objetivo O4, pendiente, con el nombre «Derivadas» y el icono «derivadas»
      Cuando la persona <cambio> y guarda la corrección
      Entonces la aplicación no guarda la corrección e indica que <motivo>
      Y O4 sigue en contenido/borradores/ficticio.json sin cambios

      Ejemplos:
        | cambio                                          | motivo                            |
        | borra el nombre de O4                           | falta el nombre                   |
        | cambia el nombre de O4 por uno de 31 caracteres | el nombre pasa de 30 caracteres   |

    @MATE-10.6 @extrapolacion
    Escenario: Al aprobar un objetivo, su nombre y su icono pasan con él al contenido aprobado
      Dado que contenido/borradores/ficticio.json tiene el objetivo O4, pendiente, con el nombre «Derivadas» y el icono «derivadas»
      Y que O4 tiene en el borrador los iconos sugeridos «limites» y «cadena»
      Cuando la persona aprueba O4
      Entonces contenido/ficticio.json tiene O4 con el nombre «Derivadas» y el icono «derivadas»
      Y O4 no tiene iconos sugeridos en contenido/ficticio.json

    @MATE-10.7 @extrapolacion
    Esquema del escenario: Al abrir una pantalla del dominio se piden el nombre y el icono de los objetivos aprobados que no los tienen
      Dado que contenido/ficticio.json tiene O1 con el nombre «Límites» y el icono «limites», y O2 y O3 sin nombre ni icono
      Cuando la persona abre <pantalla>
      Entonces la aplicación pide a la IA configurada el nombre y el icono de O2 y O3, y de ningún otro objetivo
      Y la petición lleva la instrucción de O2 y la de O3, y el catálogo de iconos configurado
      Y la petición no lleva ningún documento del material

      Ejemplos:
        | pantalla                                     |
        | la pantalla «Progreso» del dominio «ficticio» |
        | la pantalla «Material»                       |
        | una sesión de práctica de «ficticio»         |

    @MATE-10.8 @extrapolacion
    Esquema del escenario: No se vuelven a pedir el nombre y el icono de un objetivo que ya tiene propuesta o petición
      Dado que contenido/ficticio.json tiene O2 sin nombre ni icono
      Y que <situación>
      Cuando la persona abre la pantalla «Progreso» del dominio «ficticio»
      Entonces la aplicación no pide a la IA el nombre ni el icono de O2

      Ejemplos:
        | situación                                                                                    |
        | contenido/borradores/ficticio.json tiene una propuesta de nombre y de icono de O2, pendiente |
        | la aplicación ya ha pedido a la IA el nombre y el icono de O2 y aún no tiene la respuesta     |

    @MATE-10.9 @extrapolacion
    Escenario: La propuesta para un objetivo aprobado va al borrador y Material avisa de ella
      Dado que contenido/ficticio.json tiene O2 sin nombre ni icono
      Cuando la IA configurada propone para O2 el nombre «Derivadas» y el icono «derivadas»
      Entonces contenido/borradores/ficticio.json tiene una propuesta de nombre y de icono de O2, con el nombre «Derivadas» y el icono «derivadas»
      Y contenido/ficticio.json no cambia
      Y la pantalla «Material» enseña «Nombres e iconos de los objetivos» con la marca «Por revisar»

    @MATE-10.10 @extrapolacion
    Esquema del escenario: Una propuesta con un nombre o un icono que no valen se aparta, y el objetivo se vuelve a pedir
      Dado que contenido/ficticio.json tiene O2 sin nombre ni icono
      Cuando la IA configurada propone para O2 <propuesta>
      Entonces contenido/borradores/ficticio.json no tiene ninguna propuesta de nombre y de icono de O2
      Y la aplicación indica que ha apartado la propuesta de O2 porque <motivo>
      Cuando la persona vuelve a abrir la pantalla «Progreso» del dominio «ficticio»
      Entonces la aplicación pide a la IA configurada el nombre y el icono de O2

      Ejemplos:
        | propuesta                                         | motivo                            |
        | un nombre de 31 caracteres y el icono «derivadas» | su nombre pasa de 30 caracteres   |
        | el nombre «Derivadas» y el icono «cohete»         | su icono no está en el catálogo   |

    @MATE-10.11 @extrapolacion
    Escenario: La revisión «Nombres e iconos» enseña cada propuesta con la marca «Propuesto por la IA»
      Dado que contenido/borradores/ficticio.json tiene una propuesta de nombre y de icono de O2, con el nombre «Derivadas» y el icono «derivadas», y otra de O3, con el nombre «Regla de la cadena» y el icono «cadena»
      Cuando la persona abre la revisión «Nombres e iconos» de «ficticio»
      Entonces ve O2 con el nombre «Derivadas», el icono «derivadas» y la marca «Propuesto por la IA»
      Y ve O3 con el nombre «Regla de la cadena», el icono «cadena» y la marca «Propuesto por la IA»
      Y la revisión no enseña «O2» ni «O3»

    @MATE-10.12 @extrapolacion
    Esquema del escenario: Mientras no se aprueba, «Progreso» enseña la propuesta de la IA o el cambio de la persona
      Dado que contenido/borradores/ficticio.json tiene una propuesta de nombre y de icono de O2, con el nombre «Derivadas» y el icono «derivadas»
      Y que la persona <cambio>
      Cuando la persona abre la pantalla «Progreso» del dominio «ficticio»
      Entonces la parada y la fila de O2 llevan el nombre «<nombre>» y el icono «<icono>»

      Ejemplos:
        | cambio                                                                                   | nombre               | icono        |
        | no ha cambiado la propuesta                                                              | Derivadas            | derivadas    |
        | ha cambiado en «Nombres e iconos» el nombre de O2 a «Reglas de derivación» y lo ha guardado | Reglas de derivación | derivadas    |
        | ha cambiado en «Nombres e iconos» el icono de O2 a «tema-general» y lo ha guardado        | Derivadas            | tema-general |

    @MATE-10.13 @extrapolacion
    Escenario: Aprobar los nombres y los iconos los pasa al contenido aprobado, sin tocar el resto del objetivo
      Dado que contenido/borradores/ficticio.json tiene una propuesta de nombre y de icono de O2, con el nombre «Derivadas» y el icono «derivadas», y otra de O3, con el nombre «Regla de la cadena» y el icono «cadena»
      Cuando la persona pulsa «Aprobar los nombres y los iconos» en la revisión «Nombres e iconos» de «ficticio»
      Entonces contenido/ficticio.json tiene O2 con el nombre «Derivadas» y el icono «derivadas», y O3 con el nombre «Regla de la cadena» y el icono «cadena»
      Y la instrucción, los ejemplos resueltos y los ítems de O2 y de O3 no cambian
      Y O2 y O3 no tienen iconos sugeridos en contenido/ficticio.json
      Y contenido/borradores/ficticio.json no tiene ninguna propuesta de nombre y de icono
      Y la pantalla «Material» ya no enseña «Nombres e iconos de los objetivos»

    @MATE-10.14 @extrapolacion
    Escenario: Sin una IA configurada no se pide nada, y la persona escribe el nombre y el icono en la revisión
      Dado que no hay ninguna IA configurada
      Y que contenido/ficticio.json tiene O2 sin nombre ni icono
      Y que la instrucción de O2 es «Deriva polinomios.»
      Cuando la persona abre la pantalla «Progreso» del dominio «ficticio»
      Entonces la aplicación no pide nada a ninguna IA
      Cuando la persona abre la revisión «Nombres e iconos» de «ficticio»
      Entonces ve para «Deriva polinomios.» el catálogo entero, por ámbitos, en vez de 12 iconos sugeridos
      Cuando la persona escribe para O2 el nombre «Derivadas» y el icono «derivadas» en la revisión «Nombres e iconos» de «ficticio»
      Y pulsa «Aprobar los nombres y los iconos»
      Entonces contenido/ficticio.json tiene O2 con el nombre «Derivadas» y el icono «derivadas»

    @MATE-10.15 @extrapolacion
    Escenario: Los iconos sugeridos por la IA entran en el borrador con el objetivo, en su orden
      Cuando la IA configurada entrega un borrador con un objetivo con el nombre «Derivadas», el icono «derivadas» y los iconos sugeridos «cadena», «limites», «integrales», «funciones», «matrices», «vectores», «probabilidad», «celula», «adn», «evolucion» y «ecosistema»
      Entonces contenido/borradores/ficticio.json tiene ese objetivo con el icono «derivadas» y los iconos sugeridos «cadena», «limites», «integrales», «funciones», «matrices», «vectores», «probabilidad», «celula», «adn», «evolucion» y «ecosistema», en ese orden
      Y la aplicación no indica que haya apartado ninguna pieza

    @MATE-10.16 @extrapolacion
    Esquema del escenario: Los sugeridos que no valen se quitan, y la lista se completa con el ámbito del elegido y después con el resto del catálogo
      Cuando la IA configurada entrega un borrador con un objetivo con el nombre «Derivadas», el icono «derivadas» y <sugeridos>
      Entonces contenido/borradores/ficticio.json tiene ese objetivo con el icono «derivadas» y los iconos sugeridos <guardados>, en ese orden
      Y la aplicación no indica que haya apartado ninguna pieza

      Ejemplos:
        | sugeridos                                                                                                                                                                | guardados                                                                                                                                |
        | ningún icono sugerido                                                                                                                                                    | «limites», «cadena», «integrales», «funciones», «matrices», «vectores», «probabilidad», «celula», «adn», «evolucion» y «ecosistema»      |
        | los iconos sugeridos «cadena», «cohete» y «limites»                                                                                                                      | «cadena», «limites», «integrales», «funciones», «matrices», «vectores», «probabilidad», «celula», «adn», «evolucion» y «ecosistema»      |
        | los iconos sugeridos «celula», «celula» y «derivadas»                                                                                                                    | «celula», «limites», «cadena», «integrales», «funciones», «matrices», «vectores», «probabilidad», «adn», «evolucion» y «ecosistema»      |
        | los iconos sugeridos «tema-general», «ecosistema», «evolucion», «adn», «celula», «probabilidad», «vectores», «matrices», «funciones», «integrales», «cadena» y «limites» | «tema-general», «ecosistema», «evolucion», «adn», «celula», «probabilidad», «vectores», «matrices», «funciones», «integrales» y «cadena» |

    @MATE-10.17 @extrapolacion
    Esquema del escenario: Al revisar un objetivo, la rejilla enseña el icono elegido y sus 11 sugeridos, y el botón «Ver todos»
      Dado que <origen>, con el nombre «Derivadas», el icono «derivadas» y los iconos sugeridos «cadena», «limites», «integrales», «funciones», «matrices», «vectores», «probabilidad», «celula», «adn», «evolucion» y «ecosistema»
      Cuando la persona abre <revisión>
      Entonces la rejilla de iconos de «Derivadas» enseña 12 iconos: «derivadas», marcado como elegido, y después «cadena», «limites», «integrales», «funciones», «matrices», «vectores», «probabilidad», «celula», «adn», «evolucion» y «ecosistema»
      Y debajo de la rejilla está el botón «Ver todos»

      Ejemplos:
        | origen                                                                            | revisión                                     |
        | contenido/borradores/ficticio.json tiene el objetivo O2, pendiente                | la revisión del material de «ficticio»       |
        | contenido/borradores/ficticio.json tiene una propuesta de nombre y de icono de O2 | la revisión «Nombres e iconos» de «ficticio» |

    @MATE-10.18 @extrapolacion
    Escenario: «Ver todos» abre el catálogo entero, ordenado por ámbitos y con el nombre de cada uno
      Dado que contenido/borradores/ficticio.json tiene una propuesta de nombre y de icono de O2, con el nombre «Derivadas» y el icono «derivadas»
      Cuando la persona pulsa «Ver todos» en la rejilla de «Derivadas» de la revisión «Nombres e iconos» de «ficticio»
      Entonces ve los ámbitos «Matemáticas», «Biología» y «Tema general», en ese orden, cada uno con su nombre escrito
      Y cada ámbito enseña sus iconos en el orden del catálogo configurado, con «derivadas» marcado como elegido

    @MATE-10.19 @extrapolacion
    Escenario: Un icono escogido en «Ver todos» pasa a ser el icono del objetivo
      Dado que contenido/borradores/ficticio.json tiene el objetivo O4, pendiente, con el nombre «Derivadas» y el icono «derivadas»
      Cuando la persona pulsa «Ver todos» en la rejilla de «Derivadas» de la revisión del material de «ficticio»
      Y escoge «celula» y guarda la corrección
      Entonces O4 sigue pendiente en contenido/borradores/ficticio.json, con el nombre «Derivadas» y el icono «celula»

    @MATE-10.20 @extrapolacion
    Escenario: La propuesta para un objetivo aprobado también lleva sus iconos sugeridos
      Dado que contenido/ficticio.json tiene O2 sin nombre ni icono
      Cuando la IA configurada propone para O2 el nombre «Derivadas», el icono «derivadas» y los iconos sugeridos «cadena» y «cohete»
      Entonces contenido/borradores/ficticio.json tiene una propuesta de nombre y de icono de O2, con el icono «derivadas» y los iconos sugeridos «cadena», «limites», «integrales», «funciones», «matrices», «vectores», «probabilidad», «celula», «adn», «evolucion» y «ecosistema», en ese orden
      Y la aplicación no indica que haya apartado la propuesta de O2
