# language: es
@TARE @evidencia-4 @evidencia-1
Característica: Tareas representativas y exámenes de nivel
  La pericia es un rendimiento superior y reproducible en tareas representativas del dominio, no un
  título (sección 1). En la Fase 3 se practica con tareas representativas cada vez más difíciles y
  feedback de expertos (sección 4; práctica deliberada, sección 2.2). La sección 4 da una definición
  operativa de nivel experto: tareas evaluadas a ciegas, en o por encima del percentil 80–90 de
  profesionales acreditados, en dos evaluaciones separadas al menos 3 meses y con casos no vistos.
  Esos umbrales son una convención propuesta, no un estándar validado.

  Las tareas y el examen final no se hacen en la web del PC, que no deja practicar (PANT-1.3).

  La aplicación es autónoma (decisión del dueño, 06-12-2026): no hay evaluador externo ni se
  registran sus notas, como hacían TARE-2 y TARE-3 hasta esa fecha. La aplicación hace de evaluador
  con el «Examen final»: lo escribe la IA (TARE-2), el nivel experto lo dan dos exámenes aprobados
  con un acierto del 85 % o más, separados al menos 3 meses y con preguntas que la persona no ha
  visto (TARE-3), la IA corrige las preguntas abiertas (TARE-4) y un examen suspendido devuelve a la
  práctica los objetivos fallados (TARE-5). El 85 % ocupa el lugar del percentil, que pide una
  muestra de profesionales que la aplicación no tiene. El 85 % y los 3 meses son extrapolación del
  autor, y que la batería del informe sea un examen que escribe y corrige la IA es decisión del
  dueño. El nivel experto de la aplicación no es un título, y la aplicación lo dice al darlo (PANT-9).

  La aplicación no mide la dificultad de las tareas: las presenta en el orden del contenido, que el
  autor escribe de menos a más difícil. Que ese orden sea el de dificultad creciente es lectura del
  autor de la «práctica con tareas representativas cada vez más difíciles» de la sección 4.

  Antecedentes:
    Dado el dominio de prueba «ficticio» con las tareas T1, T2, T3 y T4, en ese orden
    Y que la rúbrica de T1 tiene el criterio «Planteamiento» con estos niveles:
      | nivel | descriptor                           |
      | 0     | no identifica qué pide el problema   |
      | 1     | lo identifica, pero elige mal datos  |
      | 2     | lo identifica y elige bien los datos |

  @TARE-1 @evidencia-4 @evidencia-2.2 @extrapolacion
  Regla: En la fase avanzada se practica con tareas representativas
    La IA corrige el trabajo que la persona entrega en una tarea con el mismo método que las
    preguntas abiertas del examen final (TARE-4) y de la práctica (RECU-7): la tarea trae su rúbrica,
    una respuesta de referencia y un ejemplo de trabajo por nivel, escritos con ella. La IA corrige
    `correcciones_por_pregunta_abierta` (3) veces, cada vez por separado, y en cada criterio cuenta la
    nota del medio (la mediana). Si en algún criterio la nota más alta y la más baja se separan más
    de `diferencia_maxima_nota_dudosa` (1 nivel), ese criterio es «nota dudosa» y la persona no ve
    ningún nivel en él. La corrección es feedback sobre la tarea: la aplicación no la puntúa en
    conjunto ni la cuenta para el dominio, la ayuda ni la fase, que no dependen de las tareas. Hasta
    el 06-12-2026, TARE-1.3 enseñaba por criterio la nota que daba un evaluador externo; se quitó con
    la evaluación externa. Que la IA corrija las tareas, igual que las preguntas abiertas, es decisión
    del dueño (06-12-2026, `docs/tickets/specs-preguntas-abiertas.md`, decisión 2); que no cuenten
    para el dominio, porque las tareas no son ítems, lo aprobó el dueño (06-12-2026, decisión 5 del
    mismo ticket), sin evidencia propia. La evidencia del corrector
    es bajo-moderada y muy dependiente del dominio (`docs/investigacion-ia-generativa.md`, resumen,
    puntos 1 y 5; TARE-4), y las tareas representativas son el caso en que el informe da menos
    fiabilidad al corrector (sección 3). La IA sustituye aquí al feedback de expertos de la sección 4,
    sin evidencia de su efecto sobre el aprendizaje: de ahí las tres correcciones, la nota dudosa y el
    aviso de que la nota de la IA puede tener errores. Que las cifras de 3 y de 1 nivel basten es
    extrapolación del autor.

    @TARE-1.1 @evidencia-4 @extrapolacion
    Escenario: Las tareas se presentan en el orden del contenido, de menos a más difícil, con su rúbrica
      Dado que la persona está en la fase «avanzado_experto»
      Cuando pide una tarea de práctica
      Entonces se le presenta T1 con su enunciado y su rúbrica
      Y T1 queda marcada como practicada

    @TARE-1.2 @evidencia-4 @evidencia-2.5 @extrapolacion
    Escenario: La persona no puntúa su propia tarea: la corrige la IA
      Dado que la persona ha entregado su trabajo de la tarea T1
      Entonces la aplicación no le pide que puntúe su propio trabajo
      Y la IA corrige el trabajo de T1

    @TARE-1.4 @evidencia-4 @extrapolacion
    Escenario: Tras practicar las primeras tareas, la siguiente es la que sigue en el orden
      Dado que la persona está en la fase «avanzado_experto»
      Y que ha practicado T1 y T2
      Cuando pide una tarea de práctica
      Entonces se le presenta T3 con su enunciado y su rúbrica

    @TARE-1.5 @evidencia-4 @extrapolacion
    Escenario: Una tarea parte de un texto profesional y su enunciado lo nombra
      Dado que T3 parte del texto profesional «informe-2025.pdf»
      Cuando la persona pide la tarea T3
      Entonces se le presenta el texto profesional «informe-2025.pdf»
      Y el enunciado de T3 nombra «informe-2025.pdf»

    @TARE-1.6 @extrapolacion
    Escenario: Una tarea del borrador no se presenta como tarea de práctica
      Dado que contenido/borradores/ficticio.json tiene, sin aprobar, el objetivo O4, el ejemplo resuelto E9 de O1, la tarea T9 y el ítem I9 de O1
      Y que la persona está en la fase «avanzado_experto»
      Cuando pide tareas de práctica hasta que no quedan más
      Entonces ninguna de ellas es T9

    @TARE-1.7 @extrapolacion
    Esquema del escenario: La nota de un criterio de una tarea es la mediana de las tres correcciones
      Dado que la persona entregó su trabajo de la tarea T1
      Cuando la IA corrige T1 tres veces y da en «Planteamiento» los niveles <niveles>
      Entonces la nota de «Planteamiento» es <mediana>

      Ejemplos:
        | niveles | mediana |
        | 2, 2, 1 | 2       |
        | 1, 2, 1 | 1       |
        | 0, 1, 1 | 1       |

    @TARE-1.8 @extrapolacion
    Escenario: Si las tres notas de un criterio se separan más de un nivel, ese criterio es «nota dudosa»
      Dado que la persona entregó su trabajo de la tarea T1
      Cuando la IA corrige T1 tres veces y da en «Planteamiento» los niveles 0, 2 y 1
      Entonces «Planteamiento» es «nota dudosa»
      Y la persona ve «Nota dudosa» en «Planteamiento», sin ningún nivel

    @TARE-1.9 @extrapolacion
    Escenario: La corrección enseña cada criterio con su nivel y su justificación, la referencia y el aviso de que puede tener errores
      Dado que la mediana de «Planteamiento» en T1 es 1, con la justificación de la IA «Identifica qué pide el problema, pero elige mal los datos.»
      Y que la respuesta de referencia de T1 es «Se plantea la ecuación con los datos A y B.»
      Cuando la persona consulta la corrección de T1
      Entonces ve en «Planteamiento» el nivel «1», con el descriptor «lo identifica, pero elige mal datos»
      Y ve el descriptor del nivel más alto, «lo identifica y elige bien los datos»
      Y ve la justificación «Identifica qué pide el problema, pero elige mal los datos.»
      Y ve la respuesta de referencia «Se plantea la ecuación con los datos A y B.»
      Y ve el aviso «La nota de la IA puede tener errores.»

    @TARE-1.10 @extrapolacion
    Escenario: La corrección de una tarea no cuenta para el dominio, la ayuda ni la fase
      Dado que la persona entregó su trabajo de la tarea T1
      Cuando la IA corrige T1 tres veces y da en «Planteamiento» el nivel 0
      Entonces el dominio, la ayuda y la fase de la persona no cambian

  @TARE-2 @evidencia-4 @evidencia-2.2 @extrapolacion
  Regla: Al dominar todos los objetivos, la IA escribe un «Examen final» del nivel de unos exámenes de modelo
    El examen solo aparece cuando todos los objetivos del dominio están dominados: es un freno más,
    como el diagnóstico o no saltar un objetivo. Lo escribe la IA con lo que pide
    config/peticion-ia.md, «Examen final»: preguntas propias, del nivel de unos exámenes de modelo y
    sin copiarlas, que cubren todos los objetivos y mezclan preguntas cerradas y abiertas en la
    proporción de esos modelos. Los modelos son los exámenes que la persona subió como material, y
    la IA reconoce cuáles de sus documentos son exámenes. Si no hay ninguno, la IA busca en internet
    exámenes oficiales de grandes universidades. Coincidir en formato con el examen final mejora el
    efecto de la práctica (g = 0,531 frente a 0,399, sección 2.2). El informe respalda que la
    práctica coincida con el examen, no que el examen imite a otros: que imite a sus modelos es
    decisión del dueño.

    Nadie revisa las preguntas antes del examen: es una excepción a MATE-5 que eligió el dueño, porque
    aprobarlas una a una obligaría a la persona a verlas antes. A cambio, la aplicación comprueba lo
    que se puede comprobar sin leerlas (TARE-2.7 y TARE-3.3) y no presenta un examen que no lo cumpla.
    El número de preguntas abiertas no puede apartarse en más de una del que da la proporción de los
    modelos. El examen dura lo que sus modelos o, si no lo dicen, lo que propone la IA según el número
    de preguntas. El tiempo cuenta desde que la persona empieza, aunque salga de la aplicación, y al
    acabarse se entrega lo que haya. Todo lo de esta regla, salvo el efecto del formato, es decisión
    del dueño (06-12-2026, `docs/tickets/specs-examen-final.md`).

    Antecedentes:
      Dado que el dominio «ficticio» tiene además los objetivos O1, O2 y O3, en ese orden

    @TARE-2.1 @extrapolacion
    Escenario: Mientras quede un objetivo sin dominar, no hay examen final
      Dado que O1 y O2 están dominados y O3 no
      Cuando la persona abre el dominio «ficticio»
      Entonces la aplicación no le ofrece el «Examen final»
      Y le indica que el examen final aparece al dominar todos los objetivos

    @TARE-2.2 @extrapolacion
    Escenario: Al dominar todos los objetivos, la aplicación ofrece el «Examen final»
      Dado que O1, O2 y O3 están dominados
      Cuando la persona abre el dominio «ficticio»
      Entonces la aplicación le ofrece el «Examen final»

    @TARE-2.3 @evidencia-2.2 @extrapolacion
    Escenario: La IA toma de modelo los exámenes del material de la persona y los cita
      Dado que O1, O2 y O3 están dominados
      Y que el material de «ficticio» tiene el examen «parcial-2024.pdf», con 6 preguntas cerradas, 4 abiertas y 90 minutos
      Cuando la persona empieza el «Examen final»
      Entonces la petición a la IA lleva «parcial-2024.pdf» como modelo y no le permite buscar en internet
      Y el examen cita «parcial-2024.pdf» como su modelo

    @TARE-2.4 @evidencia-2.2 @extrapolacion
    Escenario: Sin exámenes en el material, la IA toma de modelo exámenes oficiales que busca en internet
      Dado que O1, O2 y O3 están dominados
      Y que el material de «ficticio» no tiene ningún examen
      Cuando la persona empieza el «Examen final»
      Entonces la petición a la IA le permite buscar en internet exámenes oficiales de grandes universidades
      Y el examen cita cada modelo con su universidad y su dirección web

    @TARE-2.5 @extrapolacion
    Escenario: Si la IA no encuentra ningún examen de modelo, no hay examen
      Dado que O1, O2 y O3 están dominados
      Y que el material de «ficticio» no tiene ningún examen
      Cuando la persona empieza el «Examen final»
      Y la IA no encuentra en internet ningún examen de modelo
      Entonces la aplicación no presenta ningún examen
      Y le indica que no ha encontrado exámenes de modelo y que puede subir uno al material

    @TARE-2.6 @extrapolacion
    Escenario: Las preguntas del examen no pasan por la revisión del material
      Dado que O1, O2 y O3 están dominados
      Y que el material de «ficticio» tiene el examen «parcial-2024.pdf», con 6 preguntas cerradas, 4 abiertas y 90 minutos
      Cuando la persona empieza el «Examen final»
      Entonces se le presenta el examen sin que nadie haya aprobado sus preguntas
      Y ninguna de sus preguntas está en contenido/ficticio.json ni en contenido/borradores/ficticio.json
      Y la revisión del material de «ficticio» no enseña ninguna de sus preguntas

    @TARE-2.7 @extrapolacion
    Esquema del escenario: Un examen de la IA que no cumple lo que se puede comprobar no se presenta
      Dado que O1, O2 y O3 están dominados
      Y que el material de «ficticio» tiene el examen «parcial-2024.pdf», con 6 preguntas cerradas, 4 abiertas y 90 minutos
      Cuando la persona empieza el «Examen final»
      Y la IA devuelve un examen de 10 preguntas que <problema>
      Entonces la aplicación no presenta el examen
      Y le indica qué le falta y le ofrece pedirlo otra vez

      Ejemplos:
        | problema                                                                  |
        | no tiene ninguna pregunta de O3                                           |
        | tiene 6 preguntas abiertas                                                |
        | no cita ningún examen de modelo                                           |
        | no dice cuánto dura                                                       |
        | tiene una pregunta abierta sin respuesta de referencia                    |
        | tiene una pregunta abierta sin el ejemplo de uno de sus niveles           |
        | tiene una pregunta abierta con un criterio que no dice qué nivel basta    |

    @TARE-2.8 @extrapolacion
    Escenario: El examen dura lo que duran sus modelos
      Dado que O1, O2 y O3 están dominados
      Y que el material de «ficticio» tiene el examen «parcial-2024.pdf», con 6 preguntas cerradas, 4 abiertas y 90 minutos
      Cuando la persona empieza el «Examen final»
      Entonces el examen dura 90 minutos
      Y la aplicación indica que es lo que dura «parcial-2024.pdf»

    @TARE-2.9 @extrapolacion
    Escenario: Si los modelos no dicen cuánto duran, la duración la propone la IA según el número de preguntas
      Dado que O1, O2 y O3 están dominados
      Y que el material de «ficticio» tiene el examen «parcial-2024.pdf», con 6 preguntas cerradas, 4 abiertas y sin duración
      Cuando la persona empieza el «Examen final»
      Y la IA propone 60 minutos para sus 10 preguntas
      Entonces el examen dura 60 minutos
      Y la aplicación indica que es la duración que propone la IA para 10 preguntas

    @TARE-2.10 @extrapolacion
    Escenario: Al acabarse el tiempo se entrega lo que haya, aunque la persona haya salido de la aplicación
      Dado que la persona empezó a las 10:00:00 un examen final de 10 preguntas y 90 minutos
      Y que respondió 7 preguntas y cerró la aplicación a las 10:30:00
      Cuando abre la aplicación a las 11:45:00
      Entonces el examen está entregado con sus 7 respuestas
      Y las 3 preguntas sin responder cuentan como falladas

  @TARE-3 @evidencia-4 @extrapolacion
  Regla: El nivel experto lo dan dos exámenes finales aprobados, separados al menos 3 meses, con preguntas no vistas
    Es la definición operativa de la sección 4 con la aplicación como evaluador. Un examen se aprueba
    con un acierto de `acierto_examen_final` (85 %) o más, y el acierto no cuenta las notas dudosas
    (TARE-4). Hacen falta `examenes_finales_requeridos` (2) exámenes aprobados, separados al menos
    `separacion_minima_examenes_finales_meses` (3 meses); los suspendidos no cuentan para la
    separación. Un caso no visto es una pregunta que no repite el enunciado de un ítem del contenido
    ni el de una pregunta de un examen anterior: la petición a la IA lleva esos enunciados, y la
    aplicación no presenta un examen que repita alguno. Las cifras son extrapolación del autor, y
    usar un examen de la aplicación en lugar de jueces, decisión del dueño (06-12-2026). La sección 4
    marca entera la definición como extrapolación del autor, y la corrección de la IA no equivale a
    sus jueces ciegos ni a sus criterios objetivos.

    Antecedentes:
      Dado que el acierto mínimo configurado para aprobar un examen final es del 85 %
      Y que el número configurado de exámenes finales aprobados que hacen falta es 2
      Y que la separación mínima configurada entre exámenes finales aprobados es de 3 meses

    @TARE-3.1 @evidencia-4 @extrapolacion
    Escenario: Dos exámenes aprobados separados 3 meses dan el nivel experto, con el aviso de que no es un título
      Dado estos exámenes finales de «ficticio»:
        | fecha      | acierto |
        | 2026-01-15 | 85 %    |
        | 2026-04-15 | 92 %    |
      Cuando la aplicación evalúa el nivel experto
      Entonces la aplicación dice «Nivel experto según los exámenes finales de la app»
      Y al lado enseña el aviso «Esta aplicación te ayuda a estudiar con técnicas que respalda la investigación. No da títulos ni acredita conocimientos reglados: para eso tienes que examinarte en tu universidad o ante quien corresponda.»
      Y aclara que esa definición de nivel experto es una convención propuesta, no un estándar validado

    @TARE-3.2 @evidencia-4 @extrapolacion
    Esquema del escenario: Un examen que no llega al acierto o a la separación no cuenta
      Dado un examen final de «ficticio» del 2026-01-15 con un acierto del 90 %
      Y otro examen final de «ficticio» del <fecha> con un acierto del <acierto>
      Cuando la aplicación evalúa el nivel experto
      Entonces la persona no alcanza el nivel experto

      Ejemplos:
        | fecha      | acierto |
        | 2026-04-15 | 84 %    |
        | 2026-04-14 | 90 %    |

    @TARE-3.3 @evidencia-4 @extrapolacion
    Esquema del escenario: Un examen con una pregunta que la persona ya ha visto no se presenta
      Dado un examen final de «ficticio» del 2026-01-15 con un acierto del 90 %
      Y que O1, O2 y O3 están dominados
      Cuando la persona empieza el «Examen final»
      Y la IA devuelve un examen con una pregunta <vista>
      Entonces la aplicación no presenta el examen
      Y le indica que el examen repetía una pregunta ya vista y le ofrece pedirlo otra vez

      Ejemplos:
        | vista                                                             |
        | con el mismo enunciado que el ítem I1 de O1 del contenido         |
        | con el mismo enunciado que una pregunta del examen del 2026-01-15 |

    @TARE-3.4 @evidencia-4 @evidencia-2.6
    Escenario: El nivel experto no depende del tiempo practicando en la aplicación
      Dado que la persona ha respondido 20000 ítems durante 2 años
      Y que no ha aprobado ningún examen final
      Cuando la aplicación evalúa el nivel experto
      Entonces la persona no alcanza el nivel experto

    @TARE-3.5 @extrapolacion
    Escenario: El acierto mínimo se lee de la configuración
      Dado que se cambia el parámetro «acierto_examen_final» a 0,90
      Y estos exámenes finales de «ficticio»:
        | fecha      | acierto |
        | 2026-01-15 | 88 %    |
        | 2026-04-15 | 92 %    |
      Cuando la aplicación evalúa el nivel experto
      Entonces la persona no alcanza el nivel experto

    @TARE-3.6 @evidencia-4 @extrapolacion
    Escenario: Los 3 meses cuentan entre los dos aprobados, aunque haya un suspenso entre ellos
      Dado estos exámenes finales de «ficticio»:
        | fecha      | acierto |
        | 2026-01-15 | 90 %    |
        | 2026-02-20 | 70 %    |
        | 2026-04-15 | 88 %    |
      Cuando la aplicación evalúa el nivel experto
      Entonces la aplicación dice «Nivel experto según los exámenes finales de la app»

    @TARE-3.7 @extrapolacion
    Escenario: Tras el primer aprobado, la aplicación dice desde qué fecha otro aprobado da el nivel experto
      Dado un examen final de «ficticio» del 2026-01-15 con un acierto del 90 %
      Cuando la aplicación evalúa el nivel experto
      Entonces la persona no alcanza el nivel experto
      Y la aplicación indica que un examen final aprobado a partir del 2026-04-15 da el nivel experto

  @TARE-4 @extrapolacion
  Regla: Las preguntas cerradas se corrigen solas, y las abiertas las corrige la IA tres veces
    Las preguntas cerradas se corrigen como en la práctica (RECU-3). Una pregunta abierta trae, escritos
    con el examen, su rúbrica (criterios con niveles y descriptores), una respuesta de referencia, un
    ejemplo de respuesta por nivel y, en cada criterio, el nivel que basta para acertarla. La IA la
    corrige `correcciones_por_pregunta_abierta` (3) veces, cada vez por separado, y en cada criterio
    cuenta la nota del medio (la mediana). La pregunta está acertada si en todos sus criterios la
    mediana llega al nivel que basta. Si en algún criterio la nota más alta y la más baja se separan
    más de `diferencia_maxima_nota_dudosa` (1 nivel), la pregunta es «nota dudosa»: no cuenta ni como
    acertada ni como fallada, ni para el acierto del examen ni para el de su objetivo (TARE-5). El
    acierto del examen es la fracción de las preguntas acertadas entre las que cuentan; sin ninguna
    que cuente, el examen no se aprueba.

    La evidencia sobre el corrector con rúbrica es bajo-moderada y muy dependiente del dominio. Con
    la respuesta de referencia, los criterios y ejemplos por nivel, el acuerdo de la IA con
    correctores humanos llega a QWK 0,81 (escritura en segunda lengua), y sin ese contexto baja a QWK
    0,22-0,26 o a una correlación de 0,28. En tareas abiertas universitarias el acuerdo con humanos
    fue bajo y no significativo, la consistencia entre réplicas fue mala, W < 0,30, y el sesgo hacia
    la indulgencia aparece en casi todos los estudios (`docs/investigacion-ia-generativa.md`,
    resumen, puntos 1 y 5). De ahí las tres correcciones y la nota dudosa, que son decisión del dueño
    (06-12-2026), y el aviso de que la nota de la IA puede tener errores. La mediana no corrige la
    indulgencia, y no hay una persona en el circuito, que el informe recomienda: también es decisión
    del dueño, y puede inflar los aprobados. Que las cifras de 3 y de 1 nivel basten es
    extrapolación del autor: el informe de la IA generativa no da ninguna.

    Antecedentes:
      Dado que el dominio «ficticio» tiene además los objetivos O1, O2 y O3, en ese orden
      Y un examen final de «ficticio» con la pregunta abierta P4, de O2, cuya rúbrica tiene el criterio «Argumento» con estos niveles:
        | nivel | descriptor                                     |
        | 0     | no da ningún argumento                         |
        | 1     | da un argumento, pero no lo apoya en la teoría |
        | 2     | da un argumento apoyado en la teoría           |
      Y que en «Argumento» basta el nivel 2 para acertar P4

    @TARE-4.1 @extrapolacion
    Escenario: Una pregunta cerrada se corrige sola, como en la práctica
      Dado que el examen tiene la pregunta cerrada P1, de O1, con las opciones «a», «b» y «c», y la correcta es «b»
      Cuando la persona responde «b» a P1 y entrega el examen
      Entonces P1 queda acertada
      Y la IA no corrige P1

    @TARE-4.2 @extrapolacion
    Esquema del escenario: La nota de un criterio es la mediana de las tres correcciones
      Dado que la persona respondió P4 y entregó el examen
      Cuando la IA corrige P4 tres veces y da en «Argumento» los niveles <niveles>
      Entonces la nota de «Argumento» es <mediana>
      Y P4 queda <resultado>

      Ejemplos:
        | niveles | mediana | resultado |
        | 2, 2, 1 | 2       | acertada  |
        | 1, 2, 1 | 1       | fallada   |
        | 0, 1, 1 | 1       | fallada   |

    @TARE-4.3 @extrapolacion
    Escenario: Si las tres notas se separan más de un nivel, la pregunta es «nota dudosa» y no cuenta
      Dado que la persona respondió P4 y entregó el examen
      Cuando la IA corrige P4 tres veces y da en «Argumento» los niveles 0, 2 y 1
      Entonces P4 es «nota dudosa»
      Y P4 no cuenta ni como acertada ni como fallada
      Y la persona ve «Nota dudosa: no cuenta para el aprobado» junto a P4

    @TARE-4.4 @extrapolacion
    Esquema del escenario: El acierto del examen no cuenta las notas dudosas
      Dado un examen final de «ficticio» de <preguntas> preguntas, con <dudosas> notas dudosas y <acertadas> preguntas acertadas
      Cuando la persona consulta el resultado del examen
      Entonces el acierto es <acierto>
      Y el examen está <resultado>

      Ejemplos:
        | preguntas | dudosas | acertadas | acierto                   | resultado  |
        | 20        | 2       | 16        | 16 de 18 (89 %)           | aprobado   |
        | 20        | 0       | 16        | 16 de 20 (80 %)           | suspendido |
        | 2         | 2       | 0         | sin preguntas que cuenten | suspendido |

    @TARE-4.5 @extrapolacion
    Escenario: La corrección enseña cada criterio con su nivel, su descriptor y la justificación, y avisa de que puede tener errores
      Dado que la mediana de «Argumento» en P4 es 1, con la justificación de la IA «Defiende la postura, pero no cita ninguna teoría.»
      Cuando la persona consulta la corrección de P4
      Entonces ve en «Argumento» el nivel «1», con el descriptor «da un argumento, pero no lo apoya en la teoría»
      Y ve el descriptor del nivel más alto, «da un argumento apoyado en la teoría»
      Y ve la justificación «Defiende la postura, pero no cita ninguna teoría.»
      Y ve el aviso «La nota de la IA puede tener errores.»

  @TARE-5 @evidencia-2.3 @extrapolacion
  Regla: Un examen suspendido devuelve a la práctica los objetivos fallados, y el examen vuelve al dominarlos
    Un objetivo está fallado si su acierto en el examen, sin las notas dudosas, queda por debajo de
    `acierto_examen_final` (85 %); un objetivo con todas sus preguntas dudosas no está fallado. Al
    suspender, cada objetivo fallado deja de estar dominado y vuelve a la cola de práctica, como en
    MAST-4, y la fase no retrocede (MAST-6.3). Para su acierto sin ayuda solo cuentan desde entonces
    los intentos posteriores al examen: si no, seguiría dominado con los de antes. El examen vuelve
    cuando todos los objetivos están dominados otra vez, con preguntas nuevas (TARE-3.3). No avanzar
    sin dominar viene del aprendizaje para el dominio (sección 2.3); qué es un objetivo fallado y que
    los intentos de antes no cuenten es extrapolación del autor.

    Antecedentes:
      Dado que el dominio «ficticio» tiene además los objetivos O1, O2 y O3, en ese orden, con 20 ítems cada uno
      Y que el umbral de dominio configurado es del 85 %
      Y que el acierto mínimo configurado para aprobar un examen final es del 85 %
      Y que la persona está en la fase «avanzado_experto», con O1, O2 y O3 dominados

    @TARE-5.1 @evidencia-2.3 @extrapolacion
    Escenario: Al suspender, los objetivos por debajo del 85 % dejan de estar dominados y vuelven a la práctica
      Cuando la persona entrega un examen final de «ficticio» con este resultado por objetivo:
        | objetivo | preguntas | dudosas | acertadas |
        | O1       | 5         | 0       | 5         |
        | O2       | 5         | 0       | 1         |
        | O3       | 5         | 1       | 4         |
      Entonces el examen está suspendido, con un acierto de 10 de 14 (71 %)
      Y O2 deja de estar dominado y vuelve a la cola de práctica
      Y O1 y O3 siguen dominados
      Y la fase sigue siendo «avanzado_experto»
      Y la aplicación no le ofrece el «Examen final»

    @TARE-5.2 @evidencia-2.3 @extrapolacion
    Esquema del escenario: El examen vuelve cuando el objetivo fallado se domina otra vez con intentos posteriores al examen
      Dado que, antes del examen, el último intento de 18 de los 20 ítems de O2 fue correcto
      Y que la persona suspendió un examen final de «ficticio» en el que falló O2
      Cuando después del examen responde <respondidos> y acierta <aciertos>
      Entonces O2 <estado>
      Y la aplicación <oferta> el «Examen final»

      Ejemplos:
        | respondidos          | aciertos | estado            | oferta       |
        | los 20 ítems de O2   | 17       | queda dominado    | le ofrece    |
        | los 20 ítems de O2   | 16       | no queda dominado | no le ofrece |
        | 5 de los ítems de O2 | 5        | no queda dominado | no le ofrece |
