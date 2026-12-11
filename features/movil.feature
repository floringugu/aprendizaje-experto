# language: es
@MOVI @extrapolacion
Característica: App del móvil: entrar en la nube, la cola de la IA, practicar sin conexión, sincronizar, redactar y revisar material desde el móvil y avisar
  El 08-12-2026 el dueño pidió una app nativa para el móvil, y el 11-12-2026 decidió su arquitectura
  (`docs/tickets/specs-movil.md`, «Decisiones del dueño (11-12-2026)»). En la versión 1 la persona
  practica en el móvil, también sin conexión, con las reglas de siempre, y el progreso vive en el
  móvil. La copia del progreso, el material aprobado y la cola de peticiones a la IA están en la
  nube, Firebase Firestore, con el plan gratuito, que no ejecuta código propio. Un servicio del PC
  del dueño abre él la conexión con la nube, oye la cola, hace cada petición con la IA del PC y deja
  el resultado en la nube. El PC no abre ningún puerto ni tiene dirección pública. Con el PC
  apagado, practicar y sincronizar siguen igual, y las peticiones esperan en la cola: la
  corrección de las preguntas abiertas, la redacción de material de un PDF que se sube desde el
  móvil y las decisiones de la persona al revisar en el móvil lo redactado. La app programa en el
  móvil los avisos de los repasos del día y del bucle semanal. Las tareas, el examen final y los
  avisos al instante («Corrección lista», «Borrador listo») quedan para la versión 2.

  Todo lo de aquí es decisión del dueño y del autor: el informe no dice nada de la nube, de la
  sincronización, del móvil ni de los avisos del sistema. Tres reglas se apoyan en parte en el
  informe. La corrección de las preguntas abiertas que llega por la cola (MOVI-3), en la
  recuperación con feedback correctivo (sección 2.2 y tabla de la sección 3). Los avisos de los repasos, en el disparador fijo de inicio de sesión de las intenciones
  de implementación (sección 2.4 y tabla de la sección 3, bien establecido en conducta general);
  que un aviso del sistema haga el papel de la intención que forma la persona, el informe no lo
  dice. Y que su texto no hable de rachas ni de puntos, en lo que el informe dice de ellos
  (sección 2.7): de las rachas, no hay evidencia de que mejoren el aprendizaje; de los puntos, no se
  sabe qué parte del efecto de la gamificación es suya, y puntos y tablas suben la cantidad, no la
  calidad.

  Antecedentes:
    Dado el dominio de prueba «ficticio» con los objetivos O1, O2 y O3, en ese orden

  @MOVI-1 @extrapolacion
  Regla: Solo la cuenta del dueño lee y escribe en la nube, y solo el servicio del PC escribe el material y los resultados
    La app entra en la nube con la cuenta de Google del dueño, y el servicio del PC con una cuenta
    de servicio cuya clave es un fichero del PC, fuera del repositorio (respuesta del dueño del
    11-12-2026, `docs/tickets/specs-movil.md`). Como la nube no ejecuta código propio, lo que cada
    uno puede leer y escribir lo deciden sus reglas de seguridad, que solo dejan pasar a la cuenta
    del dueño. La app escribe la copia del progreso, sus peticiones a la cola y los trozos del PDF de
    una petición de redactar (MOVI-9), y lee el material y los resultados de sus peticiones. El material y los resultados solo los escribe el servicio del PC:
    así nadie con el móvil en la mano puede fabricar una corrección ni cambiar el material aprobado.

    @MOVI-1.1 @extrapolacion
    Esquema del escenario: Sin la cuenta del dueño, la nube no deja leer ni escribir nada
      Dado que la copia del progreso de la nube tiene 20 intentos de O1
      Y que el servicio del PC publicó el material de «ficticio»
      Cuando <quién> intenta «<acción>»
      Entonces la nube no se lo permite
      Y la copia del progreso de la nube sigue teniendo 20 intentos de O1
      Y la cola de la IA no tiene ninguna petición
      Y la nube no tiene ningún trozo de «libro.pdf»

      Ejemplos:
        | quién                                    | acción                            |
        | una app que no ha entrado en la nube     | leer la copia del progreso        |
        | una app que no ha entrado en la nube     | mandar su copia del progreso      |
        | una app que no ha entrado en la nube     | leer el material                  |
        | una app que no ha entrado en la nube     | pedir a la IA que corrija I8      |
        | una app que no ha entrado en la nube     | subir un trozo de «libro.pdf»     |
        | una app que entró con otra cuenta        | leer la copia del progreso        |
        | una app que entró con otra cuenta        | mandar su copia del progreso      |
        | una app que entró con otra cuenta        | leer el material                  |
        | una app que entró con otra cuenta        | pedir a la IA que corrija I8      |
        | una app que entró con otra cuenta        | subir un trozo de «libro.pdf»     |

    @MOVI-1.2 @extrapolacion
    Escenario: Con la cuenta del dueño, la app manda su copia y sus peticiones y lee el material
      Dado que la app entró con la cuenta del dueño
      Y que el servicio del PC publicó el material de «ficticio»
      Cuando la app manda su copia del progreso con 20 intentos de O1
      Y pide a la IA que corrija I8
      Entonces la copia del progreso de la nube tiene 20 intentos de O1
      Y la petición de corregir I8 está en la cola de la IA
      Y la app tiene el material de «ficticio»

    @MOVI-1.3 @extrapolacion
    Esquema del escenario: Ni con la cuenta del dueño escribe la app el material ni los resultados
      Dado que la app entró con la cuenta del dueño
      Y que el servicio del PC publicó el material de «ficticio»
      Y que la petición de corregir I8 está en la cola de la IA, sin resultado
      Cuando la app intenta «<acción>»
      Entonces la nube no se lo permite
      Y el material de la nube no tiene el ítem I99
      Y la petición de corregir I8 sigue en la cola, sin resultado

      Ejemplos:
        | acción                                        |
        | añadir el ítem I99 de O1 al material          |
        | escribir el resultado de la petición de I8    |
        | marcar como hecha la petición de I8           |

  @MOVI-2 @extrapolacion
  Regla: Las peticiones a la IA esperan en la cola de la nube hasta que el servicio del PC las hace
    La app escribe cada petición en la cola y sigue: practicar no espera a la IA. Mientras está
    encendido, el servicio del PC oye la cola y hace cada petición en cuanto llega; al arrancar, hace
    las que esperaban, de la más antigua a la más nueva. Las hace con la IA del PC, la suscripción de
    Claude Code del dueño (plan §0 y §17.6), y deja el resultado en la nube. Con el PC apagado, la
    petición espera sin límite de tiempo. Una petición hecha sin conexión sale del móvil cuando
    vuelve la conexión. Hay un solo servicio, así que una petición que dejó a medias se rehace al
    arrancar, salvo una decisión de revisar que ya se aplicó, que no se aplica dos veces
    (MOVI-10.13), y cada petición tiene un solo resultado. «PC apagado» quiere decir aquí que el
    servicio del PC no está en marcha: la web del PC puede estarlo. El servicio solo hace los tipos de petición
    que conoce. En la versión 1, corregir una pregunta abierta (MOVI-3) y redactar material de un
    PDF (MOVI-9), con su petición a la IA de siempre (`config/peticion-ia.md`); y revisar un
    borrador (MOVI-10), que no es una petición a la IA: la cola de la IA lleva también las
    decisiones de la revisión del móvil, y el servicio las aplica sin la IA. Las peticiones hechas y sus resultados se
    quedan en la nube: en la versión 1 no se borran (respuesta del dueño del 11-12-2026). Medido el
    06-12-2026 en `pant-cierre`, generar ítems de un PDF de un párrafo tardó unos 20 s con la IA del PC, y la ida
    y vuelta por la nube tarda menos de 1 s (decisión 4 del 11-12-2026).

    Antecedentes:
      Dado que la app entró con la cuenta del dueño
      Y que O1 tiene las preguntas abiertas I8 e I9

    @MOVI-2.1 @extrapolacion
    Escenario: Con el PC apagado, la petición espera en la cola y la app lo dice
      Dado que el servicio del PC está apagado
      Cuando la app pide a la IA que corrija I8
      Entonces la petición de corregir I8 está en la cola de la IA, sin resultado
      Y la app dice «La corrección llegará cuando el PC esté encendido.» junto a I8

    @MOVI-2.2 @extrapolacion
    Escenario: Al arrancar, el servicio hace las peticiones que esperaban, de la más antigua a la más nueva
      Dado que el servicio del PC está apagado
      Y que la app pidió a la IA que corrigiera I8 y después I9
      Cuando el servicio del PC arranca
      Entonces el servicio pide a la IA del PC la corrección de I8 y después la de I9
      Y las peticiones de I8 y de I9 tienen cada una su resultado en la nube
      Y la app tiene el resultado de I8 y el de I9

    @MOVI-2.3 @extrapolacion
    Escenario: Con el servicio en marcha, la petición se hace sin que nadie toque el PC
      Dado que el servicio del PC está en marcha
      Cuando la app pide a la IA que corrija I8
      Entonces el servicio pide a la IA del PC la corrección de I8
      Y la petición de corregir I8 tiene su resultado en la nube

    @MOVI-2.4 @extrapolacion
    Escenario: Una petición hecha sin conexión sale del móvil una sola vez, al volver la conexión
      Dado que el servicio del PC está en marcha
      Y que no hay conexión con la nube
      Cuando la app pide a la IA que corrija I8
      Y vuelve la conexión
      Entonces la cola de la IA tiene una sola petición de corregir I8
      Y la petición de corregir I8 tiene su resultado en la nube

    @MOVI-2.5 @extrapolacion
    Escenario: Una petición que el servicio dejó a medias se rehace al arrancar y tiene un solo resultado
      Dado que el servicio del PC empezó la corrección de I8 y se apagó antes de dejar su resultado
      Cuando el servicio del PC arranca
      Entonces el servicio pide a la IA del PC la corrección de I8 otra vez
      Y la petición de corregir I8 tiene un solo resultado

    @MOVI-2.6 @extrapolacion
    Escenario: Una petición que ya tiene su resultado no se hace otra vez
      Dado que la petición de corregir I8 ya tiene su resultado en la nube
      Cuando el servicio del PC arranca
      Entonces el servicio no pide a la IA del PC la corrección de I8

    @MOVI-2.7 @extrapolacion
    Escenario: Si la IA del PC falla, el resultado lo dice y la petición sale de la cola
      Dado que el servicio del PC está en marcha
      Y que la IA del PC no responde
      Cuando la app pide a la IA que corrija I8
      Entonces la petición de corregir I8 tiene un resultado que dice que la IA no pudo hacerla
      Y la petición de corregir I8 ya no espera en la cola
      Y la petición de corregir I8 sigue en la nube, con su resultado

    @MOVI-2.8 @extrapolacion
    Escenario: Una petición de un tipo que el servicio no conoce no llega a la IA
      Dado que el servicio del PC está en marcha
      Cuando llega a la cola una petición del tipo «ejecutar una orden»
      Entonces el servicio no pide nada a la IA del PC
      Y la petición tiene un resultado que dice que su tipo no existe

    @MOVI-2.9 @extrapolacion
    Escenario: El servicio del PC recibe las peticiones sin escuchar en ningún puerto
      Dado que el servicio del PC está en marcha
      Cuando la app pide a la IA que corrija I8
      Entonces la petición de corregir I8 tiene su resultado en la nube
      Y el servicio del PC no escucha en ningún puerto

  @MOVI-3 @evidencia-2.2 @evidencia-3 @extrapolacion
  Regla: La corrección de una pregunta abierta llega por la cola, y su intento cuenta cuando llega
    Las preguntas abiertas de la práctica las corrige la IA (RECU-7). En el móvil, la persona
    responde y declara su confianza antes de ver la corrección, como siempre (RECU-7.4), y la app
    pide la corrección a la cola. Mientras no llega, la pregunta no tiene intento, como la que la IA
    no pudo corregir (RECU-7.8), y la sesión sigue con el ítem siguiente. Cuando llega el resultado,
    con las correcciones de la IA, la app decide con las reglas de siempre si es acierto, fallo o
    nota dudosa (RECU-7.5 y RECU-7.6), registra el intento con la fecha en que la persona respondió
    y le enseña la corrección como en RECU-7.9; si es dudosa, con «Nota dudosa: no cuenta para el
    dominio». Si llega durante la sesión y es un fallo, la pregunta vuelve en la misma sesión
    (RECU-7.10): el reintento no pide la confianza y su corrección vuelve a ir por la cola. Si llega
    después, el fallo cuenta y la pregunta vuelve con los repasos de siempre. El progreso solo lo
    escribe el móvil: el servicio del PC devuelve las correcciones, no el intento.

    Que la corrección pueda llegar días después de responder, con el PC apagado, es decisión del
    dueño (11-12-2026). El informe pide la recuperación con feedback correctivo (sección 2.2 y tabla
    de la sección 3), pero no dice cuánto puede tardar ese feedback: esperar al PC es extrapolación
    del autor.

    Antecedentes:
      Dado que la app entró con la cuenta del dueño
      Y que O1 tiene la pregunta abierta I8, cuya rúbrica tiene el criterio «Argumento» con los niveles 0, 1 y 2
      Y que en «Argumento» basta el nivel 2 para acertar I8

    @MOVI-3.1 @extrapolacion
    Escenario: Responder una pregunta abierta pide su corrección, no registra intento y la sesión sigue
      Dado que el servicio del PC está apagado
      Y que la sesión tiene I8 y después I1 y I2 de O1
      Cuando la persona responde a I8 y declara su confianza
      Entonces la petición de corregir I8 está en la cola de la IA
      Y I8 no tiene ningún intento registrado en el móvil
      Y el siguiente ítem que se le presenta es I1

    @MOVI-3.2 @extrapolacion
    Esquema del escenario: Al llegar la corrección, el intento cuenta con las reglas de siempre y con la fecha de la respuesta
      Dado que la persona respondió a I8 el 2026-03-09 y declaró su confianza
      Y que la petición de corregir I8 está en la cola de la IA
      Cuando llega el 2026-03-12 su resultado, con los niveles <niveles> en «Argumento»
      Entonces <intento>

      Ejemplos:
        | niveles  | intento                                                          |
        | 2, 2 y 1 | I8 tiene un acierto registrado en el móvil con la fecha 2026-03-09 |
        | 1, 2 y 1 | I8 tiene un fallo registrado en el móvil con la fecha 2026-03-09   |
        | 0, 2 y 1 | I8 es «nota dudosa» y no tiene ningún intento registrado en el móvil |

    @MOVI-3.3 @extrapolacion
    Escenario: Si la IA no pudo corregir, la pregunta queda sin intento y la app lo dice
      Dado que la persona respondió a I8 y declaró su confianza
      Cuando llega el resultado de la petición de corregir I8, que dice que la IA no pudo hacerla
      Entonces I8 no tiene ningún intento registrado en el móvil
      Y la app le indica que no se ha podido corregir I8

    @MOVI-3.4 @extrapolacion
    Escenario: Una corrección que llega con la app cerrada cuenta al abrirla
      Dado que la persona respondió a I8 el 2026-03-09, declaró su confianza y cerró la app
      Y que el servicio del PC dejó en la nube el resultado de I8, con los niveles 2, 2 y 2 en «Argumento»
      Cuando la persona abre la app
      Entonces I8 tiene un acierto registrado en el móvil con la fecha 2026-03-09
      Y la persona puede consultar la corrección de I8, como en RECU-7.9

    @MOVI-3.5 @extrapolacion
    Escenario: Un fallo que llega durante la sesión hace volver la pregunta en la misma sesión
      Dado que el servicio del PC está en marcha
      Y que la sesión tiene I8 y después I1, I2 e I3 de O1
      Cuando la persona responde a I8 y declara su confianza
      Y llega su resultado, con los niveles 1, 1 y 1 en «Argumento», mientras responde a I1
      Entonces I8 tiene un fallo registrado en el móvil
      Y I8 se le presenta otra vez en la misma sesión

    @MOVI-3.6 @extrapolacion
    Escenario: El reintento de una pregunta fallada no pide la confianza y su corrección vuelve a ir por la cola
      Dado que el servicio del PC está en marcha
      Y que la persona falló I8 en su primer intento de la sesión, con la corrección llegada por la cola
      Cuando se le presenta I8 otra vez y responde de nuevo
      Entonces no se le pide que declare su confianza
      Y la cola de la IA tiene una petición nueva de corregir I8

  @MOVI-4 @extrapolacion
  Regla: Sin conexión se practica con las reglas de siempre
    La app usa la misma lógica que el PC (`src/dominio/` y `src/aplicacion/`), sin copiarla: los
    repasos del día, el dominio, la fase y los rangos salen de las mismas reglas con los mismos
    datos. Lo que la persona practica se guarda en el móvil, con las mismas reglas de guardado que
    PANT-2. Para practicar sin conexión hace falta haber recogido el material de la nube al menos una
    vez.

    @MOVI-4.1 @extrapolacion
    Escenario: Sin conexión, los repasos del día son los que daría el PC con los mismos datos
      Dado que la app recogió el material de «ficticio» y tiene el progreso de la persona
      Y que hay repasos de I1, I2 y I3 de O1 programados para el 2026-03-09
      Y que no hay conexión con la nube
      Cuando la persona abre la sesión de repasos el 2026-03-09
      Entonces los ítems de la sesión son I1, I2 e I3 de O1
      Y son los mismos, en el mismo orden, que da la lógica de siempre con esos datos

    @MOVI-4.2 @extrapolacion
    Escenario: Lo practicado sin conexión sobrevive al cierre de la app
      Dado que la app recogió el material de «ficticio»
      Y que no hay conexión con la nube
      Y que la persona respondió 20 ítems de O1 y declaró su confianza en cada uno
      Cuando se cierra la app y se abre otra vez
      Entonces O1 tiene 20 intentos registrados en el móvil

    @MOVI-4.3 @extrapolacion
    Escenario: Una respuesta sin confianza declarada no se guarda, como en el PC, salvo un reintento
      Dado que la app recogió el material de «ficticio»
      Y que la persona responde I1 de O1 sin declarar su confianza
      Cuando se cierra la app y se abre otra vez
      Entonces O1 no tiene ningún intento registrado en el móvil

    @MOVI-4.4 @extrapolacion
    Escenario: Los ajustes se cambian sin conexión y se conservan
      Dado que no hay conexión con la nube
      Y que la persona cambia el tema a «Mar», el modo a «oscuro» y apaga la vibración
      Cuando se cierra la app y se abre otra vez
      Entonces el tema es «Mar», el modo es «oscuro» y la vibración está apagada

    @MOVI-4.5 @extrapolacion
    Escenario: Sin haber recogido nunca el material, la app dice que hace falta conectarse una vez
      Dado que la app entró con la cuenta del dueño y nunca ha recogido material
      Y que no hay conexión con la nube
      Cuando la persona abre la sesión de repasos
      Entonces la app dice que para empezar tiene que conectarse a internet una vez
      Y no le presenta ningún ítem

  @MOVI-5 @extrapolacion
  Regla: Sincronizar sube a la nube la copia del progreso y baja el material que publicó el PC
    El progreso del móvil es el que manda: la copia que sube sustituye a la de la nube. El material
    lo publica en la nube el servicio del PC: el aprobado (`contenido/<dominio>.json`), al arrancar
    y cada vez que cambia. Los borradores sin aprobar no entran en el material (PLAN-4, MATE-6): al
    móvil solo vuelven, como resultado de su petición, los que pidió él (MOVI-9), que se revisan
    allí (MOVI-10). Sincronizar
    no necesita el PC: con el PC apagado, la copia sube y baja el material que ya estaba publicado.
    La app sincroniza sola al abrirse si hay conexión, y la persona puede sincronizar a mano. Sin
    conexión, la copia espera en el móvil y sube sola cuando vuelve la conexión. Un móvil que entra
    sin progreso recupera la copia de la nube en vez de pisarla.

    Antecedentes:
      Dado que la app entró con la cuenta del dueño

    @MOVI-5.1 @extrapolacion
    Escenario: La copia de la nube pasa a ser la del móvil
      Dado que la persona respondió 20 ítems de O1 en el móvil y declaró su confianza en cada uno
      Y que O1, O2 y O3 están dominados y la fase es «intermedio» en el móvil
      Y que hay un repaso de I1 de O1 programado para el 2026-03-09 en el móvil
      Y que la copia del progreso de la nube tiene 10 intentos de O1
      Cuando la app sincroniza
      Entonces la copia del progreso de la nube tiene 20 intentos de O1
      Y en la copia del progreso de la nube, O1, O2 y O3 están dominados y la fase es «intermedio»
      Y en la copia del progreso de la nube, el repaso de I1 de O1 está programado para el 2026-03-09

    @MOVI-5.2 @extrapolacion
    Escenario: Sincronizar dos veces seguidas no cambia nada la segunda vez
      Dado que la persona respondió 20 ítems de O1 en el móvil y declaró su confianza en cada uno
      Y que la app sincronizó
      Cuando la app sincroniza otra vez sin que la persona haya practicado
      Entonces la copia del progreso de la nube sigue teniendo 20 intentos de O1
      Y el móvil sigue teniendo 20 intentos de O1

    @MOVI-5.3 @extrapolacion
    Escenario: La app recoge el material que publicó el PC y no toca el progreso
      Dado que la persona respondió 20 ítems de O1 en el móvil y declaró su confianza en cada uno
      Y que desde la última sincronización el PC publicó el objetivo O4 con los ítems I40, I41 e I42
      Cuando la app sincroniza
      Entonces el móvil tiene el objetivo O4 con los ítems I40, I41 e I42
      Y el móvil sigue teniendo 20 intentos de O1

    @MOVI-5.4 @extrapolacion
    Escenario: Los borradores sin aprobar no entran en el material
      Dado que el servicio del PC está en marcha
      Y que contenido/borradores/ficticio.json tiene, sin aprobar, el objetivo O5 y el ítem I50 de O1
      Cuando la app sincroniza
      Entonces el material de la nube no tiene el objetivo O5 ni el ítem I50
      Y el material del móvil no tiene el objetivo O5 ni el ítem I50

    @MOVI-5.5 @extrapolacion
    Escenario: Un corte a mitad de sincronizar no deja nada a medias
      Dado que la persona respondió 20 ítems de O1 en el móvil y declaró su confianza en cada uno
      Y que la copia del progreso de la nube tiene 10 intentos de O1
      Cuando la app sincroniza y la conexión se corta antes de terminar
      Entonces la copia del progreso de la nube sigue teniendo 10 intentos de O1
      Y el móvil sigue teniendo 20 intentos de O1
      Y al volver la conexión, la copia del progreso de la nube tiene 20 intentos de O1

    @MOVI-5.6 @extrapolacion
    Escenario: Al abrir la app con conexión, sincroniza sin que la persona haga nada
      Dado que la persona respondió 20 ítems de O1 en el móvil sin sincronizar
      Y que hay conexión con la nube
      Cuando la persona abre la app
      Entonces la copia del progreso de la nube tiene 20 intentos de O1

    @MOVI-5.7 @extrapolacion
    Escenario: Sin conexión, la copia espera en el móvil y la persona sigue practicando
      Dado que la persona respondió 20 ítems de O1 en el móvil y declaró su confianza en cada uno
      Y que la copia del progreso de la nube tiene 10 intentos de O1
      Y que no hay conexión con la nube
      Cuando la persona sincroniza a mano
      Entonces la app dice que la copia se subirá cuando haya conexión
      Y la copia del progreso de la nube sigue teniendo 10 intentos de O1
      Y el móvil sigue teniendo 20 intentos de O1
      Y la persona puede abrir la sesión de repasos

    @MOVI-5.8 @extrapolacion
    Escenario: La copia que esperaba sin conexión sube sola al volver la conexión
      Dado que la persona sincronizó a mano sin conexión con 20 intentos de O1 en el móvil
      Y que la copia del progreso de la nube tiene 10 intentos de O1
      Cuando vuelve la conexión
      Entonces la copia del progreso de la nube tiene 20 intentos de O1

    @MOVI-5.9 @extrapolacion
    Escenario: Con el PC apagado, la copia sube y baja el material que ya estaba publicado
      Dado que el servicio del PC publicó el material de «ficticio» y después se apagó
      Y que la persona respondió 20 ítems de O1 en el móvil y declaró su confianza en cada uno
      Y que el móvil no tiene material
      Cuando la app sincroniza
      Entonces la copia del progreso de la nube tiene 20 intentos de O1
      Y el móvil tiene el material de «ficticio»

    @MOVI-5.10 @extrapolacion
    Escenario: Aprobar material en el PC lo publica en la nube
      Dado que el servicio del PC está en marcha
      Cuando la persona aprueba en el PC el objetivo O4 con los ítems I40, I41 e I42
      Entonces el material de la nube tiene el objetivo O4 con los ítems I40, I41 e I42

    @MOVI-5.11 @extrapolacion
    Escenario: El material aprobado con el servicio apagado se publica al arrancar
      Dado que el servicio del PC está apagado
      Y que contenido/ficticio.json tiene el objetivo O4, que el material de la nube no tiene
      Cuando el servicio del PC arranca
      Entonces el material de la nube tiene el objetivo O4

    @MOVI-5.12 @extrapolacion
    Esquema del escenario: La pantalla de sincronizar dice cuándo fue la última vez y qué pasó
      Dado que la última sincronización fue el 2026-03-02 y su resultado fue «<resultado>»
      Cuando la persona abre la pantalla de sincronizar
      Entonces ve que la última sincronización fue el 2026-03-02
      Y ve el resultado «<resultado>»

      Ejemplos:
        | resultado                                     |
        | terminó                                       |
        | sin conexión: la copia se subirá al volver    |

    @MOVI-5.13 @extrapolacion
    Escenario: Un móvil que entra sin progreso recupera la copia de la nube y no la pisa
      Dado que la copia del progreso de la nube tiene 20 intentos de O1
      Y que la app acaba de entrar con la cuenta del dueño en un móvil sin progreso
      Cuando la app sincroniza
      Entonces el móvil tiene 20 intentos de O1
      Y la copia del progreso de la nube sigue teniendo 20 intentos de O1

  @MOVI-6 @evidencia-2.4 @evidencia-3 @extrapolacion
  Regla: Los avisos son opcionales: apagados al principio, y la persona elige la hora
    El informe respalda como herramienta barata para iniciar sesiones los planes «si X, entonces Y»
    que forma la persona, con un disparador fijo (sección 2.4 y tabla de la sección 3, intenciones
    de implementación: bien establecido en conducta general; los estudios de Gollwitzer y Sheeran de
    2006 y de 2024 están marcados (†)). Un aviso a una hora fija se parece a ese disparador, pero el informe no
    trata de avisos del sistema: es extrapolación del autor. Para que el aviso sea de la persona y
    no de la app, nace apagado y la persona lo enciende y elige la hora. El permiso de avisos del
    sistema se pide al encenderlos, no al abrir la app. Todos los avisos de la versión 1 son locales: los programa el móvil, sin
    la nube, sin el PC y sin conexión.

    @MOVI-6.1 @extrapolacion
    Escenario: Sin cambiar nada, los avisos están apagados y la app no pide el permiso
      Dado que la persona nunca ha cambiado sus ajustes
      Cuando abre la app
      Entonces los avisos están apagados
      Y la app no ha pedido el permiso de avisos del sistema
      Y no hay ningún aviso programado

    @MOVI-6.2 @extrapolacion
    Escenario: Encender los avisos pide el permiso y deja elegir la hora
      Dado que la persona nunca ha cambiado sus ajustes
      Cuando enciende los avisos en «Ajustes» y elige las 08:00
      Entonces la app pide el permiso de avisos del sistema
      Y los avisos quedan encendidos a las 08:00 si el sistema da el permiso

    @MOVI-6.3 @extrapolacion
    Escenario: Si el sistema niega el permiso, los avisos quedan apagados y Ajustes lo dice
      Dado que el sistema niega el permiso de avisos
      Cuando la persona enciende los avisos en «Ajustes»
      Entonces los avisos siguen apagados
      Y «Ajustes» dice que el sistema no ha dado el permiso
      Y no hay ningún aviso programado

    @MOVI-6.4 @extrapolacion
    Escenario: Apagar los avisos quita los ya programados
      Dado que los avisos están encendidos a las 08:00 y hay un aviso de repasos programado
      Cuando la persona apaga los avisos
      Entonces no hay ningún aviso programado

  @MOVI-7 @evidencia-2.4 @evidencia-2.7 @evidencia-3 @extrapolacion
  Regla: Cada día con repasos tiene un aviso a la hora elegida que dice cuántos son
    La app programa el aviso de cada uno de los próximos días con repasos, hasta el número de días
    configurado, para que suene aunque la persona no abra la app. Los repasos atrasados cuentan en
    el primer día con aviso. El texto solo informa: no menciona rachas, puntos ni días sin
    practicar. El informe no trata de avisos, pero sí de rachas y puntos (sección 2.7 y sus filas de
    la tabla de la sección 3): de las rachas no hay evidencia de que mejoren el aprendizaje, de los
    puntos no se sabe qué parte del efecto es suya, y pide no premiar la actividad y, si hay rachas,
    no destacar la rota. Un aviso que premia o reprocha iría contra eso.
    La teoría de la autodeterminación (sección 2.4), solo una asociación con el rendimiento, queda
    como contexto. La app recalcula los avisos al abrirse, al sincronizar y al terminar una sesión.

    Antecedentes:
      Dado que los avisos están encendidos a las 08:00
      Y que el número de días con avisos programados configurado es de 7

    @MOVI-7.1 @extrapolacion
    Esquema del escenario: El aviso del día dice cuántos repasos hay, en singular o en plural
      Dado que es el 2026-03-09 a las 07:00
      Y que hay <repasos> repasos programados para el 2026-03-09
      Cuando la app recalcula los avisos
      Entonces hay un aviso programado para el 2026-03-09 a las 08:00 con el texto «<texto>»

      Ejemplos:
        | repasos | texto                |
        | 1       | Hoy tienes 1 repaso  |
        | 5       | Hoy tienes 5 repasos |

    @MOVI-7.2 @extrapolacion
    Escenario: Un día sin repasos no tiene aviso
      Dado que es el 2026-03-09 a las 07:00
      Y que hay 3 repasos programados para el 2026-03-11 y ninguno para el 2026-03-09 ni el 2026-03-10
      Cuando la app recalcula los avisos
      Entonces hay un aviso programado para el 2026-03-11 a las 08:00
      Y no hay aviso para el 2026-03-09 ni para el 2026-03-10

    @MOVI-7.3 @extrapolacion
    Escenario: Los repasos atrasados cuentan en el primer día
      Dado que es el 2026-03-09 a las 07:00
      Y que hay 2 repasos programados para el 2026-03-07 y 3 para el 2026-03-09
      Cuando la app recalcula los avisos
      Entonces el aviso del 2026-03-09 dice «Hoy tienes 5 repasos»

    @MOVI-7.4 @extrapolacion
    Escenario: Solo se programan los días del número configurado
      Dado que es el 2026-03-09 a las 07:00
      Y que hay repasos programados cada día desde el 2026-03-09 hasta el 2026-03-31
      Cuando la app recalcula los avisos
      Entonces hay avisos programados del 2026-03-09 al 2026-03-15
      Y no hay ningún aviso programado después del 2026-03-15

    @MOVI-7.5 @extrapolacion
    Escenario: Si la hora de hoy ya pasó, no se programa el aviso de hoy
      Dado que es el 2026-03-09 a las 09:00
      Y que hay 4 repasos programados para el 2026-03-09 y 2 para el 2026-03-10
      Cuando la app recalcula los avisos
      Entonces no hay aviso para el 2026-03-09
      Y el aviso del 2026-03-10 dice «Hoy tienes 6 repasos»

    @MOVI-7.6 @extrapolacion
    Escenario: Hacer todos los repasos de hoy antes de la hora quita el aviso de hoy
      Dado que es el 2026-03-09 a las 07:00
      Y que hay 2 repasos programados para el 2026-03-09 y hay un aviso programado para hoy
      Cuando la persona hace los 2 repasos
      Entonces no hay aviso para el 2026-03-09

    @MOVI-7.7 @evidencia-2.7 @evidencia-3 @extrapolacion
    Escenario: El texto del aviso no dice nada más que cuántos repasos hay
      Dado que es el 2026-03-09 a las 07:00
      Y que hay 5 repasos programados para el 2026-03-09
      Y que la persona lleva 10 días seguidos practicando
      Cuando la app recalcula los avisos
      Entonces el texto del aviso del 2026-03-09 es exactamente «Hoy tienes 5 repasos»

    @MOVI-7.8 @extrapolacion
    Escenario: Los avisos se programan sin conexión con la nube
      Dado que es el 2026-03-09 a las 07:00
      Y que hay 5 repasos programados para el 2026-03-09
      Y que no hay conexión con la nube
      Cuando la app recalcula los avisos
      Entonces hay un aviso programado para el 2026-03-09 a las 08:00

  @MOVI-8 @extrapolacion
  Regla: El bucle semanal tiene su propio aviso, una sola vez
    El aviso del bucle se programa el día en que toca (BUCL-1), a la hora elegida. Si pasan semanas
    sin abrir la app, suena una sola vez, como el bucle no acumula atrasados (BUCL-1.2). Se quita
    cuando la persona hace el bucle. El texto, como el de los repasos, solo informa.
    El informe no trata de ningún aviso del bucle; la periodicidad semanal es extrapolación del autor
    (sección 4).

    Antecedentes:
      Dado que los avisos están encendidos a las 08:00
      Y que la periodicidad del bucle configurada es de 7 días

    @MOVI-8.1 @extrapolacion
    Escenario: El aviso del bucle cae el día en que toca
      Dado que es el 2026-03-04 a las 07:00
      Y que el último bucle semanal se ejecutó el 2026-03-02
      Cuando la app recalcula los avisos
      Entonces hay un aviso programado para el 2026-03-09 a las 08:00 con el texto «Toca el bucle semanal»

    @MOVI-8.2 @extrapolacion
    Escenario: Con el bucle atrasado, suena una sola vez y no se repite
      Dado que es el 2026-04-01 a las 07:00
      Y que el último bucle semanal se ejecutó el 2026-03-02
      Cuando la app recalcula los avisos
      Entonces hay un solo aviso del bucle, el 2026-04-01 a las 08:00

    @MOVI-8.3 @extrapolacion
    Escenario: Hacer el bucle quita su aviso y programa el de la semana siguiente
      Dado que es el 2026-03-09 a las 07:00
      Y que el último bucle semanal se ejecutó el 2026-03-02 y hay un aviso del bucle para hoy
      Cuando la persona ejecuta el bucle semanal
      Entonces no hay aviso del bucle para el 2026-03-09
      Y hay un aviso del bucle para el 2026-03-16 a las 08:00

  @MOVI-9 @extrapolacion
  Regla: Para redactar desde el móvil, el PDF pasa por la nube en trozos, el PC lo añade y redacta, y los borradores vuelven al móvil
    La persona elige en el móvil un PDF y, si tiene más de 20 páginas, el trozo que quiere redactar
    (MATE-2: «Desde» y «Hasta», como mucho `maximo_paginas_por_borrador`). El PDF se queda guardado
    en el móvil, y la nube solo hace de paso: la app lo parte en trozos de menos de 1 MiB, lo más
    que cabe en un documento de la nube, y los sube por la cola con la petición de redactar. Ningún
    documento de la nube tiene el PDF entero. El servicio del PC espera a tener todos los trozos,
    los junta, añade el documento al material del PC como si se añadiera en el PC (MATE-1), con el
    texto que saca y guarda en el PC lo que ya existe en MATE, y borra los trozos de la nube. Después
    redacta el borrador como MATE-2 y lo deja en `contenido/borradores/<dominio>.json`, como
    siempre, y en el resultado de la petición, que es como vuelve al móvil. Un borrador no entra en
    el material ni en ninguna sesión hasta que se aprueba (MATE-6, PLAN-4), y lo que vuelve al móvil
    se revisa y se aprueba en el móvil (MOVI-10). Para el trozo
    siguiente de un documento que el PC ya tiene, la petición lleva solo el documento y las páginas,
    sin volver a subir el PDF: volver a añadirlo vacía lo redactado (MATE-2.29). El resultado de
    cada petición dice si el PC tiene ya el documento, así que, tras un fallo de la IA, el reintento
    tampoco vuelve a subirlo; el trozo que falló no cuenta como redactado (MATE-2.28). Si al añadirlo
    el PC avisa de páginas sin texto (MATE-1.7), el aviso vuelve con el resultado.

    Es decisión del dueño (11-12-2026); el informe no trata de esto. Dato que vio el dueño: el libro
    de prueba pesa 5,4 MB en PDF, unos 8 trozos, y 2,6 MB en texto, que se queda en el PC; la nube
    gratis da 1 GiB guardado y 20 000 escrituras al día.

    Antecedentes:
      Dado que la app entró con la cuenta del dueño
      Y que el móvil tiene «libro.pdf», un PDF de 50 páginas que pesa 5,4 MB

    @MOVI-9.1 @extrapolacion
    Escenario: Pedir un borrador sube el PDF en trozos de menos de 1 MiB y lo deja en el móvil
      Dado que el servicio del PC está apagado
      Cuando la persona pide en el móvil un borrador de las páginas 1 a 20 de «libro.pdf» para «ficticio»
      Entonces la petición de redactar «libro.pdf» está en la cola de la IA, sin resultado
      Y la nube tiene los trozos de «libro.pdf», cada uno de menos de 1 MiB
      Y ningún documento de la nube tiene «libro.pdf» entero
      Y el móvil sigue teniendo «libro.pdf»
      Y la app dice «El borrador llegará cuando el PC esté encendido.» junto a «libro.pdf»

    @MOVI-9.2 @extrapolacion
    Escenario: El servicio junta los trozos, añade el documento al material del PC y deja la nube sin trozos
      Dado que el servicio del PC está apagado
      Y que la persona pidió en el móvil un borrador de las páginas 1 a 20 de «libro.pdf» para «ficticio»
      Cuando el servicio del PC arranca
      Entonces el material de «ficticio» del PC incluye «libro.pdf», con su texto, como si se hubiera añadido en el PC
      Y la nube no tiene ningún trozo de «libro.pdf»
      Y el servicio pide a la IA del PC el borrador de las páginas 1 a 20 de «libro.pdf»

    @MOVI-9.3 @extrapolacion
    Escenario: El borrador vuelve al móvil y no entra en el material
      Dado que el servicio del PC está en marcha
      Y que la IA del PC redacta de las páginas 1 a 20 de «libro.pdf» el objetivo O5 y el ítem I50 de O1
      Cuando la persona pide en el móvil un borrador de las páginas 1 a 20 de «libro.pdf» para «ficticio»
      Entonces contenido/borradores/ficticio.json tiene, sin aprobar, el objetivo O5 y el ítem I50
      Y la petición de redactar «libro.pdf» tiene como resultado el borrador con el objetivo O5 y el ítem I50
      Y la app tiene el borrador con el objetivo O5 y el ítem I50
      Y el material de la nube no tiene el objetivo O5 ni el ítem I50
      Y el material del móvil no tiene el objetivo O5 ni el ítem I50

    @MOVI-9.4 @extrapolacion
    Escenario: Un PDF a medio subir no se redacta hasta que llegan todos sus trozos
      Dado que el servicio del PC está en marcha
      Cuando la persona pide en el móvil un borrador de las páginas 1 a 20 de «libro.pdf» para «ficticio»
      Y la conexión se corta cuando solo ha subido una parte de los trozos
      Entonces el servicio no pide nada a la IA del PC
      Y la petición de redactar «libro.pdf» sigue esperando en la cola
      Y al volver la conexión, la petición de redactar «libro.pdf» tiene un solo resultado
      Y la nube no tiene ningún trozo de «libro.pdf»

    @MOVI-9.5 @extrapolacion
    Esquema del escenario: Si el PC no puede añadir el documento o la IA falla, el resultado lo dice y la nube queda sin trozos
      Dado que el servicio del PC está en marcha
      Y que <situación>
      Cuando la persona pide en el móvil un borrador de las páginas 1 a 20 de «libro.pdf» para «ficticio»
      Entonces la petición de redactar «libro.pdf» tiene un resultado que dice <motivo>
      Y la nube no tiene ningún trozo de «libro.pdf»
      Y el móvil sigue teniendo «libro.pdf»

      Ejemplos:
        | situación                                   | motivo                                                                       |
        | ninguna página de «libro.pdf» tiene texto   | que ninguna de sus páginas tiene texto y que no lee texto de imágenes        |
        | la IA del PC no responde                    | que la IA no pudo hacerla                                                    |

    @MOVI-9.6 @extrapolacion
    Escenario: El trozo siguiente de un documento que el PC ya tiene no vuelve a subir el PDF
      Dado que el servicio del PC está en marcha
      Y que el PC añadió «libro.pdf» al material de «ficticio» y redactó sus páginas 1 a 20, pedidas desde el móvil
      Cuando la persona pide en el móvil un borrador de las páginas 21 a 40 de «libro.pdf»
      Entonces la nube no recibe ningún trozo de «libro.pdf»
      Y el servicio pide a la IA del PC el borrador de las páginas 21 a 40 de «libro.pdf»
      Y el material de «ficticio» del PC tiene redactadas de «libro.pdf» las páginas 1 a 40

    @MOVI-9.7 @extrapolacion
    Escenario: Un trozo que pasa del máximo no sale del móvil, como en MATE-2.21
      Cuando la persona pide en el móvil un borrador de las páginas 1 a 21 de «libro.pdf» para «ficticio»
      Entonces la app no pide ningún borrador e indica que el máximo es de 20 páginas por borrador
      Y la cola de la IA no tiene ninguna petición
      Y la nube no tiene ningún trozo de «libro.pdf»

    @MOVI-9.8 @extrapolacion
    Escenario: Tras un fallo de la IA, el reintento no vuelve a subir el PDF
      Dado que el servicio del PC está en marcha
      Y que la petición de redactar las páginas 1 a 20 de «libro.pdf» para «ficticio» tiene un resultado que dice que la IA no pudo hacerla
      Y que el PC añadió «libro.pdf» al material de «ficticio» al hacer esa petición
      Y que el material de «ficticio» del PC no tiene redactada ninguna página de «libro.pdf»
      Cuando la persona vuelve a pedir en el móvil el borrador de las páginas 1 a 20 de «libro.pdf»
      Entonces la nube no recibe ningún trozo de «libro.pdf»
      Y el servicio pide a la IA del PC el borrador de las páginas 1 a 20 de «libro.pdf»

    @MOVI-9.9 @extrapolacion
    Escenario: El aviso de las páginas sin texto vuelve al móvil con el resultado
      Dado que el servicio del PC está en marcha
      Y que las páginas 2 y 3 de «libro.pdf» no tienen texto
      Cuando la persona pide en el móvil un borrador de las páginas 1 a 20 de «libro.pdf» para «ficticio»
      Entonces la app enseña junto a «libro.pdf» el aviso «Las páginas 2 y 3 no tienen texto», como en MATE-1.7
      Y el servicio pide a la IA del PC el borrador de las páginas 1 a 20 de «libro.pdf»

  @MOVI-10 @extrapolacion
  Regla: Lo que vuelve al móvil se revisa en el móvil, y cada decisión viaja por la cola hasta el PC, que la aplica
    La persona revisa en el móvil los borradores que pidió desde el móvil (MOVI-9), con todas las
    reglas de la revisión del PC (MATE-4 y MATE-5), para cualquier tipo de pieza, porque la app usa
    la misma lógica: por objetivo, con los filtros, pieza a pieza, con aprobar, corregir y descartar,
    también las piezas con marca, con «Deshacer» y «Ver fuente», y sin aprobar en bloque. Los
    escenarios de aquí prueban lo que cambia en el móvil; lo demás (como «Reservado», MATE-4.12, o
    el «antes de» de una tarea, MATE-4.11) sale de la misma lógica y lo prueban los escenarios de
    MATE. Las marcas de MATE-3 se
    calculan contra el texto del documento, que se queda en el PC, así que las calcula el servicio
    del PC: el resultado de la petición de redactar trae el borrador con sus marcas, los avisos de
    los problemas reservados (MATE-3.6 y 3.7) y, para «Ver fuente», el texto de cada página que
    citan sus piezas. Como el material solo lo escribe el servicio del PC (MOVI-1), cada decisión de
    la persona sale del móvil como una petición de un tercer tipo, revisar, que el servicio aplica
    sin la IA, con lo mismo que la revisión del PC, y que publica el material si cambia el aprobado
    (MOVI-5.10). Su resultado dice cómo quedó la pieza, con las marcas otra vez calculadas si se
    corrigió (MATE-4.7), y trae los avisos de los problemas reservados otra vez calculados. Una
    decisión que el servicio aplicó y no llegó a dar por hecha no se aplica dos veces al arrancar
    (como en MOVI-2.5, un solo resultado): su resultado es el de la primera vez. Con el PC apagado, la decisión espera en la cola, y la pieza aprobada entra
    en la práctica del móvil cuando el PC la aplica y la app sincroniza. Tras aprobar o descartar
    una pieza en el móvil, la app no ofrece otra decisión sobre ella, salvo «Deshacer»: la segunda
    llegaría al PC con la pieza ya fuera del borrador. Y la app no ofrece «Deshacer» de una
    aprobación cuando el material del móvil ya tiene la pieza, porque la persona puede haberla
    practicado. Que una corrección tenga el formato del contenido se comprueba en el móvil, con la
    misma lógica que en el PC (MATE-4.8): la que no lo tiene no sale del móvil.

    Revisar en el móvil, con las marcas que calcula el PC y cada decisión como una petición de tipo
    revisar, es decisión del dueño (11-12-2026, `docs/tickets/specs-movil.md`). Lo demás es decisión
    del autor: «Deshacer» por la cola, el texto de las páginas citadas en el resultado, no aplicar
    dos veces una decisión, y no ofrecer una segunda decisión sobre una pieza ni «Deshacer» de lo
    que el móvil ya tiene. El informe no trata de esto.

    Antecedentes:
      Dado que la app entró con la cuenta del dueño
      Y que el PC añadió «apuntes.pdf» al material de «ficticio», pedido desde el móvil, y su página 12 dice «La regla R1 también se aplica a los casos límite.»
      Y que la petición de redactar «apuntes.pdf» para «ficticio» devolvió al móvil estos ítems pendientes de O1:
        | ítem | fuente                                                                         |
        | I7   | «apuntes.pdf», página 12, «La regla R1 también se aplica a los casos límite.»  |
        | I8   | sin fuente                                                                     |
        | I9   | «apuntes.pdf», página 12, «La regla R2 también se aplica a los casos límite.»  |
      Y que contenido/borradores/ficticio.json tiene esos mismos ítems pendientes de O1

    @MOVI-10.1 @extrapolacion
    Escenario: El borrador se revisa en el móvil, por objetivo, con las marcas que calculó el PC
      Dado que el servicio del PC está apagado
      Cuando la persona abre en el móvil la revisión del borrador de «ficticio»
      Entonces ve I7, I8 e I9 bajo O1
      Y I7 no tiene ninguna marca
      Y I8 tiene la marca «No está en tu material»
      Y I9 tiene la marca «Cita no encontrada»
      Y la revisión no ofrece aprobar ninguna pieza en bloque

    @MOVI-10.2 @extrapolacion
    Escenario: «Ver fuente» se abre en el móvil con el PC apagado
      Dado que el servicio del PC está apagado
      Cuando la persona abre en el móvil «Ver fuente» de I7
      Entonces se abre una hoja con el fragmento «La regla R1 también se aplica a los casos límite.» dentro del texto de la página 12 de «apuntes.pdf»

    @MOVI-10.3 @extrapolacion
    Escenario: Con el PC apagado, aprobar espera en la cola y no cambia el material
      Dado que el servicio del PC está apagado
      Cuando la persona aprueba I7 en el móvil
      Entonces la petición de revisar que aprueba I7 está en la cola de la IA, sin resultado
      Y la app dice «Se aplicará cuando el PC esté encendido.» junto a I7
      Y I7 sigue pendiente en contenido/borradores/ficticio.json
      Y el material de la nube no tiene el ítem I7

    @MOVI-10.4 @extrapolacion
    Escenario: Al arrancar, el servicio aplica la aprobación como en el PC, sin la IA, y la publica
      Dado que el servicio del PC está apagado
      Y que la persona aprobó I7 en el móvil
      Cuando el servicio del PC arranca
      Entonces el servicio no pide nada a la IA del PC
      Y la petición de revisar que aprueba I7 tiene un resultado que dice que I7 quedó aprobada
      Y I7 ya no está en contenido/borradores/ficticio.json
      Y contenido/ficticio.json tiene I7 con la fuente «apuntes.pdf», página 12, «La regla R1 también se aplica a los casos límite.»
      Y el material de la nube tiene el ítem I7
      Y la revisión del borrador de «ficticio» en el móvil ya no tiene I7
      Y tras sincronizar, el material del móvil tiene el ítem I7

    @MOVI-10.5 @extrapolacion
    Esquema del escenario: Descartar y corregir en el móvil las aplica el PC como en MATE-4.5 y MATE-4.6
      Dado que el servicio del PC está en marcha
      Cuando la persona <acción> en el móvil
      Entonces <en el PC>
      Y contenido/ficticio.json no cambia
      Y la revisión del borrador de «ficticio» en el móvil <en el móvil>

      Ejemplos:
        | acción                                            | en el PC                                                                             | en el móvil                                    |
        | descarta I8                                       | I8 ya no está en contenido/borradores/ficticio.json                                  | ya no tiene I8                                 |
        | corrige el enunciado de I7 y guarda la corrección | I7 sigue pendiente en contenido/borradores/ficticio.json, con el enunciado corregido | tiene I7 pendiente, con el enunciado corregido |

    @MOVI-10.6 @extrapolacion
    Escenario: Al corregir la cita en el móvil, el PC vuelve a calcular sus marcas
      Dado que el servicio del PC está en marcha
      Cuando la persona corrige en el móvil el fragmento de I9 a «La regla R1 también se aplica a los casos límite.» y guarda la corrección
      Entonces I9 sigue pendiente en contenido/borradores/ficticio.json, con el fragmento corregido
      Y en la revisión del borrador de «ficticio» en el móvil, I9 ya no tiene la marca «Cita no encontrada»

    @MOVI-10.7 @extrapolacion
    Escenario: Una corrección sin el formato del contenido no sale del móvil, como en MATE-4.8
      Cuando la persona borra en el móvil el feedback de I7 y guarda la corrección
      Entonces la app no guarda la corrección e indica que falta el feedback
      Y la cola de la IA no tiene ninguna petición de revisar
      Y la revisión del borrador de «ficticio» en el móvil tiene I7 sin cambios

    @MOVI-10.8 @extrapolacion
    Escenario: «Deshacer» en el móvil viaja también por la cola y deshace solo la última decisión
      Dado que el servicio del PC está apagado
      Y que la persona descartó I8 y después aprobó I7 en el móvil
      Cuando la persona pulsa «Deshacer» en el móvil
      Y el servicio del PC arranca
      Entonces I7 está pendiente en contenido/borradores/ficticio.json
      Y I8 sigue fuera de contenido/borradores/ficticio.json
      Y contenido/ficticio.json no tiene I7
      Y el material de la nube no tiene el ítem I7

    @MOVI-10.9 @extrapolacion
    Escenario: Una decisión sobre una pieza que ya se revisó en el PC no cambia nada y el resultado lo dice
      Dado que el servicio del PC está apagado y la web del PC está en marcha
      Y que la persona aprobó I7 en el móvil
      Y que después descartó I7 en la web del PC
      Cuando el servicio del PC arranca
      Entonces contenido/ficticio.json no tiene I7
      Y la petición de revisar que aprueba I7 tiene un resultado que dice que I7 ya no está en el borrador del PC
      Y la revisión del borrador de «ficticio» en el móvil ya no tiene I7

    @MOVI-10.10 @extrapolacion
    Esquema del escenario: Los filtros de la revisión del móvil muestran solo las piezas que corresponden, como en MATE-4.2
      Dado que el servicio del PC está apagado
      Cuando la persona elige el filtro «<filtro>» en la revisión del borrador de «ficticio» en el móvil
      Entonces ve solo <piezas>

      Ejemplos:
        | filtro                 | piezas       |
        | Pendientes             | I7, I8 e I9  |
        | No está en tu material | I8           |
        | Cita no encontrada     | I9           |

    @MOVI-10.11 @extrapolacion
    Escenario: Una pieza con marca se aprueba en el móvil, como en MATE-5.3
      Dado que el servicio del PC está en marcha
      Cuando la persona aprueba I8 en el móvil
      Entonces contenido/ficticio.json tiene I8 sin fuente
      Y I8 ya no está en contenido/borradores/ficticio.json

    @MOVI-10.12 @extrapolacion
    Escenario: Los avisos de los problemas reservados llegan al móvil y cambian con cada decisión
      Dado que C1 es de un grupo de parecidas
      Y que contenido/ficticio.json tenía en O1 un problema de C1, sin reservar, cuando el PC redactó «apuntes.pdf»
      Y que I7 es un problema de C1, marcado como reservado
      Y que el servicio del PC está en marcha
      Cuando la persona abre en el móvil la revisión del borrador de «ficticio»
      Entonces bajo O1 ve el aviso «C1 no tiene ningún problema reservado»
      Cuando la persona aprueba I7 en el móvil
      Entonces bajo O1 ya no ve ningún aviso de problemas reservados

    @MOVI-10.13 @extrapolacion
    Escenario: Una decisión que el servicio aplicó sin dar por hecha no se aplica dos veces
      Dado que el servicio del PC aplicó la aprobación de I7 que pidió el móvil y se apagó antes de dejar su resultado
      Cuando el servicio del PC arranca
      Entonces contenido/ficticio.json tiene I7 una sola vez
      Y la petición de revisar que aprueba I7 tiene un solo resultado, que dice que I7 quedó aprobada

    @MOVI-10.14 @extrapolacion
    Esquema del escenario: Tras aprobar o descartar una pieza en el móvil, la app no ofrece otra decisión sobre ella
      Dado que el servicio del PC está apagado
      Cuando la persona <acción> en el móvil
      Entonces la revisión del borrador de «ficticio» en el móvil no ofrece aprobar, corregir ni descartar <ítem>
      Y ofrece «Deshacer»

      Ejemplos:
        | acción      | ítem |
        | aprueba I7  | I7   |
        | descarta I8 | I8   |

    @MOVI-10.15 @extrapolacion
    Escenario: Una aprobación que el material del móvil ya tiene no se deshace desde el móvil
      Dado que el servicio del PC está en marcha
      Y que la persona aprobó I7 en el móvil
      Y que la app sincronizó y el material del móvil tiene el ítem I7
      Cuando la persona abre en el móvil la revisión del borrador de «ficticio»
      Entonces la revisión del borrador de «ficticio» en el móvil no ofrece «Deshacer»
