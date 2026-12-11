---
fase: specs
area: PLAN
depende: [plan, specs-experimento-releer, PANT]
toca: [features/planificador.feature, features/ayuda.feature, features/instrumentacion.feature, config/parametros/]
estado: abierto
---
# Los parámetros de eficiencia empiezan en la media de la evidencia y se ajustan a la persona con su retención diferida

**Qué:** hoy los parámetros son fijos para todos y valen de media. Especificar que los parámetros de eficiencia empiezan en su valor de `config/parametros/` (la media de los estudios, como prior) y se ajustan a la persona con el tiempo, a partir de su retención diferida y no del acierto inmediato. Para no confundir causa y selección, el ajuste se apoya en variaciones pequeñas asignadas al azar alrededor del valor actual (bandido con prior), salvo donde ya hay un modelo de memoria por ítem (optimizador de FSRS para los hechos). Aparcado hasta después del primer release (decisión del dueño del 15-11-2026): depende del área `PANT` para no salir listo antes.

**Hecho cuando:** los escenarios fijan qué parámetros se adaptan y cuáles nunca, qué medida se optimiza, cómo se asignan las variaciones, cuántos datos hacen falta para mover un valor y cuánto puede moverse, qué ve la persona y qué se registra; y `make check-specs` está en verde.

**Leer primero:** config/parametros/ (un fichero por parámetro: valor, nivel de evidencia y «extrapolacion»); features/planificador.feature (FSRS, SM-2 y «fracción × horizonte»); features/ayuda.feature (ajuste semanal de la ayuda); docs/tickets/specs-experimento-releer.md (asignación al azar y condiciones justas).

## Restricciones

1. **Se optimiza la retención diferida y la transferencia** (pruebas a 1–4 semanas y reservados), nunca el acierto de la sesión ni el tiempo de uso. Optimizar lo inmediato empuja hacia intervalos cortos y práctica por bloques, que rinden más en el momento y se recuerdan peor después (docs/investigacion.md §2.2; Yan, Bjork y Bjork, 2016).
2. **Solo se adaptan parámetros de eficiencia:** intervalos de repaso de problemas, retención objetivo y pesos de FSRS, ritmo de retirada de la ayuda (`pasos_retirados_por_ajuste`). **Nunca los de medida:** `umbral_dominio`, `umbral_paso_a_avanzado`, `umbral_transferencia`, `minimo_problemas_reservados` ni los criterios de experto. Si se adaptaran, la forma más fácil de «progresar» sería bajarlos.
3. **Variaciones al azar, no aprendizaje de lo observado.** Sin asignación al azar, «los ítems con intervalo largo se recuerdan mejor» puede deberse a que los fáciles reciben intervalos largos.
4. **Prior fuerte y límites.** El valor de la evidencia pesa hasta que haya datos suficientes, y cada parámetro tiene un rango permitido. Con un usuario, el ajuste será lento: se asume.
5. **Transparencia.** La persona ve qué parámetros se han movido, desde qué valor, con cuántos datos y por qué.

## Dudas

