# language: es
@BUCL @evidencia-4 @evidencia-2.5
Característica: Bucle semanal de retroalimentación
  Cada semana: medir con pruebas, no con autoevaluación; comparar la confianza con el acierto;
  ajustar la ayuda; reprogramar los repasos; y revisar el plan con intenciones de implementación y
  proteger el sueño (sección 4). El entrenamiento en aprendizaje autorregulado está bien establecido
  (sección 2.5), pero la periodicidad semanal es extrapolación del autor.

  El bucle semanal se hace en la app del móvil, no en la web del PC, que no deja practicar (PANT-1).

  Antecedentes:
    Dado el dominio de prueba «ficticio» con los objetivos O1, O2 y O3, en ese orden
    Y que la periodicidad del bucle configurada es de 7 días

  @BUCL-1 @evidencia-4 @extrapolacion
  Regla: El bucle se ejecuta en la primera sesión tras la periodicidad

    @BUCL-1.1 @evidencia-4 @extrapolacion
    Esquema del escenario: El bucle se ejecuta cuando han pasado los días de la periodicidad
      Dado que el último bucle semanal se ejecutó el 2026-03-02
      Cuando la persona abre una sesión el <fecha>
      Entonces el bucle semanal <resultado>

      Ejemplos:
        | fecha      | resultado          |
        | 2026-03-08 | no se ejecuta      |
        | 2026-03-09 | se ejecuta una vez |

    @BUCL-1.2 @extrapolacion
    Escenario: Los días sin uso no acumulan bucles atrasados
      Dado que el último bucle semanal se ejecutó el 2026-03-02
      Cuando la persona abre una sesión el 2026-04-01
      Entonces se ejecuta un solo bucle semanal
      Y el siguiente bucle no se ejecuta antes del 2026-04-08

    @BUCL-1.3 @extrapolacion
    Escenario: La cuenta empieza al terminar el diagnóstico
      Dado que la persona terminó el diagnóstico el 2026-03-02 y nunca ha ejecutado el bucle
      Cuando la persona abre una sesión el 2026-03-09
      Entonces el bucle semanal se ejecuta

    @BUCL-1.4 @extrapolacion
    Escenario: La periodicidad se lee de la configuración
      Dado que se cambia el parámetro «periodicidad_bucle_dias» a 3
      Y que el último bucle semanal se ejecutó el 2026-03-02
      Cuando la persona abre una sesión el 2026-03-05
      Entonces el bucle semanal se ejecuta una vez

  @BUCL-2 @evidencia-4
  Regla: El bucle sigue los cinco pasos en orden

    @BUCL-2.1 @evidencia-4
    Escenario: Los cinco pasos se presentan en el orden del informe
      Cuando se ejecuta el bucle semanal
      Entonces la persona ve, en este orden, los pasos:
        | paso | contenido                                                                                 |
        | 1    | resultados de las pruebas de la semana: acierto sin ayuda y cambios de rango por objetivo |
        | 2    | calibración: confianza media frente a acierto                                             |
        | 3    | ajuste de la ayuda de cada objetivo                                                       |
        | 4    | repasos reprogramados hasta el siguiente bucle                                            |
        | 5    | revisión del plan: intención de implementación y sueño                                    |

    @BUCL-2.2 @evidencia-4 @evidencia-2.5
    Escenario: El primer paso mide con pruebas, no con autoevaluación
      Dado que en la última semana la persona acertó 18 de 20 intentos sin ayuda de O1
      Cuando se ejecuta el bucle semanal
      Entonces el paso 1 muestra un acierto sin ayuda del 90 % en O1
      Y no le pregunta a la persona cómo cree que va

    @BUCL-2.3 @evidencia-4
    Escenario: El cuarto paso reprograma los repasos con el algoritmo configurado
      Dado que el algoritmo de repetición espaciada configurado es FSRS
      Cuando se ejecuta el bucle semanal
      Entonces las fechas de repaso pendientes se recalculan con FSRS y la configuración actual
      Y el paso 4 muestra cuántos repasos tocan en los próximos 7 días, los de la periodicidad configurada

    @BUCL-2.4 @evidencia-4 @extrapolacion
    Escenario: El paso 1 no cuenta el intento de exploración
      Dado que la persona está en la fase «intermedio» con O1, O2 y O3 dominados
      Y que O4 se aprobó en la revisión del material, sin dominarlo ni practicarlo, con problemas
      Y que en la última semana la persona falló el problema de exploración de O4
      Y que después acertó 3 de 4 intentos sin ayuda de O4
      Cuando se ejecuta el bucle semanal
      Entonces el paso 1 muestra un acierto sin ayuda del 75 % en O4

    @BUCL-2.5 @evidencia-2.5 @extrapolacion
    Escenario: Las pantallas de calibración no salen fuera del bucle semanal
      Dado que la persona tiene datos para la silueta de O1 (CALI-4) y las tarjetas de O1 por enseñar (CALI-5)
      Cuando abre una sesión de práctica antes de que toque el bucle semanal
      Entonces no ve ninguna silueta ni ninguna tarjeta de calibración

    @BUCL-2.6 @evidencia-2.5 @extrapolacion
    Escenario: Dentro del bucle, el paso 2 muestra una sola pantalla de calibración
      Dado que la persona tiene datos para la silueta de O1 (CALI-4) y las tarjetas de O1 por enseñar (CALI-5)
      Cuando se ejecuta el bucle semanal
      Entonces el paso 2 muestra la confianza media, el acierto y la diferencia (CALI-2.1)
      Y las tarjetas de O1 y ninguna silueta (CALI-6.1)
      Y los pasos 1, 3, 4 y 5 no muestran ninguna silueta ni ninguna tarjeta

    @BUCL-2.7 @extrapolacion
    Escenario: El paso 1 no cuenta las prepreguntas
      Dado que la persona está en la fase «intermedio» con O1, O2 y O3 dominados
      Y que O4 se aprobó en la revisión del material, sin dominarlo ni practicarlo, con 20 ítems de tipo «hecho» con opciones
      Y que el número de prepreguntas configurado es 3
      Y que en la última semana la persona falló las prepreguntas H1, H2 y H3 de O4
      Y que después acertó 3 de 4 intentos sin ayuda de O4
      Cuando se ejecuta el bucle semanal
      Entonces el paso 1 muestra un acierto sin ayuda del 75 % en O4

  @BUCL-3 @evidencia-4 @evidencia-2.4 @evidencia-2.1 @extrapolacion
  Regla: El quinto paso revisa el plan con intenciones de implementación y protege el sueño
    Las intenciones de implementación están «bien establecidas en conducta general» (tabla de la
    sección 3; Gollwitzer y Sheeran, 2006, marcado con (†) en la bibliografía). Hacerlas obligatorias
    para terminar el bucle es decisión del autor.

    @BUCL-3.1 @evidencia-2.4 @extrapolacion
    Escenario: La persona escribe una intención de implementación
      Dado que la persona no tiene ninguna intención de implementación
      Cuando llega al paso 5 del bucle semanal
      Entonces se le pide una intención con la forma «si X, entonces Y»
      Y no puede terminar el bucle sin escribirla

    @BUCL-3.2 @evidencia-2.4
    Escenario: La persona puede confirmar la intención de la semana anterior
      Dado que la intención de la semana anterior es «si son las 7:00 y estoy en la mesa, empiezo con 10 preguntas de recuperación»
      Cuando llega al paso 5 del bucle semanal
      Entonces puede confirmarla sin cambios o escribir otra

    @BUCL-3.3 @evidencia-2.1
    Escenario: El quinto paso recuerda proteger el sueño
      Cuando llega al paso 5 del bucle semanal
      Entonces ve el recordatorio de no recortar sueño para estudiar

    @BUCL-3.4 @evidencia-2.4 @extrapolacion
    Escenario: La intención de implementación no afecta al progreso
      Dado que la persona cambia su intención de implementación en el paso 5
      Cuando termina el bucle semanal
      Entonces sus objetivos dominados, su fase, sus pasos retirados y sus fechas de repaso no cambian por ello

  @BUCL-4 @evidencia-2.2 @evidencia-2.4 @extrapolacion
  Regla: El paso 1 dice los cambios de rango y de nivel desde el bucle anterior
    El paso 1 dice, junto al acierto de cada objetivo, cómo ha cambiado su rango o su nivel de Bronce
    desde el bucle anterior (MAST-9, MAST-10, MAST-11), con el nombre del objetivo (MATE-10) y no su
    id: «Derivadas sube a Oro», «Límites vuelve a Bronce II». Es información sobre la tarea una vez
    por semana (`docs/investigacion.md:111`), sin un bucle de recompensa que invite a buscar la subida
    (`docs/investigacion.md:162`): por eso no hay ningún aviso al terminar una sesión. Solo cuenta el
    rango de entonces frente al de ahora, y el de entonces se calcula con los datos hasta la fecha del
    bucle anterior, sin guardar nada. El primer bucle compara con el final del diagnóstico (BUCL-1.3).
    Es decisión del dueño (06-12-2026) sobre ese respaldo, y extrapolación del autor.

    Antecedentes:
      Dado que el umbral de dominio configurado es del 85 %
      Y que las semanas de retención diferida configuradas son 1 y 4
      Y que el corte de Bronce II configurado es del 50 %
      Y que el corte de Bronce III configurado es del 70 %
      Y que los objetivos O1 y O2 se llaman «Límites» y «Derivadas», con los iconos «limites» y «derivadas»

    @BUCL-4.1 @extrapolacion
    Esquema del escenario: El paso 1 dice cómo ha cambiado el rango o el nivel de un objetivo
      Dado que el último bucle semanal se ejecutó el 2026-03-02 y entonces O1 estaba <antes>
      Y que el 2026-03-09 O1 está <ahora>
      Cuando se ejecuta el bucle semanal
      Entonces el paso 1 dice «<texto>» junto al acierto de O1

      Ejemplos:
        | antes           | ahora           | texto                       |
        | sin rango       | en «Bronce I»   | Límites empieza en Bronce I |
        | en «Bronce I»   | en «Bronce II»  | Límites sube a Bronce II    |
        | en «Bronce III» | en «Plata»      | Límites sube a Plata        |
        | en «Plata»      | en «Oro»        | Límites sube a Oro          |
        | en «Oro»        | en «Diamante»   | Límites sube a Diamante     |
        | en «Plata»      | en «Diamante»   | Límites sube a Diamante     |
        | en «Bronce III» | en «Bronce II»  | Límites baja a Bronce II    |
        | en «Plata»      | en «Bronce II»  | Límites vuelve a Bronce II  |
        | en «Diamante»   | en «Bronce III» | Límites vuelve a Bronce III |

    @BUCL-4.2 @extrapolacion
    Escenario: Un objetivo sin cambio de rango no lleva ningún cambio en el paso 1
      Dado que el último bucle semanal se ejecutó el 2026-03-02 y entonces O1 estaba en «Plata» y O2 en «Bronce I»
      Y que el 2026-03-09 O1 sigue en «Plata» y O2 está en «Bronce II»
      Cuando se ejecuta el bucle semanal
      Entonces el paso 1 dice «Derivadas sube a Bronce II» junto al acierto de O2
      Y el paso 1 muestra el acierto de O1 sin ningún cambio de rango

    @BUCL-4.3 @extrapolacion
    Escenario: Solo cuenta el rango de entonces frente al de ahora
      Dado que el último bucle semanal se ejecutó el 2026-03-02 y entonces O1 estaba en «Plata»
      Y que O1 volvió a Bronce II el 2026-03-04 y a Plata el 2026-03-06
      Cuando se ejecuta el bucle semanal el 2026-03-09
      Entonces el paso 1 muestra el acierto de O1 sin ningún cambio de rango

    @BUCL-4.4 @extrapolacion
    Escenario: El primer bucle compara con el final del diagnóstico
      Dado que la persona terminó el diagnóstico el 2026-03-02 y nunca ha ejecutado el bucle
      Y que entonces O1 no tenía rango
      Y que el 2026-03-09 O1 está en «Bronce II»
      Cuando se ejecuta el bucle semanal
      Entonces el paso 1 dice «Límites empieza en Bronce II» junto al acierto de O1

    @BUCL-4.5 @extrapolacion
    Escenario: Los cambios de rango solo salen en el paso 1
      Dado que el último bucle semanal se ejecutó el 2026-03-02 y entonces O1 estaba en «Plata»
      Y que el 2026-03-09 O1 está en «Oro»
      Cuando se ejecuta el bucle semanal
      Entonces el paso 1 dice «Límites sube a Oro» junto al acierto de O1
      Y los pasos 2, 3, 4 y 5 no dicen nada de cambios de rango

    @BUCL-4.6 @extrapolacion
    Escenario: Terminar una sesión no avisa de ningún cambio de rango
      Dado que durante una sesión de práctica O1 pasa de «Bronce III» a «Plata»
      Cuando la persona termina la sesión
      Entonces la aplicación no le dice nada de un cambio de rango ni de nivel
      Y el paso 1 del siguiente bucle semanal dice «Límites sube a Plata» junto al acierto de O1
