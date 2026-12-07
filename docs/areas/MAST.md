# MAST: Criterio de dominio

Archivo del área: qué se decidió al implementarla y cómo fue. Se crea en la primera conversación del área copiando esta plantilla a `docs/areas/<ÁREA>.md`, y se completa al cerrarla (docs/plan.md §16, etapa 4).

## Mecanismo

Dominio puro: sin paso de mecanismo.

## Interfaces descartadas y por qué

Las dos interfaces que se compararon («diseñarlo dos veces»): cuál se eligió, cuál se descartó y la razón.

Deuda pagada antes del área:

- **`EstadoDominio` (D1, D12).**
  - **Elegida:** una clase con los campos privados y una operación por cada cosa que hacen los casos de uso: `respuestaPendiente`, `guardarRespuesta`, `registrarIntento`, `cerrarDiagnostico`, `ultimoIntentoDeCadaItem`, `pasosRetiradosDe`, y `fase` y `dominados` de solo lectura. Los casos de uso ya no saben cómo se guardan los intentos ni las respuestas pendientes.
  - **Descartada:** un estado inmutable con funciones de transición que devuelven un estado nuevo. Motivo: cada caso de uso tendría que devolver el estado nuevo y `enDominio` guardarlo, con más ceremonia en todos los llamadores. D1 pide ocultar los campos, no cambiar cómo se actualiza el estado.
- **`ruta.ts` y `turnos.ts` (D7).**
  - **Elegida:** dos módulos de dominio pequeños. `ruta.ts` tiene `objetivosPendientes`, que MAST amplía con los objetivos abiertos. `turnos.ts` tiene `intercalarPorTurnos`, que es general y no sabe de ítems.
  - **Descartada:** un único módulo de utilidades para las dos. Motivo: mezcla una regla del dominio, la ruta, con una función general de listas; el nombre no diría qué contiene y acabaría recogiendo todo lo que no tiene sitio.
- **`itemsDelObjetivo` (D11).**
  - **Elegida:** una función junto a la forma del contenido, `itemsDelObjetivo(items, objetivo)`, que sustituye a los cuatro filtros repetidos.
  - **Descartada:** una clase que envuelva el contenido con sus consultas. Motivo: `ContenidoDominio` es la forma del JSON del autor, que el soporte de aceptación construye tal cual; envolverlo obliga a convertirlo en cada lectura.

Ficheros nuevos y cambios de interfaz del área:

- **`src/dominio/mast/fases.ts`.**
  - **Elegida:** dos reglas, `faseTrasDominio` y `faseTrasProblemas`, que solo hacen avanzar la fase. El diagnóstico aplica las dos seguidas, partiendo de novato; la práctica aplica la primera al reevaluar un objetivo y la segunda al evaluar la fase.
  - **Descartada:** una única `siguienteFase(fase, todosDominados, aciertoProblemas)` que aplique las dos. Motivo: las dos transiciones ocurren en momentos distintos. El paso a avanzado/experto solo ocurre al evaluar la fase (MAST-6.2), y con una sola función cada reevaluación de un objetivo tendría que saber el acierto en problemas, o la fase avanzaría antes de tiempo.
- **`src/dominio/mast/criterio-dominio.ts`.**
  - **Elegida:** `evaluarDominio({items, ultimoIntento, umbral, dominadoAntes})`, que decide en un solo sitio si el objetivo está dominado, cuántos ítems faltan y que un objetivo sin acierto medido sigue como estaba. Y `fechasDeRetencion(dominadoEl, semanas)`.
  - **Descartada:** que la aplicación compusiera `aciertoSinAyuda`, `llegaAlUmbral` y la regla de conservar el estado. Motivo: la regla de conservar el estado (un objetivo dominado en el diagnóstico no lo pierde por los ítems que aún no ha visto) quedaría en la aplicación, repetida en cada caso de uso que evalúa. También se descartó una clase con el historial de cada objetivo: el historial ya lo guarda `EstadoDominio`, y la regla no necesita más que el último intento de cada ítem.
- **`recorrerRuta` en `src/dominio/mast/ruta.ts`.**
  - **Elegida:** una función que recorre los objetivos en orden con los dominados de ahora y los que lo estuvieron alguna vez, y devuelve el estado de cada uno y el actual. Los abiertos no se guardan: se deducen.
  - **Descartada:** guardar en el estado el conjunto de objetivos abiertos y añadir uno cada vez que se domina el anterior. Motivo: con O1 perdido, dominar O2 no abriría O3 si la regla mira «el anterior está dominado», y si mira «el anterior se abrió» hay que mantener dos conjuntos a la par. También se descartaron predicados sueltos (`estaAbierto`, `esActual`): dan una interfaz superficial que obliga a cada llamador a recorrer la ruta.
