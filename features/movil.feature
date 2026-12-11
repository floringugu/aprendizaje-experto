# language: es
@MOVI @extrapolacion
Característica: App del móvil: entrar en la nube, la cola de la IA, practicar sin conexión, sincronizar y avisar
  El 08-12-2026 el dueño pidió una app nativa para el móvil, y el 11-12-2026 decidió su arquitectura
  (`docs/tickets/specs-movil.md`, «Decisiones del dueño (11-12-2026)»). En la versión 1 la persona
  practica en el móvil, también sin conexión, con las reglas de siempre, y el progreso vive en el
  móvil. La copia del progreso, el material aprobado y la cola de peticiones a la IA están en la
  nube, Firebase Firestore, con el plan gratuito, que no ejecuta código propio. Un servicio del PC
  del dueño abre él la conexión con la nube, oye la cola, hace cada petición con la IA del PC y deja
  el resultado en la nube. El PC no abre ningún puerto ni tiene dirección pública. Con el PC
  apagado, practicar y sincronizar siguen igual, y las peticiones a la IA esperan en la cola. La app
  programa en el móvil los avisos de los repasos del día y del bucle semanal. Las tareas, el examen
  final y los avisos al instante («Corrección lista», «Borrador listo») quedan para la versión 2.

  Todo lo de aquí es decisión del dueño y del autor: el informe no dice nada de la nube, de la
  sincronización ni del móvil. Solo los avisos de los repasos se apoyan en una idea del informe, y
  solo en parte: el disparador fijo de inicio de sesión de las intenciones de implementación
  (sección 3). Que un aviso del sistema haga el papel de la intención que la persona forma, el
  informe no lo dice.

  Antecedentes:
    Dado el dominio de prueba «ficticio» con los objetivos O1, O2 y O3, en ese orden

  @MOVI-1 @extrapolacion
  Regla: Solo la cuenta del dueño lee y escribe en la nube, y solo el servicio del PC escribe el material y los resultados
    La app entra en la nube con la cuenta del dueño, y el servicio del PC con su propia credencial,
    que no sale del PC (cómo, en «## Dudas» de `docs/tickets/specs-movil.md`). Como la nube no
    ejecuta código propio, lo que cada uno puede leer y escribir lo deciden sus reglas de seguridad.
    La app escribe la copia del progreso y sus peticiones a la IA, y lee el material y los
    resultados de sus peticiones. El material y los resultados solo los escribe el servicio del PC:
    así nadie con el móvil en la mano puede fabricar una corrección ni cambiar el material aprobado.

    @MOVI-1.1 @extrapolacion
    Esquema del escenario: Sin la cuenta del dueño, la nube no deja leer ni escribir nada
      Dado que la copia del progreso de la nube tiene 20 intentos de O1
      Y que el servicio del PC publicó el material de «ficticio»
      Cuando <quién> intenta «<acción>»
      Entonces la nube no se lo permite
      Y la copia del progreso de la nube sigue teniendo 20 intentos de O1
      Y la cola de la IA no tiene ninguna petición

      Ejemplos:
        | quién                                    | acción                            |
        | una app que no ha entrado en la nube     | leer la copia del progreso        |
        | una app que no ha entrado en la nube     | mandar su copia del progreso      |
        | una app que no ha entrado en la nube     | leer el material                  |
        | una app que no ha entrado en la nube     | pedir a la IA que corrija I8      |
        | una app que entró con otra cuenta        | leer la copia del progreso        |
        | una app que entró con otra cuenta        | mandar su copia del progreso      |
        | una app que entró con otra cuenta        | leer el material                  |
        | una app que entró con otra cuenta        | pedir a la IA que corrija I8      |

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
    arrancar, y cada petición tiene un solo resultado. El servicio solo hace los tipos de petición
    que conoce, con su petición a la IA de siempre (`config/peticion-ia.md`). Medido el 06-12-2026 en
    `pant-cierre`, generar ítems de un PDF de un párrafo tardó unos 20 s con la IA del PC, y la ida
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

  @MOVI-3 @extrapolacion
  Regla: La corrección de una pregunta abierta llega por la cola, y su intento cuenta cuando llega
    Las preguntas abiertas de la práctica las corrige la IA (RECU-7). En el móvil, la persona
    responde y declara su confianza antes de ver la corrección, como siempre (RECU-7.4), y la app
    pide la corrección a la cola. Mientras no llega, la pregunta no tiene intento, como la que la IA
    no pudo corregir (RECU-7.8), y la sesión sigue con el ítem siguiente. Cuando llega el resultado,
    con las correcciones de la IA, la app decide con las reglas de siempre si es acierto, fallo o
    nota dudosa (RECU-7.5 y RECU-7.6), y registra el intento con la fecha en que la persona
    respondió. Si llega durante la sesión y es un fallo, la pregunta vuelve en la misma sesión
    (RECU-7.10); si llega después, el fallo cuenta y la pregunta vuelve con los repasos de siempre.
    El progreso solo lo escribe el móvil: el servicio del PC devuelve las correcciones, no el
    intento.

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

    @MOVI-3.5 @extrapolacion
    Escenario: Un fallo que llega durante la sesión hace volver la pregunta en la misma sesión
      Dado que el servicio del PC está en marcha
      Y que la sesión tiene I8 y después I1, I2 e I3 de O1
      Cuando la persona responde a I8 y declara su confianza
      Y llega su resultado, con los niveles 1, 1 y 1 en «Argumento», mientras responde a I1
      Entonces I8 tiene un fallo registrado en el móvil
      Y I8 se le presenta otra vez en la misma sesión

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
    y cada vez que cambia; los borradores sin aprobar no salen del PC (PLAN-4, MATE-6). Sincronizar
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
    Escenario: Los borradores sin aprobar no salen del PC
      Dado que el servicio del PC está en marcha
      Y que contenido/borradores/ficticio.json tiene, sin aprobar, el objetivo O5 y el ítem I50 de O1
      Cuando la app sincroniza
      Entonces el material de la nube no tiene el objetivo O5 ni el ítem I50
      Y el móvil no tiene el objetivo O5 ni el ítem I50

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

  @MOVI-6 @evidencia-3 @extrapolacion
  Regla: Los avisos son opcionales: apagados al principio, y la persona elige la hora
    El informe respalda como herramienta barata para iniciar sesiones los planes «si X, entonces Y»
    con un disparador fijo (sección 3, intenciones de implementación; el estudio de Gollwitzer y
    Sheeran de 2006 está marcado (†)). Un aviso a una hora fija se parece a ese disparador, pero el
    informe no trata de avisos del sistema: es extrapolación del autor. Para que el aviso sea de la
    persona y no de la app, nace apagado y la persona lo enciende y elige la hora. El permiso de avisos del sistema se pide al encenderlos,
    no al abrir la app. Todos los avisos de la versión 1 son locales: los programa el móvil, sin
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

  @MOVI-7 @evidencia-3 @extrapolacion
  Regla: Cada día con repasos tiene un aviso a la hora elegida que dice cuántos son
    La app programa el aviso de cada uno de los próximos días con repasos, hasta el número de días
    configurado, para que suene aunque la persona no abra la app. Los repasos atrasados cuentan en
    el primer día con aviso. El texto solo informa: no menciona rachas, puntos ni días sin practicar, porque
    el informe no trata de avisos ni de rachas, y un aviso que premia o reprocha sería un bucle de
    recompensa que la teoría de la autodeterminación, solo una asociación con el rendimiento
    (sección 2.4, `docs/investigacion.md:162`), no respalda. La app recalcula los avisos al abrirse, al sincronizar y al
    terminar una sesión.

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

    @MOVI-7.7 @extrapolacion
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