**¿Para los hechos se usa el optimizador de FSRS o se fijan los pesos por defecto?** Respuesta: pendiente.
- **Hallazgo.** `ts-fsrs` 5.4.2 (MIT, instalado) no trae optimizador: solo programa con unos pesos `w` dados (`node_modules/ts-fsrs/dist/index.d.ts:91`) y su README remite a un paquete aparte para optimizar, `@open-spaced-repetition/binding` (`node_modules/ts-fsrs/README.md:239`). Acepta pesos de 17, 19 o 21 valores (FSRS-4, 5 y 6) y los recorta a su rango válido con `clipParameters` (`dist/index.mjs:600-640`); los pesos por defecto son los de FSRS-6 (21).
- **Hallazgo.** El paquete aparte es un binario nativo (Rust) con `computeParameters`, que por defecto entrena FSRS-7 (34 valores) y con `modelVersion: Fsrs6` devuelve los 21 de FSRS-6 (README de github.com/open-spaced-repetition/fsrs-rs-nodejs, MIT). No he podido leer su ficha en npm (403), no encuentro en su README cuántos repasos necesita ni si hay binario para Node 26, y la tabla de plataformas que trae parece la de la plantilla napi-rs (Node 14–18). Instalarlo necesita otra aprobación del dueño (docs/plan.md:29) y viviría en `src/infraestructura`, porque `src/dominio` no importa paquetes (docs/plan.md:212).
- **Hallazgo.** Cuántos repasos hacen falta: el manual de Anki dice que el optimizador puede usarse «con cualquier número de repasos» desde 24.06.3, aunque antes pedía 1000 (y 400 en 24.04); su pantalla de opciones avisa de que con «menos de unos cientos» de repasos el ajuste es malo y recomienda optimizar «una vez al mes» (docs.ankiweb.net/faqs/frequently-asked-questions-about-fsrs, docs.ankiweb.net/deck-options.html). Es la práctica de una app de tarjetas, no un resultado de ensayos: el informe no verificó FSRS (docs/investigacion.md:178 y :295).
- **Hallazgo (razonamiento mío, sin fuente).** El planificador solo da a FSRS el primer intento de cada sesión y solo «Again» o «Good» (PLAN-1.1, PLAN-1.2, PLAN-1.5): sin «Hard» ni «Easy», los pesos que gobiernan esas calificaciones no los puede ajustar ningún registro de la persona.
- **Propuesta (recomendada).** Pesos por defecto de ts-fsrs en esta versión y optimizador fuera del alcance de este ticket: con un solo usuario, unos cientos de repasos de hechos tardarán en llegar (no tengo el dato de cuántos repasos hace la persona al día), y el optimizador añade una dependencia nativa sin verificar en Node 26. La spec fija solo la regla: «los pesos de FSRS se ajustan a partir de los repasos de la persona cuando haya al menos `X` repasos registrados», con `X` en `config/parametros/` (propongo 400, el umbral de Anki 24.04, como extrapolación del autor) y el optimizador como ticket aparte, que antes evalúa el paquete (licencia, tamaño, Node 26) como pide el plan para `ts-fsrs`.
- **Alternativa A.** Pesos por defecto para siempre en esta etapa: se quita FSRS de los parámetros adaptables y el ticket solo cubre intervalos de problemas y ritmo de la ayuda.
- **Alternativa B.** Optimizador dentro de este ticket: la spec fija ya el umbral de repasos, la frecuencia (mensual, o al duplicarse los repasos) y que la persona ve los pesos nuevos frente a los antiguos; la dependencia se aprueba antes de la impl.

**¿Qué tamaño tienen las variaciones, cuántos datos hacen falta para mover un valor y qué rango tiene cada parámetro?** Respuesta: pendiente.
- **Hallazgo.** Hoy son valores únicos sin rango, salvo `intervalo_repaso_por_horizonte`, que ya trae el rango de Cepeda et al. (2008) y el valor usado: 0,2–0,4 con 0,3 para 1 semana y 0,05–0,1 con 0,075 para 1 año (`config/parametros/intervalo_repaso_por_horizonte.json`). Los demás son un número: `retencion_objetivo_fsrs` 0,9 (el de la librería, `retencion_objetivo_fsrs.json`) y `pasos_retirados_por_ajuste` 1 (`pasos_retirados_por_ajuste.json`).
- **Hallazgo.** El manual de Anki da 0,9 por defecto, avisa de que por encima el trabajo «sube muy deprisa» y por encima de 0,97 puede ser «abrumador», y no da mínimo (docs.ankiweb.net/deck-options.html). Ningún estudio del informe da un rango para estos parámetros: todo rango más allá del de Cepeda es extrapolación del autor.
- **Propuesta (recomendada).** Cada parámetro adaptable lleva en `config/parametros/` un rango, un salto de variación y unos datos mínimos, con `extrapolacion: true`:
  - Fracción de problemas: rango = el de Cepeda; salto = un cuarto de la anchura del rango (0,05 para 1 semana, 0,0125 para 1 año).
  - Retención objetivo de FSRS: rango 0,80–0,95 y salto 0,02. El 0,95 es el tope que propongo yo, bajo el 0,97 de Anki.
  - Pasos de ayuda por ajuste: rango 1–2, salto 1.
  - Mover un valor: pide un mínimo de pruebas de retención diferida por brazo (propongo 10) y nunca más de un salto por ciclo del bucle semanal. Con el prior fuerte (restricción 4), el valor de la evidencia se mantiene mientras no se llegue a ese mínimo.
- **Alternativa.** Rangos más estrechos (±1 salto alrededor del valor de la evidencia, sin acumular): el ajuste casi no se nota, pero no hay riesgo de que un ajuste lento se aleje de lo que apoya la evidencia.