- **`src/dominio/comun/unidades.ts`.**
  - **Elegida:** constantes técnicas (`MS_POR_SEMANA`), en el único fichero de `src/` donde el lint permite números sueltos.
  - **Descartada:** funciones `sumarSemanas` y `sumarDias`. Motivo: el plan reserva ese fichero para las constantes técnicas, y la única suma de fechas del área ya vive en `fechasDeRetencion`.
- **`EstadoDominio` como registro (`src/aplicacion/comun/estado.ts`).**
  - **Elegida:** el estado guarda los intentos, los cambios de dominio y los cambios de fase, cada uno con su fecha. La fase, los dominados y la fecha desde la que se domina cada objetivo se deducen de esos cambios, que son también lo que se exporta en CSV. `cambiarDominado` y `cambiarFase` solo registran un cambio real.
  - **Descartada:** guardar la fase y los dominados como ahora y, aparte, una lista de filas para el CSV. Motivo: son dos fuentes de la misma verdad que se pueden contradecir, y cada caso de uso que cambia algo tendría que acordarse de escribir la fila.
- **`src/aplicacion/mast/criterio-dominio.ts`.**
  - **Elegida:** `registrarIntentoYReevaluar(entorno, situacion, intento)`, que lee la configuración, registra el intento y reevalúa su objetivo, en ese orden. Así un repaso fallado quita el dominio en el momento, con su fecha (MAST-4.1, MAST-7.2), aunque nadie llame a `evaluarObjetivo`.
  - **Descartada (más superficial):** exportar `leerUmbralYMomento` y `reevaluarObjetivo` y que `declararConfianza` los llamara en orden. Motivo: el orden importa (lo que puede fallar va antes de tocar el estado), y quedaría en manos de cada llamador.
  - **Descartada (radicalmente distinta):** no registrar los cambios y deducirlo todo al consultar, reproduciendo los intentos con el umbral de la configuración. Motivo: cambiar el umbral reescribiría el pasado (MAST-5.1 cambia el umbral a mitad de escenario), y objetivos_dominados.csv debe decir lo que pasó en su momento.
- **`src/aplicacion/plan/repasos.ts`.**
  - **Elegida:** las pruebas de retención se calculan al consultarlas, con `dominadoDesde` y las semanas que diga entonces la configuración.
  - **Descartada:** programarlas en el estado al dominar el objetivo y borrarlas al perderlo. Motivo: más estado que mantener a la par, y un cambio de `retencion_diferida_semanas` no contaría hasta el siguiente dominio, al contrario que el resto de parámetros, que se leen en cada evaluación.
- **`src/aplicacion/inst/csv.ts`.**
  - **Elegida:** una tabla con cada fichero (sus columnas propias y cómo sacar sus filas del registro de un dominio). Las columnas comunes, el formato de las fechas y el orden cronológico van una sola vez en `exportarCsv`.
  - **Descartada:** una función por fichero elegida con un `switch`. Motivo: cada una repetiría la cabecera común, el formato y la ordenación.
- **`src/aplicacion/tare/nivel-experto.ts`.**
  - **Elegida:** `evaluarNivelExperto` responde siempre que no se cumple la definición operativa, con el aviso de que la deciden las evaluaciones externas, hasta que TARE implemente esas evaluaciones.
  - **Descartada:** deducirlo de la fase avanzado/experto. Motivo: contradice MAST-6.5, que dice justo que dominar todos los objetivos no da el nivel experto.
- **`src/dominio/mast/transferencia.ts`.**
  - **Elegida:** un módulo de dominio con todo lo que se decide de un ítem reservado: `esReservado`, `sinReservados`, `reservadosDeRetencion(items, categorias, pruebas)` y `evaluarTransferencia({items, categorias, ultimoIntento, umbral, minimo})`. Esta última devuelve el acierto, si la transferencia está superada y si faltan casos nuevos. La aplicación quita los reservados con `sinReservados` en el diagnóstico, la práctica, los repasos, el dominio y el progreso, y `avisos-de-reservados.ts` usa el mismo `esReservado`.
  - **Descartada:** meter estas funciones en `src/aplicacion/comun/contenido.ts`, junto a `itemsDelObjetivo`. Motivo: ese fichero lo tenía el carril `mate-pasos-tipos-de-src`, y la regla de la transferencia es del dominio, sin nada de la aplicación. También se descartó una sola función que decidiera a la vez la fase, el aviso y el reparto por pruebas: son tres momentos distintos (evaluar la fase, preparar una prueba de retención y responder un ítem), y cada llamador tendría que calcular lo que no le hace falta.
