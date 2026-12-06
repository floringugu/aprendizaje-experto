# language: es
@PANT @extrapolacion
Característica: Servidor y pantallas
  La aplicación corre como un servidor en el PC y la persona entra desde el móvil por la wifi de
  casa (plan §17). Esta área es el servidor, el emparejamiento por QR, la persistencia del estado y
  los ajustes. Las pantallas de cada área (diagnóstico, práctica, dominio, material y plan) cumplen
  las reglas de esas áreas; cada área nueva añade las suyas. Todo lo de aquí es decisión del autor:
  el informe no dice nada de la interfaz ni de dónde se guarda el progreso.

  Antecedentes:
    Dado el dominio de prueba «ficticio» con los objetivos O1, O2 y O3, en ese orden

  @PANT-1 @extrapolacion
  Regla: Sin emparejar no se entra, y la clave del QR es de un solo uso
    El servidor no usa HTTPS: el emparejamiento solo evita que otro dispositivo de la wifi de casa
    vea o cambie el progreso (plan §17.5).

    Antecedentes:
      Dado que el servidor está en marcha y el PC muestra un QR con una clave de un solo uso

    @PANT-1.1 @extrapolacion
    Escenario: El QR lleva la dirección del servidor y la clave
      Cuando se lee el texto del QR
      Entonces el texto es la dirección del servidor con la clave de un solo uso

    @PANT-1.2 @extrapolacion
    Esquema del escenario: Un dispositivo sin emparejar no ve ninguna pantalla
      Cuando un dispositivo sin emparejar pide la pantalla «<pantalla>»
      Entonces el servidor no se la muestra
      Y la respuesta no contiene ningún dato del progreso

      Ejemplos:
        | pantalla           |
        | Hoy                |
        | Sesión de práctica |
        | Ajustes            |

    @PANT-1.3 @extrapolacion
    Escenario: La clave del QR empareja el dispositivo
      Cuando un móvil entra con la clave del QR
      Entonces el móvil queda emparejado
      Y puede pedir la pantalla «Hoy» sin repetir la clave

    @PANT-1.4 @extrapolacion
    Escenario: Una clave que no es la del QR no empareja
      Cuando un móvil entra con una clave que no es la del QR
      Entonces el móvil no queda emparejado
      Y no ve ninguna pantalla

    @PANT-1.5 @extrapolacion
    Escenario: La clave no se puede usar dos veces
      Dado que un móvil se emparejó con la clave del QR
      Cuando otro dispositivo entra con esa misma clave
      Entonces el otro dispositivo no queda emparejado
      Y no ve ninguna pantalla

  @PANT-2 @extrapolacion
  Regla: El progreso sobrevive a un reinicio del servidor
    Los intentos se guardan al declarar la confianza, que es cuando el intento está completo (CALI-1.1) y antes de que la persona vea el feedback. Un reintento (RECU-6) no declara confianza: se guarda al responderlo, también antes del feedback.

    @PANT-2.1 @extrapolacion
    Escenario: Tras un reinicio siguen los intentos, el dominio, la fase y los repasos
      Dado que la persona respondió 20 ítems de O1 y declaró su confianza en cada uno
      Y que O1, O2 y O3 están dominados y la fase es «intermedio»
      Y que hay un repaso de I1 de O1 programado para el 2026-03-09
      Cuando se reinicia el servidor
      Y la persona abre la pantalla «Hoy»
      Entonces O1 tiene 20 intentos registrados
      Y O1, O2 y O3 siguen dominados y la fase sigue siendo «intermedio»
      Y el repaso de I1 de O1 sigue programado para el 2026-03-09

    @PANT-2.2 @extrapolacion
    Escenario: El intento se guarda al declarar la confianza, antes del feedback
      Dado que la persona responde I1 de O1 y declara su confianza
      Cuando se reinicia el servidor sin que la persona haya visto el feedback de I1
      Entonces O1 tiene 1 intento registrado
      Y es el intento de I1

    @PANT-2.3 @extrapolacion
    Escenario: Una respuesta sin confianza declarada no se guarda, salvo un reintento
      Dado que la persona responde I1 de O1 sin declarar su confianza
      Cuando se reinicia el servidor
      Entonces O1 no tiene ningún intento registrado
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
    el del oscuro como en los temas base. Los temas personales son de la instalación: no hay cuentas
    ni perfiles (plan §0).

    @PANT-5.1 @extrapolacion
    Escenario: El editor parte de un tema base y enseña sus colores
      Cuando la persona empieza un tema personal a partir de «Mar»
      Entonces el editor muestra el fondo, el acento y los bloques de «Mar»
      Y se puede partir de cualquiera de los cuatro temas base

    @PANT-5.2 @extrapolacion
    Escenario: El editor deja cambiar el fondo, el acento y los bloques, y nada más
      Cuando la persona empieza un tema personal a partir de «Arcilla»
      Entonces puede cambiar el fondo, el acento y los bloques
      Y no puede cambiar el acierto, el fallo, la fuente, los tamaños ni las formas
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