**¿El ajuste es por dominio o global para la persona?** Respuesta: pendiente.
- **Hallazgo.** Una instalación admite hasta 12 temas personales (`config/parametros/maximo_temas_personales.json`), así que dividir los datos por dominio los reparte entre hasta 12 grupos, cuando ya con un grupo el ajuste es lento (restricción 4). Las pruebas de retención se programan por objetivo, 1 y 4 semanas después de dominarlo (MAST-7.1, features/dominio.feature:~380).
- **Hallazgo.** El horizonte de retención y el algoritmo del planificador ya son uno por persona, no uno por dominio (`planificador_algoritmo`, PLAN-3.2); la memoria de la persona para hechos (pesos de FSRS) es suya, no del tema.
- **Propuesta (recomendada).** Global para la persona en los tres parámetros: más datos por brazo y una sola tabla de «qué se ha movido» (restricción 5). Si más adelante hay datos de que difiere por dominio, es un ticket nuevo.
- **Alternativa.** Por dominio solo para la fracción de problemas y el ritmo de la ayuda (que dependen del material), global para FSRS: más fiel al material, pero cada dominio parte de cero y con pocos datos tarda mucho en moverse.

**¿El ticket se queda en el área PLAN o se reparte con AYUD?** Respuesta: pendiente.
- **Hallazgo.** El ritmo de la ayuda es `pasos_retirados_por_ajuste`, que usa el bucle semanal de AYUD-2 (features/ayuda.feature:72-140). `toca` ya incluye `features/ayuda.feature`; PLAN y AYUD están cerradas (`config/cerradas/`).
- **Propuesta (recomendada).** Un solo ticket y un solo carril en PLAN: el mecanismo (qué se adapta, cómo se asignan las variaciones, qué ve y qué se registra) es común a los tres parámetros, y partirlo en dos carriles obligaría a repetirlo o a que uno espere al otro. Las reglas del ajuste van en `planificador.feature` (PLAN-5…); en `ayuda.feature` solo se añade que el ritmo lo puede mover ese ajuste.
- **Alternativa.** Dos tickets: PLAN con el mecanismo y los intervalos, y uno de AYUD, que depende del primero, con el ritmo de la ayuda. Cada carril es más pequeño, pero los dos ficheros de parámetros del mecanismo se escriben desde un solo lado.

**¿Qué medida concreta se optimiza y sobre qué unidad se asignan las variaciones?** Respuesta: pendiente. (Duda nueva, de la lectura del código de la spec: el ticket dice «retención diferida y transferencia» sin concretar contra qué datos.)
- **Hallazgo.** Hoy las pruebas diferidas son las de MAST-7: dos por objetivo dominado, a 1 y 4 semanas del dominio (`retencion_diferida_semanas`), y cuentan como intentos sin ayuda con el contexto «retencion» (MAST-7.2). Con un usuario, eso son 2 datos por objetivo dominado y solo después de dominarlo. La transferencia sale de los problemas reservados (`umbral_transferencia`, `minimo_problemas_reservados`).
- **Hallazgo.** El intervalo de un problema lo marca el horizonte elegido, igual para todos los problemas y sin importar el acierto (PLAN-3.3). Variar la fracción «por ítem» cambiaría esa regla; variarla «por objetivo» la mantiene dentro de cada uno.
- **Propuesta (recomendada).** Unidad = el objetivo: al empezar, cada objetivo recibe al azar uno de tres valores (el actual, +salto, −salto) para la fracción de sus problemas, y se compara su prueba de retención a 1 y 4 semanas (mismo criterio que MAST-7) con la de los otros brazos. El ritmo de la ayuda se asigna igual, por objetivo, y se mide con la transferencia de ese objetivo. La asignación se guarda para poder exportarla (nueva fila en un CSV, como `cambios_ayuda.csv`), de modo que la comparación se haga con los datos.
- **Alternativa.** Variar por periodo (una semana con un valor, otra con otro) en vez de por objetivo: da más puntos por brazo, pero mezcla las semanas con lo que pasa en cada una, y los repasos de una semana caen en las pruebas de la siguiente.

**¿`umbral_retirada_ayuda` es de medida o de eficiencia?** Respuesta: pendiente. (Duda nueva: la restricción 2 no lo nombra.)
- **Hallazgo.** Decide cuándo se retira o se devuelve ayuda (AYUD-2.1, AYUD-2.7) y vale 0,85 como `umbral_dominio` y `umbral_transferencia`, con «decisión aprobada del autor» de usar el mismo (`config/parametros/umbral_retirada_ayuda.json`). Bajarlo haría que la ayuda se retire antes y que el acierto sin ayuda parezca mejor, que es el motivo de la restricción 2.
- **Propuesta (recomendada).** Cuenta como parámetro de medida: nunca se adapta, y la spec lo nombra en la lista de los intocables junto a los demás.
- **Alternativa.** Adaptable como el ritmo: más parámetros que mover con los mismos pocos datos, y el riesgo de la restricción 2 en un caso que ya usa el acierto inmediato.