- **`faseTrasProblemas` con un objeto (`src/dominio/mast/fases.ts`).**
  - **Elegida:** `faseTrasProblemas(fase, {aciertoProblemas, umbralPasoAAvanzado, transferenciaSuperada})`. La transferencia llega ya decidida por `evaluarTransferencia`, y la regla de paso solo combina las dos métricas (MAST-6.7).
  - **Descartada:** cuatro parámetros sueltos. Motivo: un acierto, un umbral y un booleano seguidos se pueden cambiar de orden en la llamada sin que el compilador lo note.

## Deuda pagada

D1, D7, D11 y D12, en el commit `refactor: hide domain state behind operations and move route helpers out of the diagnostic`.

## Mutación

- **Puntuación:** 98,30 % (173 mutantes eliminados, 3 supervivientes). La primera pasada dio 97,73 %: en `ruta.ts:46`, el mutante que devolvía `{}` en vez de `{ estados }` sobrevivía porque el test «@MAST-6.1 con todos dominados no hay objetivo actual» solo miraba que faltase `actual`. Ahora también comprueba que los tres objetivos están dominados.
- **Supervivientes aceptados:** los tres equivalentes que ya aceptó RECU, ahora en otras líneas porque los ficheros han crecido: `correccion.ts:32` (`toLowerCase()` por `toUpperCase()`), `acierto.ts:50` (`acierto !== undefined && …` por `true && …`) y `diagnostico.ts:59` (`item.categoria !== undefined && …` por `true && …`). Los motivos están en `docs/areas/RECU.md`.

## Bloqueos del hook Stop

```text
MAST: 27 paradas del hook Stop en 5 conversaciones, desde 2026-10-22T23:38:54.780Z.
  - Bloqueos: 4 (aceptacion 4).
  - Por el entorno: 0.
  - Con el freno (3.º bloqueo seguido o más): 0.
  - Paradas con [DECISIÓN PENDIENTE]: 21.
```

Los cuatro bloqueos son de aceptación: los escenarios de MAST siguieron en rojo mientras se preparaba el refactor de la deuda y el dominio, antes de llegar a la aplicación. Ninguno llegó al freno.

## Transferencia y exploración

