# language: es
@PLAN @evidencia-2.2 @evidencia-4
Característica: Planificación de repasos espaciados
  Los repasos se distribuyen en el tiempo (práctica espaciada, Cepeda et al., 2008, sección 2.2). Los
  ítems de tipo «hecho» los programa un algoritmo de repetición espaciada, FSRS o, como alternativa,
  SM-2 (sección 4). La sección 2.5 no verificó ensayos que comparen los dos. Los ítems de tipo
  «problema» se repasan cada «fracción × horizonte», con la fracción de Cepeda et al. (2008) para el
  horizonte de retención que elige la persona.

  Los repasos del día y la práctica se hacen en la app del móvil; la web del PC solo enseña los valores en «Ajustes», sin practicar (PANT-1).

  El planificador recibe de cada ítem solo su primer intento de cada sesión: los reintentos de la
  misma sesión (RECU-6) no cuentan como repaso y no lo mueven. Es razonamiento del autor, y el informe
  no lo trata: el reintento llega con la respuesta recién vista y no dice cuánto tarda la persona
  en olvidar.

  Los parámetros de eficiencia se ajustan a cada persona con el tiempo (PLAN-5 a PLAN-9). El valor
  de `config/parametros/` es el valor de partida y hace de prior: unos vienen de un estudio y otros
  son extrapolación del autor, y cada fichero dice cuál. El valor actual de la persona empieza
  siendo ese y solo se mueve con sus datos. Los escenarios de PLAN-1, PLAN-3 y AYUD-2 se leen así:
  describen un objetivo que usa el valor actual de la persona, sin variación asignada (PLAN-6), y
  su implementación fija esa asignación; mientras no se haya movido, el valor es el de la
  configuración.

  Antecedentes:
    Dado el dominio de prueba «ficticio» con los objetivos O1, O2 y O3, en ese orden
    Y que O1 tiene el ítem H1 de tipo «hecho» y el ítem Q1 de tipo «problema»

  @PLAN-1 @evidencia-4 @evidencia-2.5 @extrapolacion
  Regla: FSRS programa los hechos según la corrección observada

    Antecedentes:
      Dado que el algoritmo de repetición espaciada configurado es FSRS
      Y que la retención objetivo de FSRS configurada es del 90 %

    @PLAN-1.1 @evidencia-4 @extrapolacion
    Esquema del escenario: La corrección decide la calificación que recibe FSRS
      Cuando la persona responde H1 y la respuesta es <corrección>
      Entonces FSRS recibe la calificación «<calificación>»
      Y el siguiente repaso de H1 es el que calcula FSRS para esa calificación con una retención del 90 %

      Ejemplos:
        | corrección | calificación |
        | correcta   | Good         |
        | incorrecta | Again        |

    @PLAN-1.2 @evidencia-2.5
    Escenario: La persona no califica la dificultad de sus repasos
      Cuando la persona responde H1
      Entonces la aplicación no le pide que califique el repaso como difícil, bien o fácil
      Y FSRS nunca recibe las calificaciones «Hard» ni «Easy»

    @PLAN-1.3 @extrapolacion
    Escenario: La retención objetivo de FSRS se lee de la configuración
      Dado que se cambia el parámetro «retencion_objetivo_fsrs» a 0,80
      Cuando la persona acierta H1
      Entonces el siguiente repaso de H1 es el que calcula FSRS con una retención del 80 %

    @PLAN-1.4 @evidencia-2.5 @evidencia-4
    Escenario: La confianza declarada no cambia el siguiente repaso
      Dado que la persona acierta H1 con una confianza del 100 %
      Y que otra vez, en el mismo estado, acierta H1 con una confianza del 0 %
      Entonces las dos veces el siguiente repaso de H1 cae en la misma fecha

    @PLAN-1.5 @extrapolacion
    Escenario: Un reintento acertado en la misma sesión no cambia lo que recibe FSRS
      Dado que la persona falla H1 en su primer intento de la sesión
      Cuando acierta H1 en un reintento de esa misma sesión
      Entonces FSRS solo recibió la calificación «Again», la del primer intento
      Y el siguiente repaso de H1 es el que calculó FSRS para esa calificación con una retención del 90 %

  @PLAN-2 @evidencia-4 @evidencia-2.5 @extrapolacion
  Regla: SM-2 es la alternativa configurable a FSRS

    Antecedentes:
      Dado que el algoritmo de repetición espaciada configurado es SM-2

    @PLAN-2.1 @evidencia-4 @extrapolacion
    Escenario: Con SM-2 los primeros aciertos dan intervalos de 1 y 6 días
      Cuando la persona acierta H1 por primera vez el 2026-03-02
      Entonces el siguiente repaso de H1 es el 2026-03-03
      Y si lo acierta el 2026-03-03, el siguiente repaso es el 2026-03-09

    @PLAN-2.2 @evidencia-4 @extrapolacion
    Escenario: Con SM-2 un fallo reinicia el intervalo
      Dado que H1 tiene un intervalo de repaso de 6 días
      Cuando la persona falla H1 el 2026-03-09
      Entonces el siguiente repaso de H1 es el 2026-03-10

    @PLAN-2.3 @extrapolacion
    Escenario: Con SM-2 un reintento acertado en la misma sesión no cuenta como primer acierto
      Dado que H1 tiene un intervalo de repaso de 6 días
      Y que la persona falla H1 el 2026-03-09
      Cuando acierta H1 en un reintento ese mismo día
      Entonces el siguiente repaso de H1 es el 2026-03-10

  @PLAN-3 @evidencia-2.2 @extrapolacion
  Regla: Los problemas se repasan cada «fracción × horizonte»

    Antecedentes:
      Dado que la fracción configurada para el horizonte de 1 semana es del 30 %
      Y que la fracción configurada para el horizonte de 1 año es del 7,5 % con un horizonte de 365 días

    @PLAN-3.1 @evidencia-2.2 @extrapolacion
    Esquema del escenario: El intervalo de un problema depende del horizonte elegido
      Dado que la persona ha elegido el horizonte de retención de <horizonte>
      Cuando la persona responde Q1 el 2026-02-02 a las 10:00
      Entonces el siguiente repaso de Q1 es el <siguiente>

      Ejemplos:
        | horizonte | siguiente              |
        | 1 semana  | 2026-02-04 a las 12:24 |
        | 1 año     | 2026-03-01 a las 19:00 |

    @PLAN-3.2 @evidencia-2.2 @extrapolacion
    Escenario: Solo se puede elegir entre los dos horizontes para los que el informe da fracción
      Cuando la persona elige su horizonte de retención
      Entonces las únicas opciones son «1 semana» y «1 año»

    @PLAN-3.3 @evidencia-2.2 @extrapolacion
    Escenario: Los problemas no los programa el algoritmo de repetición espaciada
      Dado que la persona ha elegido el horizonte de retención de 1 semana
      Cuando la persona responde Q1
      Entonces el siguiente repaso de Q1 no depende de FSRS ni de SM-2
      Y es el mismo tanto si acierta como si falla

    @PLAN-3.4 @extrapolacion
    Escenario: Un reintento de un problema en la misma sesión no mueve su siguiente repaso
      Dado que la persona ha elegido el horizonte de retención de 1 semana
      Y que la persona falla Q1 el 2026-02-02 a las 10:00, en su primer intento de la sesión
      Cuando responde Q1 el 2026-02-02 a las 10:20, en un reintento de esa sesión
      Entonces el siguiente repaso de Q1 sigue siendo el 2026-02-04 a las 12:24

  @PLAN-4 @extrapolacion
  Regla: Un ítem del borrador no se repasa
    Los repasos del día son una sesión como las demás: leen solo contenido/<dominio>.json (MATE-6). Lo
    que redacta la IA no llega a la persona sin pasar por su aprobación. Es decisión del autor: el
    informe no revisó la IA generativa como tutor (sección 6) y no trata de dónde sale el contenido.

    @PLAN-4.1 @extrapolacion
    Escenario: Un ítem del borrador no se presenta en los repasos del día
      Dado que contenido/borradores/ficticio.json tiene, sin aprobar, el objetivo O4, el ejemplo resuelto E9 de O1, la tarea T9 y el ítem I9 de O1
      Y que I9 es de tipo «problema», está marcado para el diagnóstico y es de una categoría intercalable
      Cuando la persona hace los repasos del día
      Entonces no se le presenta I9

  @PLAN-5 @evidencia-4 @extrapolacion
  Regla: Solo se ajustan cuatro parámetros de eficiencia, y los de medida no cambian nunca
    Se ajustan la fracción de cada horizonte de los problemas, la retención objetivo de FSRS, los
    pasos que retira cada ajuste semanal de la ayuda y los pesos de FSRS. Nada más. Los parámetros
    que miden (los umbrales de dominio, de paso a avanzado, de transferencia y de retirada de la
    ayuda, el mínimo de problemas reservados, las semanas de retención diferida y los criterios del
    examen final) no se ajustan nunca: si se ajustaran, la forma más fácil de «progresar» sería
    bajarlos. Lo que se optimiza es lo que la persona recuerda semanas después (retención diferida y
    transferencia), no el acierto de la sesión ni el tiempo de uso. El informe mide la práctica
    espaciada con retenciones de entre 1 semana y 1 año (sección 2.2). Que optimizar lo inmediato
    empujaría a intervalos más cortos es razonamiento del autor, y el informe no lo trata. El
    ajuste es global para la persona: un valor sirve para todos sus dominios. Todo es decisión del
    dueño del 11-12-2026.

    @PLAN-5.1 @evidencia-4 @extrapolacion
    Escenario: Una persona sin datos usa los valores de la configuración
      Dado que la persona no ha movido ningún parámetro
      Cuando abre la pantalla «Ajustes»
      Entonces el valor actual de la retención objetivo de FSRS es 0,90
      Y el de los pasos que retira cada ajuste de la ayuda es 1
      Y la fracción de 1 semana es 0,30 y la de 1 año es 0,075

    @PLAN-5.2 @evidencia-4 @extrapolacion
    Esquema del escenario: Los parámetros de medida no se mueven aunque los datos lo sugieran
      Dado que cada valor de cada parámetro ajustable tiene más pruebas de retención que las mínimas
      Y que con los valores más bajos de todos los parámetros la persona acierta más
      Cuando se ejecutan 20 bucles semanales
      Entonces el parámetro «<parámetro>» sigue valiendo <valor>

      Ejemplos:
        | parámetro                                | valor |
        | umbral_dominio                           | 0,85  |
        | umbral_paso_a_avanzado                   | 0,85  |
        | umbral_transferencia                     | 0,85  |
        | umbral_retirada_ayuda                    | 0,85  |
        | minimo_problemas_reservados              | 5     |
        | retencion_diferida_semanas               | 1 y 4 |
        | acierto_examen_final                     | 0,85  |
        | examenes_finales_requeridos              | 2     |
        | separacion_minima_examenes_finales_meses | 3     |

    @PLAN-5.3 @extrapolacion
    Escenario: El ajuste no cambia la configuración
      Dado que la persona ha movido la retención objetivo de FSRS a 0,92
      Cuando se lee el parámetro «retencion_objetivo_fsrs» de la configuración
      Entonces vale 0,90
      Y el valor actual de la persona sigue siendo 0,92

    @PLAN-5.4 @extrapolacion
    Escenario: El valor ajustado vale para todos los dominios
      Dado que la persona ha movido la fracción de 1 semana a 0,35
      Y que tiene los dominios «ficticio» y «ficticio_b», los dos con el horizonte de 1 semana
      Cuando responde un problema nuevo en cada uno
      Entonces el intervalo de los dos, sin variación, es el 35 % de 7 días

    @PLAN-5.5 @evidencia-4 @extrapolacion
    Escenario: El acierto de la sesión no mueve ningún valor: manda la retención diferida
      Dado que la fracción de 1 semana tiene 10 pruebas con cada uno de sus tres valores
      Y que con 0,25 el acierto de práctica es del 95 % y el de retención, del 60 %
      Y que con 0,30 el acierto de práctica es del 85 % y el de retención, del 70 %
      Y que con 0,35 el acierto de práctica es del 70 % y el de retención, del 80 %
      Cuando se ejecuta el bucle semanal
      Entonces la fracción de 1 semana actual es 0,35

  @PLAN-6 @extrapolacion
  Regla: Las variaciones se asignan al azar a cada objetivo, y la persona no las elige
    Para no confundir causa y selección, el ajuste no aprende de lo que ocurre con cada ítem (los
    ítems fáciles recibirían los intervalos largos). La primera vez que la persona practica un
    objetivo, la aplicación le asigna, al azar, uno de tres valores de cada parámetro que ese
    objetivo usa: el actual, el actual más un salto o el actual menos un salto. Los tres parámetros
    se sortean por separado. El objetivo conserva sus valores, aunque pierda el dominio y lo
    recupere, y los usa en lugar del valor actual de la persona. Un valor que se saldría del rango
    del parámetro no se sortea. La fracción es la de un horizonte: si la persona cambia el horizonte
    de un dominio, sus objetivos reciben, al practicarse, una fracción del horizonte nuevo, sorteada
    como la primera. Es decisión del dueño del
    11-12-2026.

    Antecedentes:
      Dado que el salto de la retención objetivo de FSRS configurado es 0,02 y su rango, de 0,80 a 0,95
      Y que el salto de la fracción de los problemas configurado es el 25 % de la anchura de su rango
      Y que el salto de los pasos por ajuste configurado es 1 y su rango, de 1 a 2
      Y que la retención objetivo actual de la persona es 0,90 y la fracción de 1 semana actual, 0,30
      Y que el ritmo actual de los pasos por ajuste es 1

    @PLAN-6.1 @extrapolacion
    Escenario: La primera práctica de un objetivo le asigna un valor a cada parámetro que usa
      Dado que O1 tiene el hecho H1, el problema Q1 y el ejemplo resuelto E1
      Cuando la persona practica O1 por primera vez
      Entonces O1 tiene asignada una retención objetivo de 0,88, de 0,90 o de 0,92
      Y una fracción de 1 semana de 0,25, de 0,30 o de 0,35
      Y un ritmo de pasos por ajuste de 1 o de 2
      Y cada asignación queda registrada en asignaciones_parametros.csv

    @PLAN-6.2 @extrapolacion
    Escenario: Un objetivo solo recibe los parámetros que usa
      Dado que O2 solo tiene problemas y no tiene hechos ni ejemplos resueltos
      Cuando la persona practica O2 por primera vez
      Entonces O2 tiene asignada solo una fracción de 1 semana
      Y no tiene retención objetivo ni ritmo de pasos asignados

    @PLAN-6.3 @extrapolacion
    Escenario: Los valores que se saldrían del rango no se sortean
      Dado que la retención objetivo actual de la persona es 0,94 y el ritmo actual de los pasos por ajuste es 2
      Cuando la persona practica O1 por primera vez
      Entonces la retención objetivo de O1 es 0,92 o 0,94
      Y el ritmo de pasos por ajuste de O1 es 1 o 2

    @PLAN-6.4 @extrapolacion
    Escenario: El reparto es al azar
      Dado los mismos objetivos O1, O2 y O3
      Cuando la aplicación los asigna dos veces, con el azar fijado de dos maneras distintas
      Entonces la fracción de 1 semana asignada a algún objetivo no es la misma en las dos asignaciones

    @PLAN-6.5 @extrapolacion
    Escenario: Cada parámetro se sortea por separado
      Dado que la persona practica por primera vez, con el azar fijado, 30 objetivos con hechos y problemas
      Cuando se mira qué retención objetivo y qué fracción de 1 semana tiene cada uno
      Entonces hay objetivos con la misma retención objetivo y fracciones de 1 semana distintas

    @PLAN-6.6 @extrapolacion
    Escenario: La persona no elige a qué valor le ha tocado cada objetivo, y las pantallas de estudio no se lo dicen
      Cuando la persona practica O1 por primera vez
      Entonces ninguna pantalla le ofrece elegir ni cambiar los valores de O1
      Y ninguna pantalla de estudio le dice que O1 tiene valores distintos
      Y la exportación asignaciones_parametros.csv sí los contiene (INST-5)

    @PLAN-6.7 @extrapolacion
    Escenario: Un objetivo conserva sus valores tras moverse el valor actual y tras perder el dominio
      Dado que O1 tiene asignada una fracción de 1 semana de 0,25
      Y que después la fracción actual de la persona sube a 0,35
      Cuando O1 pierde el dominio y lo recupera
      Entonces la fracción de 1 semana de O1 sigue siendo 0,25
      Y su intervalo de repaso de problemas es el 25 % de 7 días

    @PLAN-6.8 @extrapolacion
    Escenario: Un objetivo con un valor asignado lo usa en lugar del actual
      Dado que O1 tiene asignada una fracción de 1 semana de 0,35
      Y que la persona ha elegido el horizonte de 1 semana
      Cuando la persona responde Q1 el 2026-02-02 a las 10:00
      Entonces el siguiente repaso de Q1 es el 2026-02-04 a las 20:48
      Y no el 2026-02-04 a las 12:24 que daría la fracción actual de 0,30

    @PLAN-6.9 @extrapolacion
    Escenario: Al cambiar de horizonte, el objetivo recibe una fracción del horizonte nuevo
      Dado que O1 tiene asignada una fracción de 1 semana de 0,35 y ninguna de 1 año
      Y que la fracción de 1 año actual de la persona es 0,075 y su salto, 0,0125
      Cuando la persona cambia el horizonte de su dominio a 1 año y practica O1
      Entonces O1 tiene asignada una fracción de 1 año de 0,0625, de 0,075 o de 0,0875
      Y conserva su fracción de 1 semana de 0,35

  @PLAN-7 @evidencia-4 @extrapolacion
  Regla: Un valor solo se mueve en el bucle semanal, con datos suficientes y un salto cada vez
    Para cada parámetro se comparan tres valores: el actual y los dos de su alrededor, o solo los
    que caben en el rango (en el borde del rango o con el ritmo de 1 a 2 son dos). De cada valor se cuentan las pruebas de retención diferida de los objetivos a los que
    se asignó (MAST-7), sin importar cuándo se asignó, y se mide su acierto: el de los problemas de
    esas pruebas para la fracción, el de los hechos para la retención de FSRS y el de los
    reservados («transferencia», MAST-8.4) para el ritmo de la ayuda. Una prueba cuenta para un
    valor si tiene ítems del tipo que mide. Si cada uno de los valores tiene al menos las pruebas
    mínimas, y el de mayor acierto supera al actual en la diferencia mínima o más, el valor actual
    se mueve un salto hacia él. La diferencia se mide en puntos de porcentaje, con cada acierto
    redondeado al punto entero. Si no la alcanza, o hay empate en cabeza, no se mueve. Ocurre tras los cinco pasos del bucle (BUCL-2.1), que no cambia, y el valor nuevo vale
    desde el siguiente repaso que se programe: el movimiento no recalcula las fechas ya programadas,
    y el paso 4 de un bucle posterior (BUCL-2.3) las recalcula con el valor actual de la persona. El
    mínimo de pruebas, el salto, el rango, el límite de un salto por ciclo semanal y la diferencia
    mínima (0,10) son decisión del dueño del 11-12-2026. Comparar por valor concreto, no mover con
    empate en cabeza y no recalcular lo ya programado, no: son del carril.

    Antecedentes:
      Dado que el mínimo de pruebas por valor configurado es 10
      Y que la diferencia mínima para mover configurada es 0,10
      Y que el salto de la retención objetivo de FSRS configurado es 0,02 y su rango, de 0,80 a 0,95
      Y que la retención objetivo actual de la persona es 0,90

    @PLAN-7.1 @extrapolacion
    Escenario: Con pocas pruebas en algún valor no se mueve
      Dado que con la retención 0,88 hay 10 pruebas con un acierto del 60 %
      Y que con la retención 0,90 hay 10 pruebas con un acierto del 70 %
      Y que con la retención 0,92 hay 9 pruebas con un acierto del 95 %
      Cuando se ejecuta el bucle semanal
      Entonces la retención objetivo actual de la persona sigue siendo 0,90
      Y no se registra ningún cambio en cambios_parametros.csv

    @PLAN-7.2 @evidencia-4 @extrapolacion
    Esquema del escenario: Con datos suficientes y diferencia suficiente se mueve un salto hacia el valor de mayor acierto de retención
      Dado que con la retención 0,88 hay 10 pruebas con un acierto del <menos>
      Y que con la retención 0,90 hay 10 pruebas con un acierto del <actual>
      Y que con la retención 0,92 hay 10 pruebas con un acierto del <más>
      Cuando se ejecuta el bucle semanal
      Entonces la retención objetivo actual de la persona es <después>

      Ejemplos:
        | menos | actual | más  | después |
        | 80 %  | 70 %   | 60 % | 0,88    |
        | 60 %  | 70 %   | 80 % | 0,92    |
        | 60 %  | 80 %   | 70 % | 0,90    |

    @PLAN-7.3 @extrapolacion
    Esquema del escenario: Con empate en cabeza o sin la diferencia mínima no se mueve
      Dado que con la retención 0,88 hay 10 pruebas con un acierto del <menos>
      Y que con la retención 0,90 hay 10 pruebas con un acierto del <actual>
      Y que con la retención 0,92 hay 10 pruebas con un acierto del <más>
      Cuando se ejecuta el bucle semanal
      Entonces la retención objetivo actual de la persona sigue siendo 0,90
      Y no se registra ningún cambio en cambios_parametros.csv

      Ejemplos:
        | menos | actual | más  |
        | 80 %  | 80 %   | 60 % |
        | 60 %  | 70 %   | 75 % |

    @PLAN-7.4 @extrapolacion
    Escenario: Como mucho se mueve un salto por bucle semanal
      Dado que con la retención 0,88 hay 10 pruebas con un acierto del 60 %
      Y que con la retención 0,90 hay 10 pruebas con un acierto del 70 %
      Y que con la retención 0,92 hay 10 pruebas con un acierto del 80 %
      Y que con la retención 0,94 hay 10 pruebas con un acierto del 90 %
      Cuando se ejecuta el bucle semanal
      Entonces la retención objetivo actual de la persona es 0,92
      Y al ejecutarse el siguiente bucle semanal es 0,94

    @PLAN-7.5 @extrapolacion
    Escenario: El valor no sale del rango
      Dado que la retención objetivo actual de la persona es 0,94
      Y que con la retención 0,92 hay 10 pruebas con un acierto del 60 %
      Y que con la retención 0,94 hay 10 pruebas con un acierto del 70 %
      Cuando se ejecuta el bucle semanal
      Entonces la retención objetivo actual de la persona sigue siendo 0,94
      Y la retención 0,96 no se asigna a ningún objetivo

    @PLAN-7.6 @extrapolacion
    Escenario: Los datos de un valor anterior se reutilizan cuando el valor actual se mueve
      Dado que la retención objetivo actual de la persona se movió de 0,90 a 0,92
      Y que con la retención 0,90 hay 10 pruebas con un acierto del 80 %
      Y que con la retención 0,92 hay 10 pruebas con un acierto del 70 %
      Y que con la retención 0,94 hay 10 pruebas con un acierto del 60 %
      Cuando se ejecuta el bucle semanal
      Entonces la retención objetivo actual de la persona vuelve a ser 0,90

    @PLAN-7.7 @extrapolacion
    Escenario: Cada parámetro se mueve por separado
      Dado que la retención objetivo de FSRS tiene datos suficientes para subir
      Y que la fracción de 1 semana no tiene datos suficientes
      Cuando se ejecuta el bucle semanal
      Entonces la retención objetivo sube un salto
      Y la fracción de 1 semana no cambia

    @PLAN-7.8 @extrapolacion
    Escenario: Cada horizonte tiene su propia fracción
      Dado que la fracción de 1 semana tiene datos suficientes para subir
      Y que la fracción de 1 año no tiene datos
      Cuando se ejecuta el bucle semanal
      Entonces la fracción de 1 semana sube un salto
      Y la fracción de 1 año no cambia

    @PLAN-7.9 @extrapolacion
    Esquema del escenario: Cada parámetro se mide con un tipo de ítem de las pruebas de retención
      Dado que las pruebas de retención de los objetivos con cada valor de «<parámetro>» tienen ítems de todos los tipos
      Cuando se mide el acierto de cada valor
      Entonces el acierto se calcula solo con <ítems>

      Ejemplos:
        | parámetro                  | ítems                                                           |
        | fraccion_usada             | los problemas de esas pruebas                                   |
        | retencion_objetivo_fsrs    | los hechos de esas pruebas                                      |
        | pasos_retirados_por_ajuste | los reservados de esas pruebas, con el contexto «transferencia» |

    @PLAN-7.10 @extrapolacion
    Escenario: Los valores nuevos no recalculan las fechas ya programadas
      Dado que H1 tiene programado su siguiente repaso con una retención de 0,90
      Cuando la retención objetivo actual de la persona sube a 0,92
      Entonces el siguiente repaso de H1 sigue en la misma fecha

    @PLAN-7.11 @extrapolacion
    Esquema del escenario: El mínimo de pruebas, la diferencia y los saltos se leen de la configuración
      Dado que se cambia el parámetro «minimo_pruebas_por_brazo» a <mínimo>, «salto_retencion_objetivo_fsrs» a <salto> y «diferencia_minima_para_mover» a <diferencia>
      Y que con cada uno de los valores de la retención hay <pruebas> pruebas, y el acierto sube 20 puntos de un valor al siguiente
      Cuando se ejecuta el bucle semanal
      Entonces la retención objetivo actual de la persona es <después>

      Ejemplos:
        | mínimo | salto | diferencia | pruebas | después |
        | 5      | 0,02  | 0,10       | 5       | 0,92    |
        | 5      | 0,01  | 0,10       | 5       | 0,91    |
        | 5      | 0,02  | 0,10       | 4       | 0,90    |
        | 5      | 0,02  | 0,30       | 5       | 0,90    |

    @PLAN-7.12 @extrapolacion
    Escenario: El salto de la fracción es un cuarto de la anchura de su rango
      Dado que la fracción de 1 semana actual es 0,30 y su rango, de 0,20 a 0,40
      Y que la fracción de 1 año actual es 0,075 y su rango, de 0,05 a 0,10
      Y que ambas tienen datos suficientes para subir
      Cuando se ejecuta el bucle semanal
      Entonces la fracción de 1 semana es 0,35
      Y la de 1 año es 0,0875

    @PLAN-7.13 @extrapolacion
    Escenario: El ritmo de la ayuda se mueve según el acierto de transferencia
      Dado que el ritmo actual de los pasos por ajuste es 1 y su rango, de 1 a 2
      Y que con el ritmo 1 hay 10 pruebas con un acierto de transferencia del 60 %
      Y que con el ritmo 2 hay 10 pruebas con un acierto de transferencia del 80 %
      Cuando se ejecuta el bucle semanal
      Entonces el ritmo actual de los pasos por ajuste es 2

  @PLAN-8 @evidencia-4 @extrapolacion
  Regla: Los pesos de FSRS se optimizan con los repasos de la persona
    FSRS ya es un modelo de memoria por ítem, así que sus pesos no se ajustan con variaciones al
    azar: los calcula un optimizador a partir de los repasos registrados. El optimizador usa los
    primeros intentos de cada sesión, con las calificaciones que recibió FSRS (PLAN-1), y se ejecuta
    cuando hay repasos suficientes y han pasado los días configurados desde la última optimización, o
    antes si los repasos se han duplicado desde entonces. Mientras no haya repasos suficientes,
    valen los pesos por defecto de la librería. Que FSRS sea un modelo por ítem, que tenga 21 pesos y que convenga optimizarlos es razonamiento del autor, y el informe no lo trata: su sección 2.5 no verificó ensayos de FSRS. Los
    pesos son de la persona, no de un dominio. Es decisión del dueño del 11-12-2026. Que el
    optimizador no calcule nada sin repasos suficientes, y qué pasa si falla, lo añade el carril.

    Antecedentes:
      Dado que el algoritmo de repetición espaciada configurado es FSRS
      Y que el mínimo de repasos del optimizador configurado es 400
      Y que los días entre optimizaciones configurados son 30

    @PLAN-8.1 @extrapolacion
    Escenario: Con pocos repasos valen los pesos por defecto
      Dado que la persona tiene 399 repasos de hechos registrados
      Cuando se ejecuta el bucle semanal
      Entonces el optimizador no se ejecuta
      Y FSRS usa los pesos por defecto

    @PLAN-8.2 @extrapolacion
    Escenario: Con repasos suficientes se optimizan por primera vez
      Dado que la persona tiene 400 repasos de hechos registrados y nunca se han optimizado los pesos
      Cuando se ejecuta el bucle semanal
      Entonces el optimizador se ejecuta con esos 400 repasos
      Y FSRS usa los pesos que devuelve
      Y el cambio queda registrado en pesos_fsrs.csv

    @PLAN-8.3 @extrapolacion
    Esquema del escenario: Después se optimiza cada 30 días, o antes si los repasos se duplican
      Dado que los pesos se optimizaron con 400 repasos el 2026-03-02
      Y que desde entonces la persona ha registrado <repasos> repasos más
      Cuando se ejecuta el bucle semanal el <fecha>
      Entonces el optimizador <resultado>

      Ejemplos:
        | repasos | fecha      | resultado          |
        | 399     | 2026-03-31 | no se ejecuta      |
        | 399     | 2026-04-01 | se ejecuta         |
        | 400     | 2026-03-09 | se ejecuta         |
        | 100     | 2026-03-09 | no se ejecuta      |

    @PLAN-8.4 @extrapolacion
    Escenario: El optimizador solo recibe los primeros intentos de cada sesión
      Dado que la persona tiene 400 primeros intentos de hechos y 50 reintentos de la misma sesión
      Cuando se ejecuta el bucle semanal
      Entonces el optimizador recibe 400 repasos
      Y ninguno es un reintento

    @PLAN-8.5 @extrapolacion
    Escenario: La persona ve los pesos nuevos frente a los antiguos
      Dado que los pesos se han optimizado el 2026-03-09 con 450 repasos
      Cuando la persona abre la pantalla «Ajustes»
      Entonces ve la fecha 2026-03-09 y los 450 repasos
      Y ve los 21 pesos, cada uno con su valor antiguo y su valor nuevo

    @PLAN-8.6 @extrapolacion
    Escenario: Si el optimizador no devuelve pesos válidos se conservan los anteriores
      Dado que la persona tiene 400 repasos de hechos registrados
      Y que el optimizador no devuelve 21 pesos válidos
      Cuando se ejecuta el bucle semanal
      Entonces FSRS sigue usando los pesos anteriores
      Y «Ajustes» indica que la última optimización no se pudo aplicar
      Y el siguiente bucle semanal lo vuelve a intentar

    @PLAN-8.7 @extrapolacion
    Escenario: Con SM-2 no hay pesos que optimizar
      Dado que el algoritmo de repetición espaciada configurado es SM-2
      Y que la persona tiene 400 repasos de hechos registrados
      Cuando se ejecuta el bucle semanal
      Entonces el optimizador no se ejecuta

    @PLAN-8.8 @extrapolacion
    Escenario: Los umbrales del optimizador se leen de la configuración
      Dado que se cambia el parámetro «optimizador_fsrs_repasos_minimos» a 200
      Y que la persona tiene 200 repasos de hechos registrados
      Cuando se ejecuta el bucle semanal
      Entonces el optimizador se ejecuta con esos 200 repasos

  @PLAN-9 @evidencia-4 @extrapolacion
  Regla: La persona ve en «Ajustes» qué se ha movido, desde qué valor, con cuántos datos y por qué
    Solo se muestra en «Ajustes», como el experimento de releer (CALI-7): ni «Hoy», ni las sesiones,
    ni el bucle semanal lo mencionan. Que sea solo ahí es decisión del autor.

    @PLAN-9.1 @extrapolacion
    Escenario: «Ajustes» enseña cada valor movido con su valor de partida y sus datos
      Dado que la persona movió la retención objetivo de FSRS de 0,90 a 0,92 el 2026-03-09
      Y que con 0,88 hubo 10 pruebas con un acierto del 60 %, con 0,90 hubo 10 con un 70 % y con 0,92 hubo 10 con un 80 %
      Cuando abre la pantalla «Ajustes»
      Entonces ve «Retención objetivo de FSRS: 0,92 (valor de partida: 0,90)»
      Y ve «Desde el 2026-03-09, de 0,90, con 30 pruebas de retención: 80 % con 0,92, 70 % con 0,90 y 60 % con 0,88»

    @PLAN-9.2 @extrapolacion
    Escenario: Un valor sin mover enseña los datos que lleva
      Dado que la fracción de 1 semana no se ha movido y tiene 14 pruebas de retención repartidas entre sus tres valores
      Cuando abre la pantalla «Ajustes»
      Entonces ve «Fracción de repaso de los problemas, 1 semana: 0,30 (sin cambios)»
      Y ve «Se necesitan al menos 10 pruebas con cada valor para moverla; hay 14 en total»

    @PLAN-9.3 @extrapolacion
    Escenario: Una persona sin datos ve los cuatro parámetros sin cambios
      Dado que la persona no ha movido ningún parámetro
      Cuando abre la pantalla «Ajustes»
      Entonces ve la fracción de 1 semana, la de 1 año, la retención objetivo de FSRS, los pasos por ajuste y los pesos de FSRS
      Y ninguno aparece como movido

    @PLAN-9.4 @extrapolacion
    Escenario: Ningún parámetro de medida aparece como ajustable
      Cuando la persona abre la pantalla «Ajustes»
      Entonces no ve ninguna opción para ajustar el umbral de dominio, el de transferencia ni el de retirada de la ayuda

    @PLAN-9.5 @extrapolacion
    Escenario: Ni «Hoy», ni las sesiones, ni el bucle semanal hablan del ajuste
      Dado que la persona movió la fracción de 1 semana de 0,30 a 0,35
      Cuando abre la pantalla «Hoy», hace una sesión de práctica y se ejecuta el bucle semanal
      Entonces ni «Hoy», ni la sesión de práctica, ni ningún paso del bucle semanal mencionan el ajuste de los parámetros
