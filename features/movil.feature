# language: es
@MOVI @extrapolacion @evidencia-3
Característica: App del móvil: emparejar, entrar desde internet, practicar sin conexión, sincronizar y avisar
  El 08-12-2026 el dueño pidió una app nativa para el móvil (`docs/tickets/arnes-movil.md`). En la
  versión 1 la persona practica en el móvil, también sin conexión, con las reglas de siempre. El
  progreso vive en el móvil y el PC guarda una copia. Cuando la app ve el servidor del PC, le manda
  esa copia y recoge el material nuevo. La app programa en el móvil los avisos de los repasos del día
  y del bucle semanal. Y el móvil entra al servidor desde cualquier red, por la dirección pública de
  Tailscale Funnel, con el emparejamiento de siempre (PANT-1) y un límite de intentos. Las tareas, el
  examen final y los avisos al instante («Corrección lista», «Borrador listo») quedan para la
  versión 2.

  Todo lo de aquí es decisión del dueño y del autor: el informe no dice nada de la sincronización,
  de la red ni del móvil. Solo los avisos de los repasos se apoyan en una idea del informe, y solo en
  parte: el disparador fijo de inicio de sesión de las intenciones de implementación (sección 3).
  Que un aviso del sistema haga el papel de la intención que la persona forma, el informe no lo
  dice.

  Antecedentes:
    Dado el dominio de prueba «ficticio» con los objetivos O1, O2 y O3, en ese orden

  @MOVI-1 @extrapolacion
  Regla: La app se empareja con el QR del PC, y sin emparejar no sincroniza
    Es el emparejamiento de PANT-1: la misma clave de un solo uso del QR, que el PC muestra solo a
    quien está delante de él. La app guarda el dispositivo emparejado y lo presenta en cada
    sincronización.

    Antecedentes:
      Dado que el servidor está en marcha y el PC muestra un QR con una clave de un solo uso

    @MOVI-1.1 @extrapolacion
    Escenario: La clave del QR empareja la app, que no la repite al sincronizar
      Cuando la app entra con la clave del QR
      Entonces la app queda emparejada
      Y puede sincronizar sin repetir la clave

    @MOVI-1.2 @extrapolacion
    Escenario: Una clave que no es la del QR no empareja la app
      Cuando la app entra con una clave que no es la del QR
      Entonces la app no queda emparejada
      Y no puede sincronizar

    @MOVI-1.3 @extrapolacion
    Escenario: La clave del QR no se puede usar dos veces
      Dado que una app se emparejó con la clave del QR
      Cuando otra app entra con esa misma clave
      Entonces la otra app no queda emparejada

    @MOVI-1.4 @extrapolacion
    Esquema del escenario: Una app sin emparejar no manda ni recibe nada
      Dado que la copia del progreso del PC tiene 20 intentos de O1
      Cuando una app sin emparejar intenta «<acción>»
      Entonces el servidor no se lo permite
      Y la respuesta no contiene ningún dato del progreso ni del material
      Y la copia del progreso del PC sigue teniendo 20 intentos de O1

      Ejemplos:
        | acción                  |
        | mandar la copia         |
        | recoger el material     |

  @MOVI-2 @extrapolacion
  Regla: Con la dirección pública de Funnel, el servidor solo da datos por ella
    La dirección pública `https://<nombre>.<red>.ts.net` es el `ORIGEN` que el servidor ya conoce
    (`docs/areas/PANT.md`, «Pantalla completa e HTTPS»): con ella, la dirección de casa y la de
    Tailscale dejan de valer y mandan a la pública, así que hay una sola dirección y un solo
    emparejamiento (plan §17.5). Funnel la abre a todo internet y no solo a los dispositivos del
    dueño. Quien llega por Funnel lo hace desde el propio PC, con el `Host` de la dirección pública:
    el servidor no ve de dónde viene de verdad. La página del PC con el QR no se ve nunca desde
    internet.

    Antecedentes:
      Dado que la dirección pública de Funnel configurada es «pc.ejemplo.ts.net»

    @MOVI-2.1 @extrapolacion
    Esquema del escenario: Con dirección pública, solo ella y el propio PC reciben datos
      Dado que una app se emparejó con la clave del QR
      Cuando llega una petición de la app con la dirección «<dirección>»
      Entonces el servidor <resultado>

      Ejemplos:
        | dirección           | resultado                                              |
        | pc.ejemplo.ts.net   | responde con los datos                                 |
        | localhost           | responde con los datos                                 |
        | 192.168.1.20        | no da ningún dato y manda a «pc.ejemplo.ts.net»        |
        | 100.64.0.7          | no da ningún dato y manda a «pc.ejemplo.ts.net»        |
        | otro.ejemplo.ts.net | no da ningún dato y manda a «pc.ejemplo.ts.net»        |

    @MOVI-2.2 @extrapolacion
    Escenario: Sin dirección pública configurada, el servidor sigue como en PANT y no acepta la de Funnel
      Dado que no hay ninguna dirección pública de Funnel configurada
      Y que las direcciones de siempre del servidor son «localhost», «192.168.1.20» y «100.64.0.7»
      Cuando llega una petición con la dirección «pc.ejemplo.ts.net»
      Entonces el servidor no da ningún dato
      Y una petición con la dirección «192.168.1.20» sí recibe respuesta

    @MOVI-2.3 @extrapolacion
    Escenario: La página del QR no se ve desde la dirección pública, ni con una app emparejada
      Dado que una app se emparejó con la clave del QR
      Cuando la app pide la página del QR con la dirección «pc.ejemplo.ts.net»
      Entonces el servidor no la muestra
      Y no se ha abierto ninguna clave nueva

    @MOVI-2.4 @extrapolacion
    Escenario: La página del QR sigue viéndose desde el propio PC
      Cuando el PC pide la página del QR con la dirección «localhost»
      Entonces el servidor la muestra con una clave de un solo uso

  @MOVI-3 @extrapolacion
  Regla: Los intentos de emparejar con una clave equivocada están limitados
    Cualquiera que sepa la dirección pública puede probar claves. La clave es de 128 bits y de un
    solo uso, así que el límite es una segunda capa y no la única. Con tantos intentos fallidos
    seguidos como el límite, el servidor deja de aceptar intentos de emparejar durante el tiempo de
    bloqueo, y en ese tiempo ni la clave buena empareja. El límite es uno solo para todo el
    servidor: las peticiones de Funnel llegan al servidor desde el propio PC, y la dirección de
    origen no distingue a nadie. El bloqueo solo afecta a emparejar: las apps ya emparejadas siguen
    sincronizando.

    Antecedentes:
      Dado que el límite de intentos de emparejar configurado es de 5
      Y que el tiempo de bloqueo de los intentos de emparejar configurado es de 15 minutos
      Y que el servidor está en marcha y el PC muestra un QR con una clave de un solo uso

    @MOVI-3.1 @extrapolacion
    Esquema del escenario: Con tantas claves equivocadas seguidas como el límite, ni la clave del QR empareja
      Dado que <fallos> claves equivocadas seguidas se probaron en el servidor
      Cuando una app entra con la clave del QR
      Entonces la app <resultado>

      Ejemplos:
        | fallos | resultado                |
        | 0      | queda emparejada         |
        | 4      | queda emparejada         |
        | 5      | no queda emparejada      |
        | 6      | no queda emparejada      |

    @MOVI-3.2 @extrapolacion
    Escenario: Con el bloqueo, el servidor dice que hay demasiados intentos y no da datos
      Dado que 5 claves equivocadas seguidas se probaron en el servidor
      Cuando una app entra con la clave del QR
      Entonces el servidor responde que hay demasiados intentos
      Y la respuesta no contiene ningún dato del progreso ni del material

    @MOVI-3.3 @extrapolacion
    Esquema del escenario: El bloqueo termina al pasar el tiempo de bloqueo
      Dado que 5 claves equivocadas seguidas se probaron en el servidor
      Cuando pasan <minutos> minutos
      Y una app entra con la clave del QR
      Entonces la app <resultado>

      Ejemplos:
        | minutos | resultado           |
        | 14      | no queda emparejada |
        | 15      | queda emparejada    |

    @MOVI-3.4 @extrapolacion
    Escenario: El límite cuenta los intentos de todas las direcciones juntos
      Dado que se probaron 3 claves equivocadas desde la dirección de Funnel
      Y que se probaron 2 claves equivocadas desde la dirección de casa
      Cuando una app entra con la clave del QR
      Entonces la app no queda emparejada

    @MOVI-3.5 @extrapolacion
    Escenario: Emparejar bien pone la cuenta de fallos a cero
      Dado que 4 claves equivocadas seguidas se probaron en el servidor
      Y que una app entra con la clave del QR y queda emparejada
      Y que el PC muestra un QR con una clave nueva
      Y que 4 claves equivocadas seguidas se probaron en el servidor
      Cuando otra app entra con la clave nueva
      Entonces la otra app queda emparejada

    @MOVI-3.6 @extrapolacion
    Escenario: Una app ya emparejada sigue sincronizando durante el bloqueo
      Dado que una app se emparejó con la clave del QR
      Y que 5 claves equivocadas seguidas se probaron en el servidor
      Cuando la app sincroniza
      Entonces la sincronización termina

  @MOVI-4 @extrapolacion
  Regla: Sin conexión se practica con las reglas de siempre
    La app usa la misma lógica que el PC (`src/dominio/`), sin copiarla: los repasos del día, el
    dominio, la fase y los rangos salen de las mismas reglas con los mismos datos. Lo que la persona
    practica se guarda en el móvil, con las mismas reglas de guardado que PANT-2. Para practicar sin
    conexión hace falta haber recogido el material al menos una vez.

    @MOVI-4.1 @extrapolacion
    Escenario: Sin conexión, los repasos del día son los que daría el PC con los mismos datos
      Dado que la app recogió el material de «ficticio» y tiene el progreso de la persona
      Y que hay repasos de I1, I2 y I3 de O1 programados para el 2026-03-09
      Y que no hay conexión con el servidor
      Cuando la persona abre la sesión de repasos el 2026-03-09
      Entonces los ítems de la sesión son I1, I2 e I3 de O1
      Y son los mismos, en el mismo orden, que da la lógica de siempre con esos datos

    @MOVI-4.2 @extrapolacion
    Escenario: Lo practicado sin conexión sobrevive al cierre de la app
      Dado que la app recogió el material de «ficticio»
      Y que no hay conexión con el servidor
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
      Dado que no hay conexión con el servidor
      Y que la persona cambia el tema a «Mar», el modo a «oscuro» y apaga la vibración
      Cuando se cierra la app y se abre otra vez
      Entonces el tema es «Mar», el modo es «oscuro» y la vibración está apagada

    @MOVI-4.5 @extrapolacion
    Escenario: Sin haber recogido nunca el material, la app dice que hace falta conectar una vez
      Dado que la app está emparejada y nunca ha recogido material
      Y que no hay conexión con el servidor
      Cuando la persona abre la sesión de repasos
      Entonces la app dice que para empezar tiene que conectar con el PC una vez
      Y no le presenta ningún ítem

  @MOVI-5 @extrapolacion
  Regla: Sincronizar manda la copia del progreso al PC y recoge el material nuevo
    El progreso del móvil es el que manda: lo que el móvil manda sustituye a la copia del PC. De
    vuelta, el PC solo manda material nuevo y aprobado (`contenido/<dominio>.json`): los borradores
    sin aprobar no salen del PC (PLAN-4, MATE-6). La app sincroniza sola al abrirse si ve el
    servidor, y la persona puede sincronizar a mano.

    Antecedentes:
      Dado que la app está emparejada

    @MOVI-5.1 @extrapolacion
    Escenario: La copia del PC pasa a ser la del móvil
      Dado que la persona respondió 20 ítems de O1 en el móvil y declaró su confianza en cada uno
      Y que O1, O2 y O3 están dominados y la fase es «intermedio» en el móvil
      Y que hay un repaso de I1 de O1 programado para el 2026-03-09 en el móvil
      Y que la copia del progreso del PC tiene 10 intentos de O1
      Cuando la app sincroniza
      Entonces la copia del PC tiene 20 intentos de O1
      Y en la copia del PC, O1, O2 y O3 están dominados y la fase es «intermedio»
      Y en la copia del PC, el repaso de I1 de O1 está programado para el 2026-03-09

    @MOVI-5.2 @extrapolacion
    Escenario: Sincronizar dos veces seguidas no cambia nada la segunda vez
      Dado que la persona respondió 20 ítems de O1 en el móvil y declaró su confianza en cada uno
      Y que la app sincronizó
      Cuando la app sincroniza otra vez sin que la persona haya practicado
      Entonces la copia del PC sigue teniendo 20 intentos de O1
      Y el móvil sigue teniendo 20 intentos de O1

    @MOVI-5.3 @extrapolacion
    Escenario: La app recoge el material nuevo y no toca el progreso
      Dado que la persona respondió 20 ítems de O1 en el móvil y declaró su confianza en cada uno
      Y que desde la última sincronización el PC añadió el objetivo O4 con los ítems I40, I41 e I42
      Cuando la app sincroniza
      Entonces el móvil tiene el objetivo O4 con los ítems I40, I41 e I42
      Y el móvil sigue teniendo 20 intentos de O1

    @MOVI-5.4 @extrapolacion
    Escenario: Los borradores sin aprobar no llegan al móvil
      Dado que contenido/borradores/ficticio.json tiene, sin aprobar, el objetivo O5 y el ítem I50 de O1
      Cuando la app sincroniza
      Entonces el móvil no tiene el objetivo O5 ni el ítem I50

    @MOVI-5.5 @extrapolacion
    Escenario: Un corte a mitad de sincronizar no deja nada a medias
      Dado que la persona respondió 20 ítems de O1 en el móvil y declaró su confianza en cada uno
      Y que la copia del progreso del PC tiene 10 intentos de O1
      Cuando la app sincroniza y la conexión se corta antes de terminar
      Entonces la copia del PC sigue teniendo 10 intentos de O1
      Y el móvil sigue teniendo 20 intentos de O1
      Y la siguiente sincronización deja la copia del PC con 20 intentos de O1

    @MOVI-5.6 @extrapolacion
    Escenario: Al abrir la app con el servidor a la vista, sincroniza sin que la persona haga nada
      Dado que la persona respondió 20 ítems de O1 en el móvil sin sincronizar
      Y que el servidor está a la vista
      Cuando la persona abre la app
      Entonces la copia del PC tiene 20 intentos de O1

    @MOVI-5.7 @extrapolacion
    Escenario: Sin conexión, sincronizar no cambia nada y la app sigue funcionando
      Dado que la persona respondió 20 ítems de O1 en el móvil y declaró su confianza en cada uno
      Y que no hay conexión con el servidor
      Cuando la persona sincroniza a mano
      Entonces la app dice que no hay conexión con el PC
      Y el móvil sigue teniendo 20 intentos de O1
      Y la persona puede seguir practicando

    @MOVI-5.8 @extrapolacion
    Esquema del escenario: La pantalla de sincronizar dice cuándo fue la última vez y qué pasó
      Dado que la última sincronización fue el 2026-03-02 y su resultado fue «<resultado>»
      Cuando la persona abre la pantalla de sincronizar
      Entonces ve que la última sincronización fue el 2026-03-02
      Y ve el resultado «<resultado>»

      Ejemplos:
        | resultado                    |
        | terminó                      |
        | no había conexión con el PC  |
        | se cortó a mitad             |

  @MOVI-6 @evidencia-3 @extrapolacion
  Regla: Los avisos son opcionales: apagados al principio, y la persona elige la hora
    El informe respalda como herramienta barata para iniciar sesiones los planes «si X, entonces Y»
    con un disparador fijo (sección 3, intenciones de implementación; el estudio de Gollwitzer y
    Sheeran de 2006 está marcado (†)). Un aviso a una hora fija se parece a ese disparador, pero el
    informe no trata de avisos del sistema: es extrapolación del autor. Para que el aviso sea de la
    persona y no de la app, nace apagado y la persona lo enciende y elige la hora. El permiso de avisos del sistema se pide al encenderlos,
    no al abrir la app. Todos los avisos de la versión 1 son locales: los programa el móvil, sin
    servidor y sin conexión.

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
    el primer día. El texto solo informa: no menciona rachas, puntos ni días sin practicar, porque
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
      Y el aviso del 2026-03-10 dice «Hoy tienes 2 repasos»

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
    Escenario: Los avisos se programan sin conexión con el servidor
      Dado que es el 2026-03-09 a las 07:00
      Y que hay 5 repasos programados para el 2026-03-09
      Y que no hay conexión con el servidor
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