Los pasos de MAST-1.4, 1.5, 6.2, 6.4, 6.7 a 6.14 y 8.1 a 8.6 son del ticket `mast-pasos-transferencia`, y MAST-7.4 del ticket `mast-pasos-borrador`. Los implementa el ticket `mast-transferencia`, y pasan los 19. El campo `reservado?: boolean` de `ItemContenido` es el de MATE («### Reservados (etapa 3)» de `docs/areas/MATE.md`, ticket `mate-reservados`). Con este ticket pasan también INTE-2.1, 2.2, 3.1 y 6.1, que solo piden la sesión intercalada mínima.

**Implementación:**

- **Fase (`evaluarFase`):** el acierto en problemas intercalados no cuenta los reservados. La transferencia se mide con el último intento de cada problema reservado de categorías con grupo, de todos los objetivos (`evaluarTransferencia`, con `umbral_transferencia` y `minimo_problemas_reservados`). El aviso de que faltan casos nuevos, con la oferta de pedir más, solo sale si la fase resultante es la intermedia.
- **Respuestas (`respuestas.ts`):** el intento de un reservado se registra con el contexto `transferencia`, se haya presentado donde se haya presentado (MAST-8.4). Se gasta al declarar la confianza, no al presentarlo (MAST-8.6). Un reservado se rechaza en el diagnóstico, aunque tenga `diagnostico: true`, y también si ya tiene intento (MAST-8.5).
- **Exploración y prepreguntas (`estado.ts`):** `ultimoIntentoDeCadaItem()` sin contexto deja fuera los contextos `exploracion` (MAST-1.4, 1.5) y `prepregunta` (MAST-1.6, 1.7; ticket `mast-prepreguntas`), los de lo que se responde antes de la instrucción (`ANTES_DE_LA_INSTRUCCION`). Con contexto, solo cuenta ese.
- **Sesiones (`practica.ts`):** `iniciarSesion` reparte por tipo.
  - `practica` sin `grupo`: la de siempre, sin reservados.
  - `practica` con `grupo`: `sesionIntercalada`, con los problemas de las categorías del grupo y sus reservados sin gastar.
  - `repaso`: los ítems no reservados ya respondidos, del objetivo si se pide uno.
  - `retencion`: la prueba en curso de un objetivo dominado (`pruebaDeRetencionEnCurso`), con sus ítems no reservados y los reservados que `reservadosDeRetencion` da a esa prueba y aún no se han respondido. Solo lee el contenido aprobado: nada del borrador (MAST-7.4).
  - Una sesión intercalada sin problemas, un repaso sin ítems respondidos y una retención sin prueba en curso, o de un objetivo sin dominar, se rechazan con un motivo, no con un error.
  - El reservado no se rechaza en `practica` ni en `repaso`: las sesiones no lo incluyen, y basta con eso.
- **Casos que los escenarios no fijan:**
  - Si dos fechas de retención coinciden, `pruebaDeRetencionEnCurso` da la primera.
  - Con 0 reservados y `minimo_problemas_reservados` a 0, `evaluarTransferencia` da `faltanCasosNuevos`: sin ningún acierto medido no se llega al umbral, así que la fase no avanza.

**Lo que queda para otras áreas y tickets:**

- **INTE:** en `sesionIntercalada`, el orden por turnos, la fase de intercalado (`fase_intercalado`) y cuándo entra un reservado en la mezcla (INTE-5.1). Hoy van los problemas del grupo en el orden del contenido.
- **PLAN:** en `sesionDeRepaso`, qué ítems tocan cada día. Hoy van todos los ya respondidos.
- **Prepreguntas (tickets `mast-pasos-prepreguntas` y `mast-prepreguntas`):** MAST-1.6 y 1.7 (las prepreguntas de la fase intermedia, AYUD-8) no tenían pasos y no eran de este ticket. Les dio pasos `mast-pasos-prepreguntas` y los implementa `mast-prepreguntas`: ya pasan.
- **Aceptación, cuando un ticket toque esos ficheros:** con `'exploracion'` y `'prepregunta'` ya en `ContextoRespuesta`, sobran los `as unknown as ContextoRespuesta` de `tests/aceptacion/pasos/exploracion.ts:18` y `tests/aceptacion/pasos/prepreguntas.ts:17`, y el comentario de `prepreguntas.ts` que dice que el contexto aún no existe. No rompe nada: es un molde que ya no hace falta.
- **Aceptación (ticket `mast-pasos-fase-avanzada`, hecho):** `llegarAFase(…, 'avanzado_experto')` (`tests/aceptacion/soporte/acciones.ts`) añade ahora `minimo_problemas_reservados` problemas reservados de categorías con grupo (leído de la configuración del mundo), los acierta en la mezcla y evalúa la fase. Al final comprueba la fase alcanzada y falla con un error claro si no es la pedida, así que el paso «que la persona está en la fase {texto}» ya no deja a nadie en otra fase sin avisar. `problemasIntercalables` de `acciones.ts` delega en el del contenido, que excluye los reservados: un reservado se presenta una sola vez y no puede entrar dos veces en la mezcla. La intersección de `tests/aceptacion/pasos/transferencia.ts` sigue como estaba (no está en el `toca`).
- **Deuda, para `mast-cierre`:** `docs/deuda-diseno.md` no se tocó en este ticket porque lo tiene en su `toca` el carril abierto `mate-cierre`. Al cerrar MAST hay que pasar esto a la tabla (pasado el 29-11-2026 con el ticket `mast-cierre`; la partida nueva es D-MAST-1):
  - **D20 crece:** `problemasIntercalables` tiene dos consumidores más, `src/dominio/mast/transferencia.ts`, que además saca de su firma los tipos del ítem y de la categoría, y `sesionIntercalada` de `src/aplicacion/recu/practica.ts`. Ya son cinco.
  - **D21 crece:** el ternario que omite un opcional sin valor aparece también en `evaluarFase` (`src/aplicacion/mast/criterio-dominio.ts`, dos veces, en lugar del que había) y en `evaluarTransferencia` (`src/dominio/mast/transferencia.ts`, con su porqué).
  - **D8 crece:** hay frases de rechazo nuevas en `src/aplicacion/recu/practica.ts` (sesión intercalada, repaso y retención) y en `motivoParaNoResponder` de `src/aplicacion/recu/respuestas.ts`.
  - **D13 se paga en parte:** `intercalada` ya no es fija, porque la sesión intercalada la pone a `true`. Quedan `ItemPresentado.objetivo` y `categoria` y `instruccionesAutoexplicacion: []`.
  - **Nueva, pequeña:** «un ítem es reservado solo con `reservado: true`» está dos veces, en `esReservado` (`src/dominio/mast/transferencia.ts`) y en `src/aplicacion/mate/revision.ts:157`, de MATE, que no lo usa. Propuesta: que `revision.ts` use `esReservado`.
  - Las líneas de D8, D9, D19 y D20 en `src/aplicacion/mast/criterio-dominio.ts` y `practica.ts` se han movido.

**Interfaz que pidieron los pasos (etapa 3):**

- `EvaluacionFase` gana tres campos opcionales (declarados por intersección en `tests/aceptacion/pasos/transferencia.ts`):
  - `aciertoProblemasReservados?: number`: acierto sobre todos los problemas reservados respondidos, los viejos y los nuevos (MAST-6.12). Si el dominio tiene reservados y la fase llega a `avanzado_experto`, la evaluación lo da: así se ve que el paso a la fase avanzada mide la transferencia (MAST-6.2, 6.4, 6.10 y 6.14).
  - `faltanCasosNuevos?: boolean`: faltan problemas reservados, por pocos o porque se gastaron todos sin llegar al umbral (MAST-6.9, 6.11, 6.13).
  - `ofrecePedirMasReservados?: boolean`: se ofrece pedir más reservados (MATE-2.10).
- `ContextoRespuesta` gana `'exploracion'` (AYUD-5, INST-1.3): la respuesta al intento de exploración se da con ese contexto (`tests/aceptacion/pasos/exploracion.ts`). Una respuesta con ese contexto no cuenta como intento del ítem: no baja `itemsSinIntento` (MAST-1.4, 1.5) ni entra en el acierto de los problemas intercalados (MAST-6.6).

- `ContextoRespuesta` gana `'prepregunta'` (AYUD-8): la respuesta a una prepregunta se da con ese contexto (`tests/aceptacion/pasos/prepreguntas.ts`). Una respuesta con ese contexto no cuenta como intento del ítem: no baja `itemsSinIntento` (MAST-1.6), y el intento posterior sí cuenta como el primero (MAST-1.7). Es el mismo tratamiento que `'exploracion'` en `ultimoIntentoDeCadaItem()`.

**Decisiones de los pasos (etapa 3):**

- **MAST-1.6 y 1.7** (ticket `mast-pasos-prepreguntas`) no tenían pasos y `make cerrar-area A=MAST` los daba sin definir. Están en `escenarios_en_rojo` hasta que lo implemente la etapa 4. O4 se aprueba con 20 ítems de tipo «hecho» con opciones, H1 a H20 (`agregarHechosConOpciones`), que no chocan con los I1 a I60 del contenido de partida. Los pasos «responde de nuevo», «cuenta como el primero» y «faltan {int} ítems» son los de `exploracion.ts`. Fallaban porque una prepregunta contaba como intento: H1, H2 y H3 bajaban `itemsSinIntento` de 20 a 17 (MAST-1.6), y H1 ya contaba antes de responderlo de nuevo (MAST-1.7). Pasan desde `mast-prepreguntas`, sin cambiar los pasos.
- **El intento de exploración (MAST-8.1)** es la primera sesión de práctica del objetivo: AYUD-5 aún no tiene pasos ni código.
- **MAST-1.4 y 1.5:** I1 es de O1 en el contenido de partida; se le da otro `id` (`liberarId`) y O4 se aprueba con un I1 de tipo «problema» y 19 ítems más. Que el segundo intento «cuenta como el primero» se comprueba antes de responder: `itemsSinIntento` de O4 aún es 20.
- **MAST-6.6** ya estaba en verde antes de este ticket, porque los problemas de O4 no tienen ningún intento intercalado y la fase no se evalúa. No estuvo en `escenarios_en_rojo`.
- **MAST-6.2 y 6.4** ya pasaban, pero la spec les añadió reservados: la aplicación de entonces los contaba como problemas normales, y 6.2 (fila 16) llegaba a la fase avanzada. Estuvieron en `escenarios_en_rojo` hasta este ticket.
- **MAST-8.1** usa un I5 `problema` de C1 en O4 (se libera el `id` I5 de O1) más 2 hechos de relleno. El repaso responde antes todos los ítems de O4, el reservado en `intercalado`.
- **MAST-8.4** marca también I18 como reservado y repone ítems hasta 20 no reservados, para que el 85 % siga siendo 17 de 20. O1 se domina el 2026-03-02.
- **MAST-8.6** modela «cerró la aplicación» con `presentarItem` y `responderItem` sin `declararConfianza`. «La siguiente prueba» es la del 2026-03-09, la que quedó sin completar, y «no tiene ningún intento registrado» es que respuestas.csv no tiene ninguna fila del ítem.
- **MAST-7.4** llegó de MATE-6.1 (ticket `mate-sesiones-a-plan-inte`): una prueba de retención no presenta el ítem I9 del borrador. Fallaba porque `iniciarSesion` daba «Sin implementar» para el tipo `retencion`, hasta que lo implementó `mast-transferencia`. Sus pasos son los de MATE-6.1 (los comparten también PLAN-4.1 e INTE-6.1), y los antecedentes de este fichero dan 20 ítems por objetivo (I1 a I60): el I9 y el I20 (`PARECIDO_A_I9`) de esos pasos ya existen como ítems aprobados de O1 y la prueba los presentaría. El «Dado» que añade el borrador llama a `liberarId('I9')` y `liberarId('I20')` (como MAST-1.4); si el contenido aprobado no tiene esos ids, no hace nada, así que MATE-6.1 no cambia. Con eso MAST-7.4 fallaba en el «Cuando» con «Sin implementar», no en un «Dado».

## Reintentos (etapa 3)

Los pasos de MAST-1.2, 1.8 y 4.2 son del ticket `mast-pasos-reintentos`. Los implementa `mast-reintentos`, después de `recu-reintentos`.

**Interfaz que pidieron los pasos:**

- `ContextoRespuesta` gana `'reintento'` (INST-1.3). Los pasos lo mandan con un molde (`REINTENTO`, en `tests/aceptacion/soporte/acciones.ts`), que sobra cuando el tipo lo tenga.
- Un reintento es `presentarItem` y `responderItem` con ese contexto, sin `declararConfianza`: se guarda al responderlo (`features/pantallas.feature`, «Un reintento (RECU-6) no declara confianza»). Qué devuelve `responderItem` en un reintento lo decide `recu-reintentos`: los pasos de MAST no lo miran.
- `reintentar` (`acciones.ts`) comprueba que la última fila de respuestas.csv es la del reintento: contexto `reintento`, el ítem y si acertó. Es lo que hoy falla en MAST-1.8 y 4.2, porque la aplicación deja la respuesta esperando la confianza y no la registra. Sin esa comprobación los dos escenarios pasarían por el motivo equivocado: un reintento que no se guarda tampoco cuenta.

**Decisiones de los pasos:**

- **Una sesión posterior (MAST-1.2)** es otro día y otra sesión de práctica del objetivo (`iniciarSesion`). «Esa misma sesión» (MAST-1.8, 4.2) es no empezar otra.
- **MAST-1.2 pasa** y salió de `escenarios_en_rojo`: el intento de la sesión posterior es el primero de su sesión y el último del ítem, y la aplicación ya cuenta el último. El motivo está en el ticket.
- **MAST-4.2:** el ítem al que la persona vuelve es el último que se le presentó (`mundo.presentado`), el del repaso fallado.
- `reintentar` no cambia `mundo.intentos`, que guarda el intento que cuenta de cada ítem.

## Reintentos (ticket `mast-reintentos`, 15-11-2026)

Cierra MAST: MAST-1.8 y 4.2 pasan, `escenarios_en_rojo.MAST` queda vacía y MAST entra en `areas_cerradas`. MAST-1.2 sigue pasando. `make cerrar-area A=MAST` da verde con los 48 escenarios del área.

**Cómo funciona:** `ultimoIntentoDeCadaItem()` sin contexto (`src/aplicacion/comun/estado.ts`) deja fuera, además de la exploración y las prepreguntas, los reintentos. El conjunto se llama ahora `NO_SON_INTENTOS_DEL_ITEM`. En una sesión, lo que sigue al primer intento de un ítem son sus reintentos (RECU-6), así que el último intento que queda es el primero de la última sesión en que se respondió, que es lo que pide la cabecera de `features/dominio.feature`. Lo usan igual el dominio (`reevaluarObjetivo`), el progreso, la transferencia y las sesiones de repaso y de práctica intercalada. El dominio (`evaluarDominio`) no cambia: solo su comentario.

**Interfaces descartadas y por qué:**

- **Descartada:** guardar en cada intento la sesión de la que sale y que `evaluarDominio` tome el primero de cada sesión, como lo dice la spec. Motivo: la sesión no se guarda (la sesión en curso se olvida al terminarla, @RECU-6.7), haría falta un campo nuevo en el registro y en respuestas.csv (INST), y el resultado es el mismo, porque el reintento ya lleva su contexto (INST-1.3). Además, `reintentar` de `tests/aceptacion/soporte/acciones.ts`, que usan MAST-1.8 y 4.2, responde con el contexto `reintento` sin pasar por la sesión.
- **Descartada:** un método aparte, `intentoQueCuentaDeCadaItem()`, para el dominio, y que `ultimoIntentoDeCadaItem()` siguiera contando los reintentos. Motivo: ningún llamador necesita el reintento como último intento, y el progreso y el dominio deben medir el mismo acierto (la cabecera lo pide también para AYUD-2 y BUCL-2). Con dos métodos casi iguales, cada llamador tendría que elegir, y uno equivocado enseñaría un acierto distinto del que decide el dominio.

**Lo que no cambia, aunque se deje fuera el reintento:** un reintento siempre sigue a un intento que sí cuenta, así que `itemsSinIntento` (MAST-1.3) y los ítems que entran en un repaso no cambian. El intento de un reservado se registra siempre como `transferencia`, también si llega como reintento (`corregirYRegistrar`, MAST-8.4), así que el reservado gastado (MAST-8.5) tampoco cambia. Un reintento de un ítem sin intento anterior, que la aplicación acepta sin mirar la sesión (cabecera de `src/aplicacion/recu/sesion-en-curso.ts`), no le da intento al ítem.

**Mutación** (`npx stryker run --force`): 97,74 % en total (2153 eliminados, 13 por tiempo, 45 supervivientes, 5 sin cobertura), lo mismo que dio RECU-6 en `lote/1`: el cambio no toca código de `src/dominio/`, solo un comentario. `criterio-dominio.ts`, 100 % (26 eliminados). `estado.ts` y `progreso.ts` no entran en la mutación: los cubren MAST-1.2, 1.8 y 4.2.

**Deuda:** no paga ninguna: es un cambio de comportamiento de pocas líneas. Según `revisor-codigo`:

- **D36 crece:** `reintento` está ahora en los dos conjuntos de contextos con sentidos distintos (no es intento del ítem y sí cuenta para la cola), y los reservados escapan del filtro solo porque `respuestas.ts` les cambia el contexto. Pagarla es la tabla única por contexto que propone la partida.
- **Sin partidas nuevas.** Las líneas de D2, D5, D8, D9, D19, D20, D21, D27, D36 y D37 en `estado.ts`, `criterio-dominio.ts` y `progreso.ts` se han puesto al día; algunas ya venían movidas de antes.
- **No se añade un test unitario de `EstadoDominio`**, que el revisor propuso: `estado.ts` no entra en la mutación, y MAST-1.4 a 1.8 y 4.2, ya en la regresión con MAST cerrada, fallan si el filtro deja de quitar alguno de sus contextos.

**Bloqueos de los hooks** (`make bloqueos A=MAST`, desde la carpeta principal, 15-11-2026):

```text
MAST: 119 anotaciones en 34 conversaciones, desde 2026-10-22T23:38:54.780Z.
  - Carriles: mast-cierre, mast-transferencia, principal.
  - Push: 4 en verde y 1 bloqueos (unidad 1); la comprobación tarda 45 s de mediana.
  - Implementador: 0 bloqueos.
  - Paradas del hook Stop: 48 con [DECISIÓN PENDIENTE], 41 con [RELEVO], 0 esperando a subagentes, 6 sin cambios y 0 con cambios sin commitear.
  - Comprobación en el Stop, ya retirada: 7 en verde y 12 bloqueos (aceptacion 10, codigo-muerto 2).
```

El registro de la carpeta principal aún no recoge este carril. En esta conversación, ningún bloqueo: el cambio se hizo sin el implementador, porque son dos líneas.

**Pendiente, para aceptación (cuando un ticket toque esos ficheros):** con `'reintento'` ya en `ContextoRespuesta` (desde `recu-reintentos`), sobra el molde `REINTENTO` de `tests/aceptacion/soporte/acciones.ts:24`, y su comentario, que dice que el tipo aún no lo tiene. Es lo mismo que la nota de `exploracion.ts` y `prepreguntas.ts` de «Transferencia y exploración».

## Rangos (ticket `mast-rangos`, 07-12-2026)

MAST-9 a MAST-12 de `specs-rangos` (decisiones 1 a 13 del dueño del 06-12-2026): el rango de cada objetivo (Bronce I, II y III, Plata, Oro y Diamante), el de cada dominio (Novato, Intermedio, Avanzado y Experto) y que ninguno se guarde. «Mecanismo» sigue siendo «Dominio puro»: el rango es una función de lo que ya se registra.

**Interfaz elegida: dos funciones puras en `src/dominio/mast/rangos.ts` y un módulo fino en `src/aplicacion/mast/rangos.ts` que les da lo ya registrado.**

- `rangoDeObjetivo(entrada)`: sin estado, sin reloj y sin ficheros. Dominado (`dominadoDesde`) → Plata, Oro o Diamante según la ventana de cada prueba de retención, con `fechasDeRetencion` y `pruebaDeRetencionEnCurso`, las mismas funciones que MAST-7 y MAST-8; no dominado con intentos (`hayIntentos`) → Bronce I, II o III según `cortes` y el acierto sin ayuda; sin intentos → sin rango. Las pruebas de antes de `dominadoDesde` caen antes de la primera fecha y no cuentan (MAST-7.1, MAST-11.3).
- `rangoDeDominio(fase, nivelExperto)`: la fase del dominio, con Experto si está en `avanzado_experto` y alcanzó el nivel experto (TARE-3). Sin rango en el diagnóstico (MAST-12.2).
- La aplicación lee en cada llamada las semanas y los cortes de la configuración, `dominadoDesde`, los intentos con la misma selección que `reevaluarObjetivo` (`intentosQueCuentanDesde` e `itemsEIntentosDelObjetivo`, extraídos de `criterio-dominio.ts`: ítems sin reservados, sin reintentos y solo los posteriores a un examen final suspendido, TARE-5) y el nivel experto de `evaluarNivelExperto`. No guarda nada: MAST-9.7 se cumple por construcción. Un cambio de `retencion_diferida_semanas` o de los cortes cuenta enseguida.
- Los tipos de rango pasan a `src/dominio/mast/rangos.ts`, de quien dependen; `src/aplicacion/mast/dominio.ts` los importa y expone `consultarRangoDeObjetivo` y `consultarRangoDeDominio`, cableadas en `casos-de-dominio.ts`.

**Descartadas:**

- **Guardar el rango y moverlo con cada evento** (una máquina de estados en `AvanceDelDominio` y su historial en el CSV de cambios). Motivo: MAST-9.7 pide que no se guarde ni haya CSV nuevo; el rango se movería por el paso del tiempo (las ventanas de Oro y Diamante se abren con el reloj) y no por un evento; y el dominio y el rango, dos escritores del mismo hecho, acabarían contradiciéndose tras un cambio de configuración. Lo que cuesta la elegida: `bucl-rangos`, que quiere «qué cambió desde el bucle anterior», tendrá que calcular el rango en dos fechas y ampliar la firma, que hoy usa la fecha del reloj.
- **Que el dominio reciba el estado entero.** Ataría el dominio a las clases de estado, haría los bordes (49 %, 50 %, 69 %, 70 %, 84 %, 85 %) imposibles de probar sin montar un estado y repetiría la lectura de intentos de `reevaluarObjetivo`.

**Decisiones de los pasos que la spec no dice** (ticket, «## Notas» y «## Dudas»; ninguna reabre las decisiones 1 a 13): una prueba hecha antes de la primera semana configurada no cuenta; una prueba tardía vale para la ventana que ya toca, y la de la semana mayor da Diamante aunque se saltara la primera, como en MAST-8.6; con una sola semana configurada su prueba ya da Diamante; sin acierto medido, Bronce I; tras suspender un examen final, un objetivo con todos sus intentos anteriores queda sin rango; y `consultarRangoDeDominio` puede entregar un examen cuyo tiempo se acabó, porque `evaluarNivelExperto` lo hace (TARE-2.10). Las cuatro dudas que quedan abiertas están en el ticket.

**Mutación:** no se pasó en local. La CI pasa la incremental; `src/dominio/mast/rangos.ts` entra en Stryker, y tras añadir tests conviene `npx stryker run --force`.

**Deuda:** no paga ninguna: es comportamiento nuevo en módulos nuevos. Anota D-MAST-2 a D-MAST-8 (ventana de una prueba y semana mayor escritas tres veces; «prueba de retención» decidido dos veces; estados imposibles en `EntradaDeRango`; «no existe el objetivo» tres veces en MAST; «el nivel experto solo cuenta en `avanzado_experto`» en dominio y aplicación; nombres de `criterio-dominio.ts`; tests de reglas sin spec) y agrava D4 y D8.

**MAST-12.2 sigue en `config/en-rojo/`.** Falla el paso de aceptación, no la aplicación: el paso «la persona está en la fase «diagnostico»» no deshace el «novato» de los Antecedentes. Lo arregla el ticket `mast-paso-diagnostico` (aceptación), que depende de este y borra el fichero. Con él en rojo, `make cerrar-area A=MAST` puede negarse; en ese caso queda anotado en el ticket y no se fuerza.
