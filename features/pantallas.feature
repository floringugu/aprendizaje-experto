# language: es
@PANT @extrapolacion
Característica: Servidor y pantallas
  La aplicación corre como un servidor en el PC, y su web se abre solo en el propio PC. El móvil no
  entra por ella: tiene su app, que practica sin conexión y entra en Firebase con la cuenta de
  Google (decisión del dueño del 11-12-2026, `docs/tickets/specs-movil.md`). La web del PC no deja practicar y sirve para añadir material y para enseñar el
  progreso sin escribirlo; el progreso vive en el móvil y el PC guarda la copia que sube la app
  (MOVI-5). Esta área es el servidor, la persistencia de esa copia y los ajustes. Las pantallas de
  cada área (dominio, material y plan) cumplen las reglas de esas áreas; cada área nueva añade las
  suyas. Todo lo de aquí es decisión del autor: el informe no dice nada de la interfaz ni de dónde
  se guarda el progreso.

  Antecedentes:
    Dado el dominio de prueba «ficticio» con los objetivos O1, O2 y O3, en ese orden

  @PANT-1 @extrapolacion
  Regla: La web solo se abre en el propio PC y no deja practicar
    Decisión del dueño (11-12-2026, `docs/tickets/specs-web-sin-practica.md`): se quita el
    emparejamiento por QR, porque el móvil no abre la web y esta ya solo sirve para añadir
    material. El servidor solo atiende al propio PC. La copia que sube la app (MOVI-5) no es una
    pantalla y no cuenta aquí. Practicar, repasar, el
    diagnóstico y el bucle semanal se hacen en la app del móvil: si se hicieran también en el PC, lo
    que se practicara entre dos sincronizaciones se perdería, porque la copia del móvil sustituye a
    la del PC (MOVI-5.1). «Hoy», «Progreso» y «Ajustes» están en la app del móvil y en la web del PC;
    «Sesión de práctica» y las pantallas donde se practica, solo en la app. «Hoy» enseña en la web
    los dominios con su fase (PANT-10), sin ofrecer repasos.

    @PANT-1.1 @extrapolacion
    Escenario: El propio PC ve las pantallas sin QR ni clave
      Cuando la persona abre la pantalla «Hoy» en el propio PC
      Entonces ve la pantalla «Hoy»
      Y no se le pide ninguna clave ni se le enseña ningún QR

    @PANT-1.2 @extrapolacion
    Esquema del escenario: Un dispositivo que no es el propio PC no ve ninguna pantalla
      Cuando un dispositivo que no es el propio PC pide la pantalla «<pantalla>»
      Entonces el servidor no se la muestra
      Y la respuesta no contiene ningún dato del progreso

      Ejemplos:
        | pantalla |
        | Hoy      |
        | Progreso |
        | Ajustes  |

    @PANT-1.3 @extrapolacion
    Esquema del escenario: La web del PC no ofrece ninguna forma de practicar
      Cuando la persona pide en la web del PC «<práctica>»
      Entonces la web no se la ofrece
      Y el progreso no cambia

      Ejemplos:
        | práctica                                           |
        | una sesión de práctica                             |
        | los repasos del día                                |
        | una prueba de retención                            |
        | el diagnóstico                                     |
        | el bucle semanal                                   |
        | un intento de exploración                          |
        | una tarea de práctica o el examen final            |
        | empezar, cancelar o hacer el experimento de releer |

    @PANT-1.4 @extrapolacion
    Escenario: Abrir las pantallas de la web no cambia el progreso
      Dado que el móvil subió una copia del progreso con 20 intentos de O1, y O1 dominado
      Cuando la persona abre en el propio PC las pantallas «Hoy» y «Progreso» del dominio «ficticio»
      Entonces la copia del progreso sigue teniendo 20 intentos de O1 y O1 sigue dominado

    @PANT-1.5 @extrapolacion
    Escenario: El servidor no guarda una respuesta que le llegue
      Dado que el móvil subió una copia del progreso con 20 intentos de O1
      Cuando llega al servidor la respuesta de I1 de O1 con su confianza, sin que venga de una sincronización del móvil
      Entonces el servidor no la guarda
      Y la copia del progreso sigue teniendo 20 intentos de O1

  @PANT-2 @extrapolacion
  Regla: La copia del progreso sobrevive a un reinicio del servidor
    El servidor del PC no guarda intentos: la web no deja practicar (PANT-1). Guarda la copia del progreso que sube la app del móvil (MOVI-5), y esa copia sustituye a la anterior. Las reglas de guardado de cada intento (2.2 y 2.3: al declarar la confianza, que es cuando el intento está completo, CALI-1.1, y antes de que la persona vea el feedback; un reintento, RECU-6, al responderlo) las cumple la app del móvil (MOVI-4), con el mismo núcleo.

    @PANT-2.1 @extrapolacion
    Escenario: Tras un reinicio siguen los intentos, el dominio, la fase y los repasos de la copia
      Dado que el móvil subió una copia del progreso con 20 intentos de O1
      Y que en la copia O1, O2 y O3 están dominados y la fase es «intermedio»
      Y que en la copia hay un repaso de I1 de O1 programado para el 2026-03-09
      Cuando se reinicia el servidor
      Y la persona abre la pantalla «Hoy» en el propio PC
      Entonces O1 tiene 20 intentos registrados
      Y O1, O2 y O3 siguen dominados y la fase sigue siendo «intermedio»
      Y el repaso de I1 de O1 sigue programado para el 2026-03-09

    @PANT-2.2 @extrapolacion
    Escenario: En la app, el intento se guarda al declarar la confianza, antes del feedback
      Dado que la persona responde I1 de O1 en la app y declara su confianza
      Cuando la app se cierra sin que la persona haya visto el feedback de I1
      Entonces O1 tiene 1 intento registrado en la app
      Y es el intento de I1

    @PANT-2.3 @extrapolacion
    Escenario: En la app, una respuesta sin confianza declarada no se guarda, salvo un reintento
      Dado que la persona responde I1 de O1 en la app sin declarar su confianza
      Cuando la app se cierra
      Entonces O1 no tiene ningún intento registrado en la app
      Y I1 sigue sin intento

  @PANT-3 @extrapolacion
  Regla: Los ajustes tienen valores por defecto y se conservan
    El tema es automático (sigue al sistema) y la vibración está encendida por defecto (plan §17.1
    y §17.4).

    @PANT-3.1 @extrapolacion
    Escenario: Sin cambiar nada, el tema es automático y la vibración está encendida
      Dado que la persona nunca ha cambiado sus ajustes
      Cuando abre la pantalla «Ajustes»
      Entonces el tema es «automático»
      Y la vibración está encendida

    @PANT-3.2 @extrapolacion
    Escenario: El tema y la vibración se conservan tras un reinicio
      Dado que la persona cambia el tema a «oscuro» y apaga la vibración
      Cuando se reinicia el servidor
      Y la persona abre la pantalla «Ajustes»
      Entonces el tema es «oscuro»
      Y la vibración está apagada

  @PANT-4 @extrapolacion
  Regla: El tema se elige en Ajustes, aparte del claro y el oscuro, y Base es el de una instalación nueva
    Hay cuatro temas base: Base, Mar, Arcilla y Prado, cada uno en claro y en oscuro (plan §17.1,
    «Temas base»). El modo (automático, claro u oscuro) es el de PANT-3 y se elige aparte. Un tema
    solo cambia los colores: la fuente, los tamaños y las formas son los mismos en los cuatro.

    @PANT-4.1 @extrapolacion
    Escenario: Ajustes ofrece los cuatro temas base, aparte del modo
      Cuando la persona abre la pantalla «Ajustes»
      Entonces el selector de tema ofrece «Base», «Mar», «Arcilla» y «Prado»
      Y el modo (automático, claro u oscuro) se elige en otro selector

    @PANT-4.2 @extrapolacion
    Escenario: Sin cambiar nada, el tema es Base
      Dado que la persona nunca ha cambiado sus ajustes
      Cuando abre la pantalla «Ajustes»
      Entonces el tema elegido es «Base»
      Y las pantallas usan los colores de «Base»

    @PANT-4.3 @extrapolacion
    Esquema del escenario: Elegir un tema cambia los colores de las pantallas
      Cuando la persona elige el tema «<tema>»
      Entonces todas las pantallas usan los colores de «<tema>»
      Y la fuente, los tamaños y las formas son los mismos que con «Base»

      Ejemplos:
        | tema    |
        | Base    |
        | Mar     |
        | Arcilla |
        | Prado   |

    @PANT-4.4 @extrapolacion
    Escenario: Elegir un tema no cambia el modo, ni el modo el tema
      Dado que la persona fija el modo «oscuro»
      Cuando elige el tema «Prado»
      Entonces el modo sigue siendo «oscuro»
      Cuando fija el modo «claro»
      Entonces el tema elegido sigue siendo «Prado»

    @PANT-4.5 @extrapolacion
    Escenario: El tema elegido y el modo se conservan tras un reinicio
      Dado que la persona elige el tema «Mar» y fija el modo «oscuro»
      Cuando se reinicia el servidor
      Y la persona abre la pantalla «Ajustes»
      Entonces el tema elegido es «Mar»
      Y el modo es «oscuro»

  @PANT-5 @extrapolacion
  Regla: Un tema personal parte de un tema base y cambia el fondo, el acento y los bloques
    La persona se hace sus temas en Ajustes. El editor cambia tres cosas: el fondo, el acento y los
    bloques de color. La aplicación calcula el resto de los colores para el modo claro y para el
    oscuro, y el acierto y el fallo salen del tema base del que parte, porque ya se distinguen con
    daltonismo (plan §17.1). Cada color se elige una vez, el del modo claro, y la aplicación calcula
    el del oscuro como en los temas base. Los colores de los rangos y de las fases también salen del
    tema base, como el acierto y el fallo, para que el rango diga siempre la verdad (PANT-13.1). Los
    temas personales son de la instalación: no hay cuentas ni perfiles (plan §0).

    @PANT-5.1 @extrapolacion
    Escenario: El editor parte de un tema base y enseña sus colores
      Cuando la persona empieza un tema personal a partir de «Mar»
      Entonces el editor muestra el fondo, el acento y los bloques de «Mar»
      Y se puede partir de cualquiera de los cuatro temas base

    @PANT-5.2 @extrapolacion
    Escenario: El editor deja cambiar el fondo, el acento y los bloques, y nada más
      Cuando la persona empieza un tema personal a partir de «Arcilla»
      Entonces puede cambiar el fondo, el acento y los bloques
      Y no puede cambiar el acierto, el fallo, los colores de los rangos ni los de las fases, la fuente, los tamaños ni las formas
      Y elige un solo color de cada uno, el del modo claro, y la aplicación calcula el del modo oscuro

    @PANT-5.3 @extrapolacion
    Escenario: La vista previa cambia al momento, en claro y en oscuro
      Dado que la persona empieza un tema personal a partir de «Mar»
      Cuando cambia el acento a «#1d6a4f»
      Entonces la vista previa enseña el botón principal con ese acento sin que la persona guarde nada
      Y la vista previa tiene un interruptor para verla en claro o en oscuro

    @PANT-5.4 @extrapolacion
    Escenario: Salir del editor sin guardar no cambia nada
      Dado que la persona tiene elegido el tema «Mar»
      Y que empieza un tema personal a partir de «Mar» y cambia el acento a «#1d6a4f»
      Cuando sale del editor sin guardar
      Entonces la aplicación no pregunta si quiere descartar los cambios
      Y el tema elegido sigue siendo «Mar»
      Y no hay ningún tema personal

    @PANT-5.5 @extrapolacion
    Escenario: Un tema personal que se guarda se puede elegir y vale en claro y en oscuro
      Dado que la persona empieza un tema personal a partir de «Mar» y cambia el acento a «#1d6a4f»
      Cuando lo guarda como «Bosque»
      Entonces «Bosque» aparece en el selector de tema
      Y la persona puede elegirlo
      Y al elegirlo, las pantallas usan sus colores en el modo claro y en el oscuro
      Y el nombre «Bosque» es el que escribió la persona

    @PANT-5.6 @extrapolacion
    Escenario: El acierto y el fallo de un tema personal son los de su tema base
      Dado que la persona guarda un tema personal «Bosque» que parte de «Arcilla»
      Cuando lo elige
      Entonces el color del acierto y el del fallo son los de «Arcilla», en claro y en oscuro
      Y el acierto, el fallo y la opción elegida se distinguen entre sí con visión normal, deuteranopia y protanopia

    @PANT-5.7 @extrapolacion
    Escenario: Un tema personal y su elección se conservan tras un reinicio
      Dado que la persona guarda un tema personal «Bosque» y lo elige
      Cuando se reinicia el servidor
      Y la persona abre la pantalla «Ajustes»
      Entonces «Bosque» sigue en el selector de tema
      Y el tema elegido es «Bosque»

    @PANT-5.8 @extrapolacion
    Escenario: Un tema personal no se guarda sin nombre
      Dado que la persona empieza un tema personal a partir de «Mar» y cambia el acento a «#1d6a4f»
      Cuando pide guardarlo sin escribir un nombre
      Entonces el tema no se guarda
      Y la aplicación dice que el tema necesita un nombre

    @PANT-5.9 @extrapolacion
    Escenario: Un nombre que ya tiene otro tema no se acepta
      Dado que la persona tiene guardado el tema personal «Bosque», que parte de «Mar»
      Y que empieza otro tema personal a partir de «Prado» y cambia el acento a «#1d6a4f»
      Cuando pide guardarlo como «Bosque»
      Entonces la aplicación dice que ya hay un tema con ese nombre
      Y el tema no se guarda
      Y «Bosque» conserva los colores que tenía

  @PANT-6 @extrapolacion
  Regla: Un tema personal que no se lee bien no se guarda: la aplicación dice qué falla y, para el texto, propone un color válido
    El contraste no se negocia (plan §17.1, «Accesibilidad», y `DESIGN.md`, «Colores»). Un tema vale si
    cada texto llega al contraste mínimo sobre sus fondos, el foco y los bordes de los controles llegan
    al suyo, el acierto, el fallo y la opción elegida se distinguen entre sí, y la opción elegida se
    distingue de una opción sin elegir, todo con visión normal, deuteranopia y protanopia. La comprobación mira el modo claro y el oscuro.
    La aplicación calcula la opción elegida y el foco a partir del acento y del fondo, y han de pasar
    la comprobación. «El fondo» es el papel, y la superficie se calcula de él. «El color válido más
    cercano» es el de menor distancia ΔE en OKLab, la de la comprobación de daltonismo. La propuesta
    de color solo está en el editor.

    Antecedentes:
      Dado que el contraste mínimo del texto configurado es 4,5:1
      Y que el contraste mínimo del foco y de los bordes de los controles configurado es 3:1
      Y que la distancia mínima de color por daltonismo configurada es 8

    @PANT-6.1 @extrapolacion
    Esquema del escenario: La aplicación avisa de lo que no se lee o no se ve
      Dado que la persona empieza un tema personal a partir de «Base»
      Cuando cambia <cambio>
      Entonces el editor avisa de <aviso>
      Y no deja guardar el tema

      Ejemplos:
        | cambio                         | aviso                                                                 |
        | el bloque «cielo» a «#1f3a5f»  | que el texto sobre el bloque «cielo» no llega al contraste mínimo     |
        | el acento a «#e8e0a0»          | que el borde de la pista del deslizador no llega al mínimo del foco y de los bordes |

    @PANT-6.2 @extrapolacion
    Escenario: La aplicación avisa de que dos colores se confunden con daltonismo
      Dado que la persona empieza un tema personal a partir de «Mar»
      Cuando cambia el fondo a «#89beeb»
      Entonces el editor avisa de que la opción elegida y una opción sin elegir se confunden
      Y no deja guardar el tema

    @PANT-6.3 @extrapolacion
    Escenario: La aplicación propone el color válido más cercano al elegido
      Dado que la persona empieza un tema personal a partir de «Base»
      Cuando cambia el bloque «cielo» a «#1f3a5f»
      Entonces el editor propone un color para el bloque «cielo»
      Y con ese color el texto sobre el bloque llega al contraste mínimo
      Y ningún otro color con el que el texto llegue al contraste mínimo tiene una distancia ΔE en OKLab menor a «#1f3a5f»

    @PANT-6.4 @extrapolacion
    Escenario: Con la propuesta aceptada, el tema se guarda
      Dado que la persona empieza un tema personal a partir de «Base» y cambia el bloque «cielo» a «#1f3a5f»
      Cuando acepta el color que propone el editor
      Entonces el bloque «cielo» queda en el color propuesto
      Y el editor deja guardar el tema
      Y el tema guardado pasa la comprobación en claro y en oscuro

    @PANT-6.5 @extrapolacion
    Escenario: Un tema que no pasa la comprobación no se guarda
      Dado que la persona empieza un tema personal a partir de «Base» y cambia el bloque «cielo» a «#1f3a5f»
      Cuando pide guardarlo como «Noche»
      Entonces el tema no se guarda
      Y «Noche» no aparece en el selector de tema
      Y el editor sigue avisando de lo que no se lee

    @PANT-6.6 @extrapolacion
    Escenario: Un tema ya guardado conserva sus colores si un cambio no pasa
      Dado que la persona tiene guardado el tema personal «Bosque», que parte de «Mar»
      Cuando lo edita, cambia el bloque «cielo» a «#1f3a5f» y pide guardarlo
      Entonces el tema no se guarda
      Y «Bosque» conserva los colores que tenía

  @PANT-7 @extrapolacion
  Regla: Un tema personal se exporta y se importa en un fichero que solo lleva colores
    El fichero lleva el nombre del tema, un texto sin formato que se enseña como texto, el tema base
    del que parte, el fondo, el acento y los bloques: lo que la persona decidió. El resto lo calcula
    la aplicación al importarlo, como en el editor, y el acierto y el fallo son los del tema base. No
    lleva CSS ni código. Un tema importado pasa la misma comprobación que uno hecho en el editor
    (PANT-6), pero la aplicación no propone colores al importar: avisa de lo que falla y no importa
    el fichero. El fichero tiene un tamaño máximo, y la instalación un número máximo de temas
    personales (PANT-8).

    Antecedentes:
      Dado que el contraste mínimo del texto configurado es 4,5:1
      Y que el contraste mínimo del foco y de los bordes de los controles configurado es 3:1
      Y que la distancia mínima de color por daltonismo configurada es 8
      Y que el tamaño máximo del fichero de tema configurado es 4096 bytes

    @PANT-7.1 @extrapolacion
    Escenario: El fichero exportado lleva solo colores
      Dado que la persona tiene guardado el tema personal «Bosque», que parte de «Mar» con el acento «#1d6a4f»
      Cuando lo exporta
      Entonces recibe un fichero con el nombre «Bosque», el tema base «Mar», el fondo, el acento «#1d6a4f» y los bloques
      Y el nombre va como texto sin formato
      Y el fichero no lleva CSS, ni código, ni los ajustes, ni el progreso

    @PANT-7.2 @extrapolacion
    Escenario: Importar un fichero válido añade un tema personal que se puede elegir
      Dado que la persona tiene un fichero de tema llamado «Bosque» que parte de «Mar» con el acento «#1d6a4f»
      Cuando lo importa y lo guarda con el nombre que propone la aplicación
      Entonces hay un tema personal nuevo, «Bosque», en el selector de tema
      Y al elegirlo, las pantallas usan sus colores en el modo claro y en el oscuro

    @PANT-7.3 @extrapolacion
    Escenario: Exportar un tema y volver a importarlo da el mismo tema
      Dado que la persona tiene guardado el tema personal «Bosque», que parte de «Mar» con el acento «#1d6a4f»
      Cuando lo exporta, importa ese fichero y cambia el nombre a «Bosque 2» antes de guardar
      Entonces hay otro tema personal, «Bosque 2», con los mismos colores que «Bosque», en claro y en oscuro

    @PANT-7.4 @extrapolacion
    Esquema del escenario: Un fichero que no es solo un tema de colores se rechaza
      Dado que la persona tiene elegido el tema «Mar»
      Cuando importa un fichero <fichero>
      Entonces no se importa ningún tema
      Y la persona ve que el fichero no es un tema válido
      Y los ajustes siguen igual

      Ejemplos:
        | fichero                                              |
        | que no es un fichero de tema                         |
        | con una regla de CSS                                 |
        | con un fragmento de código                           |
        | con un valor que no es un color                      |
        | sin el nombre                                        |
        | con un nombre que no es un texto                     |
        | con un color del acierto o del fallo                 |
        | sin el fondo                                         |
        | de un tema base que no existe                        |

    @PANT-7.5 @extrapolacion
    Escenario: Un fichero con colores que no pasan la comprobación no se importa
      Dado que la persona tiene un fichero de tema que parte de «Base» con el bloque «cielo» en «#1f3a5f»
      Cuando lo importa
      Entonces no se importa ningún tema
      Y la aplicación avisa de que el texto sobre el bloque «cielo» no llega al contraste mínimo
      Y la aplicación no propone ningún color

    @PANT-7.6 @extrapolacion
    Escenario: El nombre del fichero de tema es el del tema, no el del fichero en el disco
      Dado que la persona tiene un fichero de tema llamado «Bosque» que parte de «Mar» con el acento «#1d6a4f», guardado en el disco como «tema-1.json»
      Cuando lo importa
      Entonces la aplicación propone el nombre «Bosque»
      Y la persona puede cambiarlo antes de guardar

    @PANT-7.7 @extrapolacion
    Escenario: El nombre de un fichero se enseña como texto
      Dado que la persona tiene un fichero de tema llamado «<b>Bosque</b>» que parte de «Mar» con el acento «#1d6a4f»
      Cuando lo importa
      Entonces la aplicación enseña el nombre «<b>Bosque</b>» tal cual, como texto, sin negrita ni otro formato
      Y la persona puede cambiarlo antes de guardar

    @PANT-7.8 @extrapolacion
    Escenario: Un nombre que ya tiene otro tema no se acepta al importar
      Dado que la persona tiene guardado el tema personal «Bosque», que parte de «Mar»
      Y que tiene un fichero de tema llamado «Bosque» que parte de «Prado» con el acento «#1d6a4f»
      Cuando lo importa y pide guardarlo con ese nombre
      Entonces la aplicación dice que ya hay un tema con ese nombre
      Y no se importa ningún tema
      Y «Bosque» conserva los colores que tenía

    @PANT-7.9 @extrapolacion
    Escenario: Un fichero más grande que el tope no se importa
      Dado que la persona tiene un fichero de tema de 4097 bytes
      Cuando lo importa
      Entonces no se importa ningún tema
      Y la persona ve que el fichero es demasiado grande
      Y los ajustes siguen igual

    @PANT-7.10 @extrapolacion
    Escenario: Un fichero del tamaño del tope se lee como cualquier otro
      Dado que la persona tiene un fichero de tema válido de 4096 bytes que parte de «Mar» con el acento «#1d6a4f»
      Cuando lo importa
      Entonces la aplicación lo lee y propone su nombre para guardarlo

  @PANT-8 @extrapolacion
  Regla: Un tema personal se borra y se renombra desde Ajustes, y una instalación tiene un tope de temas
    Sin borrar, un tema importado por error se quedaría para siempre. Si se borra el tema elegido,
    vuelve Base. Los cuatro temas base no se borran ni se renombran. El nombre sigue las reglas de
    PANT-5: lo escribe la persona y no puede repetirse.

    Antecedentes:
      Dado que el número máximo de temas personales configurado es 12

    @PANT-8.1 @extrapolacion
    Escenario: Se borra un tema personal desde Ajustes
      Dado que la persona tiene guardados los temas personales «Bosque» y «Duna»
      Cuando borra «Duna» desde Ajustes
      Entonces «Duna» ya no está en el selector de tema
      Y «Bosque» sigue con sus colores

    @PANT-8.2 @extrapolacion
    Escenario: Si se borra el tema elegido, vuelve Base
      Dado que la persona tiene guardado el tema personal «Bosque» y lo ha elegido
      Cuando borra «Bosque» desde Ajustes
      Entonces el tema elegido es «Base»
      Y las pantallas usan los colores de «Base»
      Y el modo no cambia

    @PANT-8.3 @extrapolacion
    Escenario: Se renombra un tema personal sin cambiar sus colores
      Dado que la persona tiene guardado el tema personal «Bosque» y lo ha elegido
      Cuando lo renombra a «Selva»
      Entonces «Selva» aparece en el selector de tema y «Bosque» ya no
      Y el tema elegido es «Selva»
      Y «Selva» tiene los mismos colores que tenía «Bosque», en claro y en oscuro

    @PANT-8.4 @extrapolacion
    Escenario: Un nombre que ya tiene otro tema no vale para renombrar
      Dado que la persona tiene guardados los temas personales «Bosque» y «Duna»
      Cuando renombra «Duna» a «Bosque»
      Entonces la aplicación dice que ya hay un tema con ese nombre
      Y «Duna» conserva su nombre

    @PANT-8.9 @extrapolacion
    Escenario: Un tema personal no se renombra sin nombre
      Dado que la persona tiene guardado el tema personal «Bosque»
      Cuando lo renombra dejando el nombre vacío
      Entonces la aplicación dice que el tema necesita un nombre
      Y «Bosque» conserva su nombre

    @PANT-8.5 @extrapolacion
    Escenario: Los temas base no se borran ni se renombran
      Cuando la persona abre la pantalla «Ajustes»
      Entonces no puede borrar ni renombrar «Base», «Mar», «Arcilla» ni «Prado»

    @PANT-8.6 @extrapolacion
    Escenario: Con el tope de temas personales, no se guarda otro
      Dado que la persona tiene guardados 12 temas personales
      Cuando empieza otro tema personal a partir de «Mar», cambia el acento a «#1d6a4f» y pide guardarlo como «Uno más»
      Entonces la aplicación dice que ya tiene el máximo de temas personales y que borre alguno
      Y el tema no se guarda
      Y sigue habiendo 12 temas personales

    @PANT-8.7 @extrapolacion
    Escenario: Con el tope de temas personales, tampoco se importa otro
      Dado que la persona tiene guardados 12 temas personales
      Y que tiene un fichero de tema válido que parte de «Mar» con el acento «#1d6a4f»
      Cuando lo importa
      Entonces la aplicación dice que ya tiene el máximo de temas personales y que borre alguno
      Y no se importa ningún tema

    @PANT-8.8 @extrapolacion
    Escenario: Borrar un tema personal deja sitio para otro
      Dado que la persona tiene guardados 12 temas personales
      Cuando borra uno y guarda un tema personal nuevo
      Entonces hay 12 temas personales

  @PANT-9 @extrapolacion
  Regla: Al empezar, una vez, la aplicación avisa de que no da títulos, y el aviso queda siempre en Ajustes
    El dueño decidió el 06-12-2026 que la aplicación es autónoma pero no acredita nada: quien quiera un título o un conocimiento reglado tiene que examinarse ante quien corresponda. El aviso sale la primera vez que se abre una instalación nueva y no hay que aceptarlo para seguir: no bloquea ninguna pantalla. Se da por visto al enseñarse, y el mismo texto está siempre en el apartado «Qué es esta aplicación» de Ajustes. Todo lo de aquí es decisión del autor (`docs/tickets/specs-aviso-titulos.md`).

    @PANT-9.1 @extrapolacion
    Escenario: La primera vez que se abre una instalación nueva sale el aviso
      Dado que la instalación es nueva y la persona nunca ha abierto la aplicación
      Cuando la persona abre la aplicación
      Entonces ve un aviso que dice «Esta aplicación te ayuda a estudiar con técnicas que respalda la investigación. No da títulos ni acredita conocimientos reglados: para eso tienes que examinarte en tu universidad o ante quien corresponda.»

    @PANT-9.2 @extrapolacion
    Esquema del escenario: La persona va a cualquier pantalla sin aceptar el aviso
      Dado que la instalación es nueva y la persona nunca ha abierto la aplicación
      Y que la persona abre la aplicación y ve el aviso
      Cuando la persona, sin hacer nada con el aviso, abre la pantalla «<pantalla>»
      Entonces ve la pantalla «<pantalla>»

      Ejemplos:
        | pantalla           |
        | Hoy                |
        | Sesión de práctica |
        | Ajustes            |

    @PANT-9.3 @extrapolacion
    Escenario: El aviso no vuelve a salir al abrir la aplicación otra vez
      Dado que la persona abrió la aplicación por primera vez y vio el aviso
      Cuando la persona abre la aplicación otra vez
      Entonces no ve el aviso

    @PANT-9.4 @extrapolacion
    Escenario: El aviso no vuelve a salir tras un reinicio del servidor
      Dado que la persona abrió la aplicación por primera vez y vio el aviso
      Cuando se reinicia el servidor
      Y la persona abre la aplicación
      Entonces no ve el aviso

    @PANT-9.5 @extrapolacion
    Escenario: Ajustes lleva «Qué es esta aplicación» con el mismo texto del aviso
      Cuando la persona abre la pantalla «Ajustes»
      Entonces ve el apartado «Qué es esta aplicación»
      Y el apartado dice «Esta aplicación te ayuda a estudiar con técnicas que respalda la investigación. No da títulos ni acredita conocimientos reglados: para eso tienes que examinarte en tu universidad o ante quien corresponda.»

    @PANT-9.6 @extrapolacion
    Escenario: «Qué es esta aplicación» sigue en Ajustes después de ver el aviso
      Dado que la persona abrió la aplicación por primera vez y vio el aviso
      Cuando la persona abre la pantalla «Ajustes»
      Entonces ve el apartado «Qué es esta aplicación» con el mismo texto del aviso

  @PANT-10 @evidencia-2.2 @evidencia-2.4 @extrapolacion
  Regla: Hoy pinta cada dominio con el color de su fase, y al tocarlo se abre «Progreso»
    El rango de un dominio es su fase (MAST-12): Novato, Intermedio, Avanzado o Experto, cada una con
    su color. Hoy lo enseña con su nombre escrito, porque el color no es nunca lo único que lo
    distingue (plan §17.1). Un dominio en el diagnóstico no tiene rango y va en gris. Todo lo de aquí
    es decisión del autor, tomada por el dueño el 06-12-2026 (`docs/tickets/specs-rangos.md`).

    @PANT-10.1 @extrapolacion
    Esquema del escenario: Hoy enseña cada dominio con el nombre y el color de su fase
      Dado que el dominio «ficticio» está en la fase «<fase>» y la persona <nivel> el nivel experto
      Cuando la persona abre la pantalla «Hoy»
      Entonces Hoy enseña el dominio «ficticio» con el nombre «<rango>» escrito
      Y con el color de la fase «<rango>»

      Ejemplos:
        | fase             | nivel            | rango      |
        | novato           | no ha alcanzado  | Novato     |
        | intermedio       | no ha alcanzado  | Intermedio |
        | avanzado_experto | no ha alcanzado  | Avanzado   |
        | avanzado_experto | ha alcanzado     | Experto    |

    @PANT-10.2 @extrapolacion
    Escenario: Un dominio en el diagnóstico va en gris y sin rango
      Dado que el dominio «ficticio» está en la fase «diagnostico»
      Cuando la persona abre la pantalla «Hoy»
      Entonces Hoy enseña el dominio «ficticio» en gris
      Y sin ningún nombre de rango

    @PANT-10.3 @extrapolacion
    Escenario: Tocar un dominio abre su pantalla «Progreso»
      Cuando la persona abre la pantalla «Hoy»
      Y toca el dominio «ficticio»
      Entonces ve la pantalla «Progreso» del dominio «ficticio»

  @PANT-11 @evidencia-2.2 @evidencia-2.4 @extrapolacion
  Regla: «Progreso» enseña el dominio como un camino en orden, con la lista de sus objetivos debajo
    Cada objetivo es una parada del camino, con el color de su rango (MAST-9), en el orden del
    dominio (MAST-2). Un objetivo sin practicar va en gris, y uno cerrado (MAST-2.1), en gris con un
    candado. Dentro del círculo de cada parada va el icono del tema del objetivo, y en una esquina, la
    insignia de su rango: una medalla de Bronce con I, II o III, una de Plata, una de Oro o una gema
    para Diamante; sin practicar no lleva insignia, y cerrado lleva el candado en su lugar. Al lado
    van escritos el nombre del objetivo y su rango, porque el color y la insignia no son nunca lo
    único que lo distingue (plan §17.1). El nombre y el icono son los del objetivo (MATE-10), y nunca
    sale su id (PANT-14). Debajo, la lista dice el rango de cada objetivo con su nombre escrito,
    delante del icono pequeño y el nombre del objetivo; en Bronce, la barra hacia el umbral de dominio
    con el porcentaje (MAST-10), y en Plata y en Oro, la fecha de la próxima prueba de retención
    (MAST-7). Es información sobre la tarea, una vez por pantalla y sin
    premiar la actividad (`docs/investigacion.md:111` y `:162`). Sin clasificaciones, sin comparar con
    otras personas y sin comunidad: una persona por instalación, sin cuentas ni perfiles (plan §0).
    Todo lo de aquí es decisión del autor (`docs/tickets/specs-rangos.md`); el icono, la insignia y
    el nombre, decisión del dueño (07-12-2026, `docs/tickets/specs-icono-objetivo.md`).

    Antecedentes:
      Dado que el umbral de dominio configurado es del 85 %
      Y que las semanas de retención diferida configuradas son 1 y 4
      Y que los objetivos O1, O2 y O3 se llaman «Límites», «Derivadas» y «Regla de la cadena», con los iconos «limites», «derivadas» y «cadena»

    @PANT-11.1 @extrapolacion
    Escenario: El camino tiene una parada por objetivo, en el orden del dominio
      Cuando la persona abre la pantalla «Progreso» del dominio «ficticio»
      Entonces ve un camino con tres paradas: «Límites», «Derivadas» y «Regla de la cadena», en ese orden

    @PANT-11.2 @extrapolacion
    Esquema del escenario: Cada parada va del color del rango de su objetivo
      Dado que <objetivo> está <estado>
      Cuando la persona abre la pantalla «Progreso» del dominio «ficticio»
      Entonces la parada de <objetivo> va <parada>

      Ejemplos:
        | objetivo | estado                      | parada                    |
        | O1       | sin practicar y abierto     | en gris, sin candado      |
        | O3       | cerrado                     | en gris, con un candado   |
        | O1       | en «Bronce II»              | del color de Bronce       |
        | O1       | en «Plata»                  | del color de Plata        |
        | O1       | en «Oro»                    | del color de Oro          |
        | O1       | en «Diamante»               | del color de Diamante     |

    @PANT-11.3 @extrapolacion
    Esquema del escenario: La lista dice el rango de cada objetivo con su nombre
      Dado que <objetivo> está <estado>
      Cuando la persona abre la pantalla «Progreso» del dominio «ficticio»
      Entonces la lista dice «<texto>» en la fila de <objetivo>

      Ejemplos:
        | objetivo | estado                      | texto          |
        | O1       | sin practicar y abierto     | Sin practicar  |
        | O3       | cerrado                     | Cerrado        |
        | O1       | en «Bronce I»               | Bronce I       |
        | O1       | en «Bronce III»             | Bronce III     |
        | O1       | en «Plata»                  | Plata          |
        | O1       | en «Oro»                    | Oro            |
        | O1       | en «Diamante»               | Diamante       |

    @PANT-11.4 @extrapolacion
    Esquema del escenario: En Bronce, la fila enseña la barra hacia el umbral con el porcentaje
      Dado que el acierto sin ayuda de O1 es del <acierto>
      Cuando la persona abre la pantalla «Progreso» del dominio «ficticio»
      Entonces la fila de O1 enseña una barra llena hasta el <acierto>
      Y con la marca del umbral en el 85 %
      Y con el texto «<acierto>»

      Ejemplos:
        | acierto |
        | 45 %    |
        | 70 %    |

    @PANT-11.5 @extrapolacion
    Esquema del escenario: En Plata y en Oro, la fila enseña la fecha de la próxima prueba de retención
      Dado que O1 quedó dominado el 2026-03-02 con un acierto sin ayuda del 85 %
      Y que la persona ha hecho <pruebas> de retención de O1 y O1 sigue dominado
      Cuando la persona abre la pantalla «Progreso» del dominio «ficticio»
      Entonces la fila de O1 dice «<rango>» y «Próxima prueba: <fecha>»

      Ejemplos:
        | pruebas           | rango | fecha      |
        | ninguna prueba    | Plata | 2026-03-09 |
        | la del 2026-03-09 | Oro   | 2026-03-30 |

    @PANT-11.6 @extrapolacion
    Esquema del escenario: Fuera de Bronce, Plata y Oro, la fila no enseña ni barra ni fecha
      Dado que <objetivo> está <estado>
      Cuando la persona abre la pantalla «Progreso» del dominio «ficticio»
      Entonces la fila de <objetivo> no enseña ninguna barra ni ninguna fecha de prueba

      Ejemplos:
        | objetivo | estado                      |
        | O1       | sin practicar y abierto     |
        | O3       | cerrado                     |
        | O1       | en «Diamante»               |

    @PANT-11.7 @extrapolacion
    Esquema del escenario: Ni Hoy ni Progreso clasifican, comparan ni enseñan racha o puntos
      Cuando la persona abre la pantalla «<pantalla>»
      Entonces no ve ninguna clasificación, ninguna comparación con otras personas ni ninguna comunidad
      Y no ve ninguna racha ni ningún punto

      Ejemplos:
        | pantalla  |
        | Hoy       |
        | Progreso  |

    @PANT-11.8 @extrapolacion
    Esquema del escenario: Cada parada lleva el icono de su tema, la insignia de su rango y, al lado, el nombre y el rango escritos
      Dado que <objetivo> está <estado>
      Cuando la persona abre la pantalla «Progreso» del dominio «ficticio»
      Entonces la parada de <objetivo> lleva el icono «<icono>» dentro del círculo y <insignia>
      Y al lado dice «<nombre>» y «<texto>»

      Ejemplos:
        | objetivo | estado                  | icono     | insignia                                  | nombre             | texto         |
        | O1       | en «Bronce I»           | limites   | la insignia de Bronce con «I»             | Límites            | Bronce I      |
        | O1       | en «Bronce II»          | limites   | la insignia de Bronce con «II»            | Límites            | Bronce II     |
        | O1       | en «Bronce III»         | limites   | la insignia de Bronce con «III»           | Límites            | Bronce III    |
        | O1       | en «Plata»              | limites   | la insignia de Plata                      | Límites            | Plata         |
        | O1       | en «Oro»                | limites   | la insignia de Oro                        | Límites            | Oro           |
        | O1       | en «Diamante»           | limites   | la insignia de Diamante                   | Límites            | Diamante      |
        | O1       | sin practicar y abierto | limites   | ninguna insignia                          | Límites            | Sin practicar |
        | O3       | cerrado                 | cadena    | un candado en lugar de la insignia        | Regla de la cadena | Cerrado       |

    @PANT-11.9 @extrapolacion
    Escenario: La lista enseña cada objetivo con su icono pequeño delante del nombre
      Cuando la persona abre la pantalla «Progreso» del dominio «ficticio»
      Entonces la lista tiene tres filas: «Límites», «Derivadas» y «Regla de la cadena», en ese orden
      Y cada fila lleva el icono de su objetivo delante del nombre: «limites», «derivadas» y «cadena»
      Y la pantalla no dice «O1», «O2» ni «O3»

  @PANT-12 @evidencia-2.2 @evidencia-2.4 @extrapolacion
  Regla: Una tarjeta breve explica los rangos al empezar, una sola vez, y se puede volver a ver desde «Progreso»
    Sale en la primera apertura de una instalación nueva, justo después del aviso de que no da títulos
    (PANT-9), y no bloquea ninguna pantalla. Se da por vista al enseñarse. Desde «Progreso», un «?»
    la vuelve a abrir siempre. Su texto dice las semanas de las pruebas de retención que haya
    configuradas (MAST-7). Todo lo de aquí es decisión del autor (`docs/tickets/specs-rangos.md`).

    @PANT-12.1 @extrapolacion
    Escenario: La primera vez, la tarjeta sale después del aviso de títulos
      Dado que la instalación es nueva y la persona nunca ha abierto la aplicación
      Cuando la persona abre la aplicación
      Entonces ve el aviso de que no da títulos (PANT-9.1)
      Y justo después ve la tarjeta de los rangos

    @PANT-12.2 @extrapolacion
    Esquema del escenario: La persona va a cualquier pantalla sin hacer nada con la tarjeta
      Dado que la instalación es nueva y la persona nunca ha abierto la aplicación
      Y que la persona abre la aplicación y ve la tarjeta de los rangos
      Cuando la persona, sin hacer nada con la tarjeta, abre la pantalla «<pantalla>»
      Entonces ve la pantalla «<pantalla>»

      Ejemplos:
        | pantalla           |
        | Hoy                |
        | Sesión de práctica |
        | Ajustes            |
        | Progreso           |

    @PANT-12.3 @extrapolacion
    Escenario: La tarjeta no vuelve a salir al abrir la aplicación otra vez
      Dado que la persona abrió la aplicación por primera vez y vio la tarjeta de los rangos
      Cuando la persona abre la aplicación otra vez
      Entonces no ve la tarjeta de los rangos

    @PANT-12.4 @extrapolacion
    Escenario: La tarjeta no vuelve a salir tras un reinicio del servidor
      Dado que la persona abrió la aplicación por primera vez y vio la tarjeta de los rangos
      Cuando se reinicia el servidor
      Y la persona abre la aplicación
      Entonces no ve la tarjeta de los rangos

    @PANT-12.5 @extrapolacion
    Esquema del escenario: La tarjeta dice los rangos con las semanas de retención configuradas
      Dado que las semanas de retención diferida configuradas son <semanas>
      Cuando la persona ve la tarjeta de los rangos
      Entonces la tarjeta dice «Cada objetivo tiene un rango que dice cómo lo dominas hoy. Bronce: lo estás practicando, con tres niveles según tu acierto. Plata: lo dominas. Oro: lo sigues dominando en la prueba de <primera>. Diamante: lo sigues dominando en la prueba de <ultima>. Si dejas de dominarlo, vuelve a Bronce. Cada dominio tiene su fase: Novato, Intermedio, Avanzado y Experto. Los rangos son solo tuyos: no se comparan con nadie.»

      Ejemplos:
        | semanas | primera   | ultima    |
        | 1 y 4   | 1 semana  | 4 semanas |
        | 2 y 8   | 2 semanas | 8 semanas |

    @PANT-12.6 @extrapolacion
    Esquema del escenario: «Progreso» vuelve a abrir la tarjeta con su «?», la haya visto o no
      Dado que la persona <vista> la tarjeta de los rangos
      Cuando la persona abre la pantalla «Progreso» del dominio «ficticio»
      Y toca el «?»
      Entonces ve la tarjeta de los rangos con el mismo texto

      Ejemplos:
        | vista          |
        | ya vio         |
        | nunca ha visto |

  @PANT-13 @evidencia-2.2 @extrapolacion
  Regla: Los rangos y las fases tienen cada uno su color, y se leen en los cuatro temas, en claro y en oscuro
    Los cuatro rangos (Bronce, Plata, Oro y Diamante), el gris de «sin rango» y las cuatro fases
    (Novato, Intermedio, Avanzado y Experto) llevan un color cada uno. Cada texto sobre ellos llega
    al contraste mínimo, y los colores de un grupo se distinguen entre sí con visión normal,
    deuteranopia y protanopia, con la distancia de la comprobación de PANT-6. Es decisión del autor:
    el plan §17.1 pide esa accesibilidad a todo color con significado.

    Antecedentes:
      Dado que el contraste mínimo del texto configurado es 4,5:1
      Y que la distancia mínima de color por daltonismo configurada es 8

    @PANT-13.1 @extrapolacion
    Esquema del escenario: Los colores de los rangos y de las fases se leen y se distinguen en cada tema y modo
      Cuando la aplicación pinta el tema «<tema>» en modo «<modo>»
      Entonces el texto sobre cada color de rango y de fase llega al contraste mínimo
      Y los cuatro colores de rango y el gris de «sin rango» están separados entre sí por la distancia mínima de daltonismo
      Y los cuatro colores de fase están separados entre sí por la distancia mínima de daltonismo

      Ejemplos:
        | tema    | modo    |
        | Base    | claro   |
        | Base    | oscuro  |
        | Mar     | claro   |
        | Mar     | oscuro  |
        | Arcilla | claro   |
        | Arcilla | oscuro  |
        | Prado   | claro   |
        | Prado   | oscuro  |

  @PANT-14 @extrapolacion
  Regla: Un objetivo se nombra en todas las pantallas por su nombre corto, nunca por su id
    Un id como «O1» es un dato interno: no le dice nada a la persona. Toda pantalla que nombra un
    objetivo, también los textos para lectores de pantalla y el documento que se descarga para leer
    (MATE-9), dice su nombre corto (MATE-10), con el icono de su tema donde la pantalla lleva iconos.
    Mientras un objetivo no tiene nombre ni propuesta (MATE-10.14, o antes de que llegue la de la IA),
    se nombra por su instrucción recortada, con el icono «tema-general». La instrucción, con los saltos
    de línea y los espacios seguidos como un solo espacio y sin los de los extremos, se queda entera si
    tiene como mucho los caracteres de config/parametros/longitud_maxima_nombre_objetivo.json, los
    mismos que el nombre. Si tiene más, se corta antes de la primera palabra que no cabe y se le añade
    «…», que cuenta como un carácter más: el recorte, con «…», no pasa de ese límite. Si ni la primera
    palabra cabe, se corta dentro de ella. Los ficheros de datos no son pantallas y siguen con el id:
    los CSV de la instrumentación (INST), contenido/ y las etiquetas de Anki (MATE-9), que no admiten
    espacios. Todo es decisión del dueño (07-12-2026, `docs/tickets/specs-icono-objetivo.md`) y
    extrapolación del autor.

    Antecedentes:
      Dado que los objetivos O1, O2 y O3 se llaman «Límites», «Derivadas» y «Regla de la cadena», con los iconos «limites», «derivadas» y «cadena»

    @PANT-14.1 @extrapolacion
    Esquema del escenario: Cada pantalla nombra el objetivo por su nombre y no por su id
      Dado que <situación>
      Cuando la persona <acción>
      Entonces <dónde> dice «<texto>»
      Y no dice «O2»

      Ejemplos:
        | situación                                                    | acción                                                  | dónde                                    | texto                                   |
        | O2 es el objetivo actual y la persona no ha visto su instrucción | empieza una sesión de práctica de «ficticio»        | el título de la instrucción              | Derivadas                               |
        | la instrucción de O2 tiene diagrama                          | ve la instrucción de O2 en una sesión de práctica       | la descripción del diagrama              | Diagrama de la instrucción de Derivadas |
        | O2 tiene un ejemplo resuelto                                 | ve el ejemplo resuelto de O2 en una sesión de práctica  | el título del ejemplo resuelto           | Derivadas                               |
        | O2 tiene un ejemplo resuelto con autoexplicación             | llega a la autoexplicación de O2                        | el título de la autoexplicación          | Derivadas                               |
        | contenido/borradores/ficticio.json tiene el ítem I7 de O2, pendiente | abre la revisión del material de «ficticio»     | el título del grupo de I7                | Derivadas                               |
        | el último bucle semanal midió el acierto de O2               | ve el paso 1 del bucle semanal                          | la fila del acierto de O2                | Derivadas                               |
        | contenido/ficticio.json tiene aprobado O2                    | descarga «ficticio» para leer                           | el título de la sección de O2            | Derivadas                               |

    @PANT-14.2 @extrapolacion
    Esquema del escenario: Un objetivo sin nombre ni propuesta se nombra por su instrucción recortada, con el icono de tema general
      Dado que O2 no tiene nombre, ni icono, ni ninguna propuesta de nombre y de icono
      Y que la instrucción de O2 es «Calcula la derivada de un producto de dos funciones con la regla del producto.»
      Cuando la persona abre <pantalla>
      Entonces <dónde> dice «Calcula la derivada de un…», con el icono «tema-general»
      Y no dice «O2»

      Ejemplos:
        | pantalla                                      | dónde                         |
        | la pantalla «Progreso» del dominio «ficticio» | la parada y la fila de O2     |
        | la instrucción de O2 en una sesión de práctica | el título de la instrucción  |

    @PANT-14.3 @extrapolacion
    Esquema del escenario: La instrucción se queda entera si cabe en 30 caracteres, y si no se corta antes de la palabra que no cabe, con «…»
      Dado que la longitud máxima configurada del nombre de un objetivo es de 30 caracteres
      Y que O2 no tiene nombre, ni icono, ni ninguna propuesta de nombre y de icono
      Y que la instrucción de O2 es «<instrucción>»
      Cuando la persona abre la pantalla «Progreso» del dominio «ficticio»
      Entonces la fila de O2 dice «<nombre>», con el icono «tema-general»

      Ejemplos:
        | instrucción                                                                    | nombre                         |
        | Deriva polinomios.                                                             | Deriva polinomios.             |
        | Halla el límite de un cociente                                                 | Halla el límite de un cociente |
        | Halla el límite de un cociente.                                                | Halla el límite de un…         |
        | Calcula la derivada de un producto de dos funciones con la regla del producto. | Calcula la derivada de un…     |
